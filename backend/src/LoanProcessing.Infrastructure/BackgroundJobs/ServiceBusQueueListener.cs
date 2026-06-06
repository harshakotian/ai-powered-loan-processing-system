using System;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Azure.Messaging.ServiceBus;
using Microsoft.EntityFrameworkCore;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Domain.Entities;
using LoanProcessing.Domain.Enums;
using LoanProcessing.Infrastructure.Services;

namespace LoanProcessing.Infrastructure.BackgroundJobs;

public class ServiceBusQueueListener : BackgroundService
{
    private readonly ILogger<ServiceBusQueueListener> _logger;
    private readonly IConfiguration _configuration;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly InMemoryQueueChannel _inMemoryQueue;
    
    private ServiceBusClient? _serviceBusClient;
    private ServiceBusProcessor? _serviceBusProcessor;
    private readonly bool _useMock;
    private readonly string _queueName;

    public ServiceBusQueueListener(
        ILogger<ServiceBusQueueListener> logger,
        IConfiguration configuration,
        IServiceScopeFactory scopeFactory,
        InMemoryQueueChannel inMemoryQueue)
    {
        _logger = logger;
        _configuration = configuration;
        _scopeFactory = scopeFactory;
        _inMemoryQueue = inMemoryQueue;

        var connString = _configuration["ServiceBus:ConnectionString"];
        _queueName = _configuration["ServiceBus:QueueName"] ?? "loan-submissions-queue";
        _useMock = string.IsNullOrWhiteSpace(connString) || 
                   _configuration.GetValue<bool>("ServiceBus:UseMock", true);

        if (!_useMock)
        {
            _serviceBusClient = new ServiceBusClient(connString);
            _serviceBusProcessor = _serviceBusClient.CreateProcessor(_queueName, new ServiceBusProcessorOptions
            {
                AutoCompleteMessages = false,
                MaxConcurrentCalls = 2
            });
        }
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (_useMock)
        {
            _logger.LogInformation("LendWise Service Bus Processor starting in LOCAL MEMORY MODE.");
            await ListenInMemoryAsync(stoppingToken);
        }
        else
        {
            _logger.LogInformation("LendWise Service Bus Processor starting in AZURE CLOUD MODE.");
            _serviceBusProcessor!.ProcessMessageAsync += MessageHandler;
            _serviceBusProcessor.ProcessErrorAsync += ErrorHandler;
            await _serviceBusProcessor.StartProcessingAsync(stoppingToken);
        }
    }

    private async Task ListenInMemoryAsync(CancellationToken stoppingToken)
    {
        try
        {
            await foreach (var loanId in _inMemoryQueue.ReadAllAsync(stoppingToken))
            {
                _logger.LogInformation("Picked up Loan Application {LoanId} from local memory queue.", loanId);
                
                // Process the loan application asynchronously
                await ProcessLoanApplicationAsync(loanId, stoppingToken);
            }
        }
        catch (OperationCanceledException)
        {
            _logger.LogInformation("Local memory queue listener stopping.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing local memory queue.");
        }
    }

    private async Task MessageHandler(ProcessMessageEventArgs args)
    {
        var body = args.Message.Body.ToString();
        _logger.LogInformation("Service Bus Message Received: {Body}", body);

        try
        {
            using var doc = JsonDocument.Parse(body);
            if (doc.RootElement.TryGetProperty("LoanApplicationId", out var idProp) && 
                Guid.TryParse(idProp.GetString(), out var loanId))
            {
                await ProcessLoanApplicationAsync(loanId, args.CancellationToken);
            }

            await args.CompleteMessageAsync(args.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to process Azure Service Bus message.");
            // Message will dead-letter or retry depending on Service Bus configuration
        }
    }

    private Task ErrorHandler(ProcessErrorEventArgs args)
    {
        _logger.LogError(args.Exception, "Service Bus Processor error in source: {Source}, path: {EntityPath}", args.ErrorSource, args.EntityPath);
        return Task.CompletedTask;
    }

    private async Task ProcessLoanApplicationAsync(Guid loanId, CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<IApplicationDbContext>();
        var openAiService = scope.ServiceProvider.GetRequiredService<IOpenAiService>();

        try
        {
            var loan = await Microsoft.EntityFrameworkCore.EntityFrameworkQueryableExtensions.FirstOrDefaultAsync(
                context.LoanApplications, l => l.Id == loanId, cancellationToken);

            if (loan == null)
            {
                _logger.LogWarning("Loan Application {LoanId} was not found in persistence.", loanId);
                return;
            }

            // Load related Customer and Documents explicitly
            var customer = await Microsoft.EntityFrameworkCore.EntityFrameworkQueryableExtensions.FirstOrDefaultAsync(
                context.Customers, c => c.Id == loan.CustomerId, cancellationToken);

            if (customer == null)
            {
                _logger.LogError("Customer details missing for Loan {LoanId}.", loanId);
                return;
            }

            // Explicitly load documents list
            await context.Documents.Where(d => d.LoanApplicationId == loan.Id).ToListAsync(cancellationToken);

            _logger.LogInformation("Submitting loan application {LoanId} for Customer {Name} to AI Underwriter...", loanId, $"{customer.FirstName} {customer.LastName}");

            // 1. Update status to processing
            loan.Status = LoanStatus.PendingAiAssessment;
            loan.UpdatedAt = DateTime.UtcNow;
            await context.SaveChangesAsync(cancellationToken);

            // 2. Query OpenAI (or mock) for Underwriting assessment
            var result = await openAiService.AssessLoanApplicationAsync(loan, customer);

            // 3. Save assessment result
            result.LoanApplicationId = loan.Id;
            context.AssessmentResults.Add(result);

            // 4. Update status based on decision recommendation
            var newStatus = LoanStatus.UnderReview; // Manual fallback
            if (result.DecisionRecommendation.Equals("Approved", StringComparison.OrdinalIgnoreCase))
            {
                newStatus = LoanStatus.Approved;
            }
            else if (result.DecisionRecommendation.Equals("Rejected", StringComparison.OrdinalIgnoreCase))
            {
                newStatus = LoanStatus.Rejected;
            }

            loan.Status = newStatus;
            loan.UpdatedAt = DateTime.UtcNow;

            await context.SaveChangesAsync(cancellationToken);
            _logger.LogInformation("Successfully completed AI Underwriting for Loan {LoanId}. Status set to: {Status}", loanId, newStatus);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error occurred processing Loan {LoanId}.", loanId);
        }
    }

    public override async Task StopAsync(CancellationToken cancellationToken)
    {
        _logger.LogInformation("LendWise Service Bus Processor stopping...");
        if (!_useMock && _serviceBusProcessor != null)
        {
            await _serviceBusProcessor.StopProcessingAsync(cancellationToken);
            await _serviceBusProcessor.DisposeAsync();
            await _serviceBusClient!.DisposeAsync();
        }
        await base.StopAsync(cancellationToken);
    }
}

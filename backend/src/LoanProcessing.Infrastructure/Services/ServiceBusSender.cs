using System;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Azure.Messaging.ServiceBus;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Domain.Entities;

namespace LoanProcessing.Infrastructure.Services;

public class ServiceBusSender : IServiceBusSender
{
    private readonly string? _connectionString;
    private readonly string? _queueName;
    private readonly InMemoryQueueChannel _inMemoryQueue;
    private readonly bool _useMock;

    public ServiceBusSender(IConfiguration configuration, InMemoryQueueChannel inMemoryQueue)
    {
        _connectionString = configuration["ServiceBus:ConnectionString"];
        _queueName = configuration["ServiceBus:QueueName"] ?? "loan-submissions-queue";
        _inMemoryQueue = inMemoryQueue;

        _useMock = string.IsNullOrWhiteSpace(_connectionString) || 
                   configuration.GetValue<bool>("ServiceBus:UseMock", true);
    }

    public async Task PublishLoanApplicationSubmittedAsync(LoanApplication loanApplication)
    {
        if (_useMock)
        {
            // Publish locally to in-memory queue
            await _inMemoryQueue.WriteAsync(loanApplication.Id);
            return;
        }

        try
        {
            await using var client = new ServiceBusClient(_connectionString);
            var sender = client.CreateSender(_queueName);

            var messageBody = JsonSerializer.Serialize(new
            {
                LoanApplicationId = loanApplication.Id,
                CustomerId = loanApplication.CustomerId,
                Amount = loanApplication.AmountRequested,
                Timestamp = DateTime.UtcNow
            });

            var message = new ServiceBusMessage(messageBody)
            {
                ContentType = "application/json",
                Subject = "LoanApplicationSubmitted"
            };

            await sender.SendMessageAsync(message);
        }
        catch (Exception)
        {
            // Log/Throw if running in production mode, fallback locally
            if (!_useMock)
            {
                throw;
            }
            await _inMemoryQueue.WriteAsync(loanApplication.Id);
        }
    }
}

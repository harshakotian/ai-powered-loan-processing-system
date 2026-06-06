using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using MediatR;
using Microsoft.EntityFrameworkCore;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Domain.Entities;
using LoanProcessing.Domain.Enums;

namespace LoanProcessing.Application.LoanApplications.Commands.CreateLoanApplication;

public record CreateLoanApplicationCommand : IRequest<Guid>
{
    // Customer Info
    public string FirstName { get; init; } = string.Empty;
    public string LastName { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string PhoneNumber { get; init; } = string.Empty;
    public decimal AnnualIncome { get; init; }
    public int CreditScore { get; init; }

    // Loan Info
    public decimal AmountRequested { get; init; }
    public int TermMonths { get; init; }
    public string Purpose { get; init; } = string.Empty;

    // Optional Uploaded Documents
    public List<CreateDocumentDto> Documents { get; init; } = new();
}

public record CreateDocumentDto(string FileName, DocumentType DocumentType, string StorageUrl);

public class CreateLoanApplicationCommandHandler : IRequestHandler<CreateLoanApplicationCommand, Guid>
{
    private readonly IApplicationDbContext _context;
    private readonly IServiceBusSender _serviceBusSender;

    public CreateLoanApplicationCommandHandler(
        IApplicationDbContext context, 
        IServiceBusSender serviceBusSender)
    {
        _context = context;
        _serviceBusSender = serviceBusSender;
    }

    public async Task<Guid> Handle(CreateLoanApplicationCommand request, CancellationToken cancellationToken)
    {
        // 1. Get or Create Customer
        var customer = await _context.Customers
            .FirstOrDefaultAsync(c => c.Email.ToLower() == request.Email.ToLower(), cancellationToken);

        if (customer == null)
        {
            customer = new Customer
            {
                FirstName = request.FirstName,
                LastName = request.LastName,
                Email = request.Email,
                PhoneNumber = request.PhoneNumber,
                AnnualIncome = request.AnnualIncome,
                CreditScore = request.CreditScore
            };
            _context.Customers.Add(customer);
        }
        else
        {
            // Update customer details if they changed
            customer.FirstName = request.FirstName;
            customer.LastName = request.LastName;
            customer.PhoneNumber = request.PhoneNumber;
            customer.AnnualIncome = request.AnnualIncome;
            customer.CreditScore = request.CreditScore;
        }

        // 2. Create Loan Application
        var loanApplication = new LoanApplication
        {
            CustomerId = customer.Id,
            AmountRequested = request.AmountRequested,
            TermMonths = request.TermMonths,
            Purpose = request.Purpose,
            Status = LoanStatus.PendingAiAssessment,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        // 3. Attach documents
        foreach (var doc in request.Documents)
        {
            loanApplication.Documents.Add(new Document
            {
                FileName = doc.FileName,
                DocumentType = doc.DocumentType,
                StorageUrl = doc.StorageUrl,
                UploadedAt = DateTime.UtcNow
            });
        }

        _context.LoanApplications.Add(loanApplication);
        await _context.SaveChangesAsync(cancellationToken);

        // 4. Publish Event to Service Bus for async processing
        try
        {
            // Explicitly load Customer relationship for queue consumer context
            loanApplication.Customer = customer;
            await _serviceBusSender.PublishLoanApplicationSubmittedAsync(loanApplication);
        }
        catch (Exception)
        {
            // Keep app functioning even if SB is down locally (fallback logger can be added)
        }

        return loanApplication.Id;
    }
}

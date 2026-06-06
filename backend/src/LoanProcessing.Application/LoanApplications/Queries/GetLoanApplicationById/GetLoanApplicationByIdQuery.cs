using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using MediatR;
using Microsoft.EntityFrameworkCore;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Domain.Enums;

namespace LoanProcessing.Application.LoanApplications.Queries.GetLoanApplicationById;

public record GetLoanApplicationByIdQuery(Guid Id) : IRequest<LoanApplicationDetailDto?>;

public record LoanApplicationDetailDto
{
    public Guid Id { get; init; }
    public decimal AmountRequested { get; init; }
    public int TermMonths { get; init; }
    public string Purpose { get; init; } = string.Empty;
    public LoanStatus Status { get; init; }
    public string StatusText => Status.ToString();
    public DateTime CreatedAt { get; init; }
    public DateTime UpdatedAt { get; init; }

    // Customer Detail
    public CustomerDto Customer { get; init; } = null!;

    // Documents
    public List<DocumentDto> Documents { get; init; } = new();

    // AI Assessment
    public AssessmentResultDto? AssessmentResult { get; init; }
}

public record CustomerDto(Guid Id, string FirstName, string LastName, string Email, string PhoneNumber, decimal AnnualIncome, int CreditScore);
public record DocumentDto(Guid Id, string FileName, DocumentType DocumentType, string StorageUrl, DateTime UploadedAt);
public record AssessmentResultDto(Guid Id, int AiScore, string DecisionRecommendation, string Explanation, decimal ConfidenceScore, DateTime AssessedAt);

public class GetLoanApplicationByIdQueryHandler : IRequestHandler<GetLoanApplicationByIdQuery, LoanApplicationDetailDto?>
{
    private readonly IApplicationDbContext _context;

    public GetLoanApplicationByIdQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<LoanApplicationDetailDto?> Handle(GetLoanApplicationByIdQuery request, CancellationToken cancellationToken)
    {
        var app = await _context.LoanApplications
            .Include(a => a.Customer)
            .Include(a => a.Documents)
            .Include(a => a.AssessmentResult)
            .FirstOrDefaultAsync(a => a.Id == request.Id, cancellationToken);

        if (app == null || app.Customer == null)
            return null;

        return new LoanApplicationDetailDto
        {
            Id = app.Id,
            AmountRequested = app.AmountRequested,
            TermMonths = app.TermMonths,
            Purpose = app.Purpose,
            Status = app.Status,
            CreatedAt = app.CreatedAt,
            UpdatedAt = app.UpdatedAt,
            Customer = new CustomerDto(
                app.Customer.Id,
                app.Customer.FirstName,
                app.Customer.LastName,
                app.Customer.Email,
                app.Customer.PhoneNumber,
                app.Customer.AnnualIncome,
                app.Customer.CreditScore
            ),
            Documents = app.Documents.Select(d => new DocumentDto(
                d.Id,
                d.FileName,
                d.DocumentType,
                d.StorageUrl,
                d.UploadedAt
            )).ToList(),
            AssessmentResult = app.AssessmentResult != null ? new AssessmentResultDto(
                app.AssessmentResult.Id,
                app.AssessmentResult.AiScore,
                app.AssessmentResult.DecisionRecommendation,
                app.AssessmentResult.Explanation,
                app.AssessmentResult.ConfidenceScore,
                app.AssessmentResult.AssessedAt
            ) : null
        };
    }
}

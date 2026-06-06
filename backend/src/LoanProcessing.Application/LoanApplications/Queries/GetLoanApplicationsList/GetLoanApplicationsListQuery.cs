using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using MediatR;
using Microsoft.EntityFrameworkCore;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Domain.Enums;

namespace LoanProcessing.Application.LoanApplications.Queries.GetLoanApplicationsList;

public record GetLoanApplicationsListQuery(string? SearchTerm, LoanStatus? StatusFilter) : IRequest<List<LoanApplicationSummaryDto>>;

public record LoanApplicationSummaryDto
{
    public Guid Id { get; init; }
    public string CustomerName { get; init; } = string.Empty;
    public string CustomerEmail { get; init; } = string.Empty;
    public decimal AmountRequested { get; init; }
    public int TermMonths { get; init; }
    public LoanStatus Status { get; init; }
    public string StatusText => Status.ToString();
    public int? AiScore { get; init; }
    public string? DecisionRecommendation { get; init; }
    public DateTime CreatedAt { get; init; }
}

public class GetLoanApplicationsListQueryHandler : IRequestHandler<GetLoanApplicationsListQuery, List<LoanApplicationSummaryDto>>
{
    private readonly IApplicationDbContext _context;

    public GetLoanApplicationsListQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<LoanApplicationSummaryDto>> Handle(GetLoanApplicationsListQuery request, CancellationToken cancellationToken)
    {
        var query = _context.LoanApplications
            .Include(a => a.Customer)
            .Include(a => a.AssessmentResult)
            .AsQueryable();

        if (request.StatusFilter.HasValue)
        {
            query = query.Where(a => a.Status == request.StatusFilter.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.SearchTerm))
        {
            var search = request.SearchTerm.ToLower();
            query = query.Where(a =>
                a.Customer!.FirstName.ToLower().Contains(search) ||
                a.Customer!.LastName.ToLower().Contains(search) ||
                a.Customer!.Email.ToLower().Contains(search) ||
                a.Purpose.ToLower().Contains(search)
            );
        }

        var apps = await query
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync(cancellationToken);

        return apps.Select(a => new LoanApplicationSummaryDto
        {
            Id = a.Id,
            CustomerName = a.Customer != null ? $"{a.Customer.FirstName} {a.Customer.LastName}" : "Unknown",
            CustomerEmail = a.Customer?.Email ?? string.Empty,
            AmountRequested = a.AmountRequested,
            TermMonths = a.TermMonths,
            Status = a.Status,
            AiScore = a.AssessmentResult?.AiScore,
            DecisionRecommendation = a.AssessmentResult?.DecisionRecommendation,
            CreatedAt = a.CreatedAt
        }).ToList();
    }
}

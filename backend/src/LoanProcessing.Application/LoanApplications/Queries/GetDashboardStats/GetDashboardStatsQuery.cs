using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using MediatR;
using Microsoft.EntityFrameworkCore;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Domain.Enums;

namespace LoanProcessing.Application.LoanApplications.Queries.GetDashboardStats;

public record GetDashboardStatsQuery : IRequest<DashboardStatsDto>;

public record DashboardStatsDto
{
    public int TotalApplications { get; init; }
    public decimal TotalAmountRequested { get; init; }
    public int ApprovedCount { get; init; }
    public decimal ApprovedAmount { get; init; }
    public int RejectedCount { get; init; }
    public int PendingCount { get; init; }
    public int UnderReviewCount { get; init; }
    public double AverageAiScore { get; init; }
    public List<StatusDistributionDto> StatusDistribution { get; init; } = new();
    public List<MonthlyStatsDto> MonthlyStats { get; init; } = new();
}

public record StatusDistributionDto(string Status, int Count, double Percentage);
public record MonthlyStatsDto(string Month, int Count, decimal Volume);

public class GetDashboardStatsQueryHandler : IRequestHandler<GetDashboardStatsQuery, DashboardStatsDto>
{
    private readonly IApplicationDbContext _context;

    public GetDashboardStatsQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<DashboardStatsDto> Handle(GetDashboardStatsQuery request, CancellationToken cancellationToken)
    {
        var apps = await _context.LoanApplications
            .Include(a => a.AssessmentResult)
            .ToListAsync(cancellationToken);

        if (!apps.Any())
        {
            return new DashboardStatsDto();
        }

        int total = apps.Count;
        decimal totalAmt = apps.Sum(a => a.AmountRequested);
        int approved = apps.Count(a => a.Status == LoanStatus.Approved);
        decimal approvedAmt = apps.Where(a => a.Status == LoanStatus.Approved).Sum(a => a.AmountRequested);
        int rejected = apps.Count(a => a.Status == LoanStatus.Rejected);
        int pending = apps.Count(a => a.Status == LoanStatus.Submitted || a.Status == LoanStatus.PendingAiAssessment);
        int underReview = apps.Count(a => a.Status == LoanStatus.UnderReview);

        // Average AI score for evaluated applications
        var evaluatedApps = apps.Where(a => a.AssessmentResult != null).ToList();
        double avgAiScore = evaluatedApps.Any() ? evaluatedApps.Average(a => a.AssessmentResult!.AiScore) : 0;

        // Group status
        var statusDist = apps.GroupBy(a => a.Status)
            .Select(g => new StatusDistributionDto(
                g.Key.ToString(),
                g.Count(),
                (double)g.Count() / total * 100
            )).ToList();

        // Group monthly - simulate standard distribution for demo purposes
        var monthlyMap = new Dictionary<string, (int count, decimal vol)>();
        foreach (var app in apps)
        {
            var month = app.CreatedAt.ToString("MMM yyyy");
            if (!monthlyMap.ContainsKey(month))
            {
                monthlyMap[month] = (0, 0);
            }
            var (c, v) = monthlyMap[month];
            monthlyMap[month] = (c + 1, v + app.AmountRequested);
        }

        var monthlyStats = monthlyMap
            .Select(kv => new MonthlyStatsDto(kv.Key, kv.Value.count, kv.Value.vol))
            .ToList();

        return new DashboardStatsDto
        {
            TotalApplications = total,
            TotalAmountRequested = totalAmt,
            ApprovedCount = approved,
            ApprovedAmount = approvedAmt,
            RejectedCount = rejected,
            PendingCount = pending,
            UnderReviewCount = underReview,
            AverageAiScore = avgAiScore,
            StatusDistribution = statusDist,
            MonthlyStats = monthlyStats
        };
    }
}

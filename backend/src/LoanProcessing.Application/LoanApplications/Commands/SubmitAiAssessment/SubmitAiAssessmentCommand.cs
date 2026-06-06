using System;
using System.Threading;
using System.Threading.Tasks;
using MediatR;
using Microsoft.EntityFrameworkCore;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Domain.Entities;
using LoanProcessing.Domain.Enums;

namespace LoanProcessing.Application.LoanApplications.Commands.SubmitAiAssessment;

public record SubmitAiAssessmentCommand : IRequest<bool>
{
    public Guid LoanApplicationId { get; init; }
    public int AiScore { get; init; }
    public string DecisionRecommendation { get; init; } = string.Empty; // Approved, ManualReview, Rejected
    public string Explanation { get; init; } = string.Empty;
    public decimal ConfidenceScore { get; init; }
}

public class SubmitAiAssessmentCommandHandler : IRequestHandler<SubmitAiAssessmentCommand, bool>
{
    private readonly IApplicationDbContext _context;

    public SubmitAiAssessmentCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<bool> Handle(SubmitAiAssessmentCommand request, CancellationToken cancellationToken)
    {
        var app = await _context.LoanApplications
            .Include(a => a.AssessmentResult)
            .FirstOrDefaultAsync(a => a.Id == request.LoanApplicationId, cancellationToken);

        if (app == null)
        {
            return false;
        }

        // Set status based on AI recommendation
        var newStatus = LoanStatus.UnderReview; // Default
        if (request.DecisionRecommendation.Equals("Approved", StringComparison.OrdinalIgnoreCase))
        {
            newStatus = LoanStatus.Approved;
        }
        else if (request.DecisionRecommendation.Equals("Rejected", StringComparison.OrdinalIgnoreCase))
        {
            newStatus = LoanStatus.Rejected;
        }

        app.Status = newStatus;
        app.UpdatedAt = DateTime.UtcNow;

        if (app.AssessmentResult == null)
        {
            app.AssessmentResult = new AssessmentResult
            {
                LoanApplicationId = app.Id,
                AiScore = request.AiScore,
                DecisionRecommendation = request.DecisionRecommendation,
                Explanation = request.Explanation,
                ConfidenceScore = request.ConfidenceScore,
                AssessedAt = DateTime.UtcNow
            };
        }
        else
        {
            app.AssessmentResult.AiScore = request.AiScore;
            app.AssessmentResult.DecisionRecommendation = request.DecisionRecommendation;
            app.AssessmentResult.Explanation = request.Explanation;
            app.AssessmentResult.ConfidenceScore = request.ConfidenceScore;
            app.AssessmentResult.AssessedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }
}

using System;

namespace LoanProcessing.Domain.Entities;

public class AssessmentResult
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid LoanApplicationId { get; set; }
    public int AiScore { get; set; }
    public string DecisionRecommendation { get; set; } = string.Empty; // Approved, ManualReview, Rejected
    public string Explanation { get; set; } = string.Empty;
    public decimal ConfidenceScore { get; set; }
    public DateTime AssessedAt { get; set; } = DateTime.UtcNow;

    // Navigation property
    public LoanApplication? LoanApplication { get; set; }
}

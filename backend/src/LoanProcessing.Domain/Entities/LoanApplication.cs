using System;
using System.Collections.Generic;
using LoanProcessing.Domain.Enums;

namespace LoanProcessing.Domain.Entities;

public class LoanApplication
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid CustomerId { get; set; }
    public decimal AmountRequested { get; set; }
    public int TermMonths { get; set; }
    public string Purpose { get; set; } = string.Empty;
    public LoanStatus Status { get; set; } = LoanStatus.Submitted;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public Customer? Customer { get; set; }
    public ICollection<Document> Documents { get; set; } = new List<Document>();
    public AssessmentResult? AssessmentResult { get; set; }
}

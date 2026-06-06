using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using LoanProcessing.Domain.Entities;
using LoanProcessing.Domain.Enums;

namespace LoanProcessing.Infrastructure.Persistence;

public class ApplicationDbContextInitializer
{
    private readonly ILogger<ApplicationDbContextInitializer> _logger;
    private readonly ApplicationDbContext _context;

    public ApplicationDbContextInitializer(ILogger<ApplicationDbContextInitializer> logger, ApplicationDbContext context)
    {
        _logger = logger;
        _context = context;
    }

    public async Task InitializeAsync()
    {
        try
        {
            if (_context.Database.IsSqlServer())
            {
                await _context.Database.EnsureCreatedAsync();
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "An error occurred while initializing the database.");
            throw;
        }
    }

    public async Task SeedAsync()
    {
        try
        {
            await TrySeedAsync();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "An error occurred while seeding the database.");
            throw;
        }
    }

    private async Task TrySeedAsync()
    {
        // Check if database already has seed data
        if (_context.Customers.Any())
        {
            return;
        }

        _logger.LogInformation("Seeding database with realistic loan applications...");

        // 1. Excellent Credit Applicant (Auto-Approved)
        var customer1 = new Customer
        {
            FirstName = "Eleanor",
            LastName = "Vance",
            Email = "eleanor.vance@example.com",
            PhoneNumber = "+1 (555) 234-5678",
            AnnualIncome = 145000m,
            CreditScore = 780,
            CreatedAt = DateTime.UtcNow.AddMonths(-3)
        };

        var loan1 = new LoanApplication
        {
            Customer = customer1,
            AmountRequested = 35000m,
            TermMonths = 36,
            Purpose = "Business Expansion & IT Upgrades",
            Status = LoanStatus.Approved,
            CreatedAt = DateTime.UtcNow.AddMonths(-3),
            UpdatedAt = DateTime.UtcNow.AddMonths(-3)
        };

        var assessment1 = new AssessmentResult
        {
            LoanApplication = loan1,
            AiScore = 94,
            DecisionRecommendation = "Approved",
            Explanation = "### Automated Risk Assessment Summary\n**Decision:** **Auto-Approved**\n**Risk Score:** 94/100\n\n* **Credit Rating:** Exceptional (780).\n* **Debt-to-Income (DTI):** 3.2%.\n* **Income Sufficiency:** Verified Annual Income of $145,000 provides excellent coverage.\n\nImmediate approval recommended.",
            ConfidenceScore = 0.98m,
            AssessedAt = DateTime.UtcNow.AddMonths(-3)
        };

        // 2. Subprime Applicant (Auto-Rejected)
        var customer2 = new Customer
        {
            FirstName = "Marcus",
            LastName = "Brody",
            Email = "marcus.brody@example.com",
            PhoneNumber = "+1 (555) 876-5432",
            AnnualIncome = 42000m,
            CreditScore = 520,
            CreatedAt = DateTime.UtcNow.AddMonths(-2)
        };

        var loan2 = new LoanApplication
        {
            Customer = customer2,
            AmountRequested = 15000m,
            TermMonths = 24,
            Purpose = "Debt Consolidation",
            Status = LoanStatus.Rejected,
            CreatedAt = DateTime.UtcNow.AddMonths(-2),
            UpdatedAt = DateTime.UtcNow.AddMonths(-2)
        };

        var assessment2 = new AssessmentResult
        {
            LoanApplication = loan2,
            AiScore = 41,
            DecisionRecommendation = "Rejected",
            Explanation = "### Automated Risk Assessment Summary\n**Decision:** **Auto-Rejected**\n**Risk Score:** 41/100\n\n* **Credit Rating:** Subprime (520).\n* **Debt-to-Income (DTI):** 19.5%.\n* **Income Sufficiency:** Subprime credit indicates critical repayment risk. Reject recommendation.",
            ConfidenceScore = 0.94m,
            AssessedAt = DateTime.UtcNow.AddMonths(-2)
        };

        // 3. Medium Credit Applicant (Manual Review)
        var customer3 = new Customer
        {
            FirstName = "Sophia",
            LastName = "Chen",
            Email = "sophia.chen@example.com",
            PhoneNumber = "+1 (555) 345-6789",
            AnnualIncome = 78000m,
            CreditScore = 670,
            CreatedAt = DateTime.UtcNow.AddMonths(-1)
        };

        var loan3 = new LoanApplication
        {
            Customer = customer3,
            AmountRequested = 50000m,
            TermMonths = 60,
            Purpose = "Home Refinancing",
            Status = LoanStatus.UnderReview,
            CreatedAt = DateTime.UtcNow.AddMonths(-1),
            UpdatedAt = DateTime.UtcNow.AddMonths(-1)
        };

        var assessment3 = new AssessmentResult
        {
            LoanApplication = loan3,
            AiScore = 72,
            DecisionRecommendation = "ManualReview",
            Explanation = "### Automated Risk Assessment Summary\n**Decision:** **Manual Underwriting Required**\n**Risk Score:** 72/100\n\n* **Credit Rating:** Fair/Good (670).\n* **Debt-to-Income (DTI):** 13.8%.\n* **Purpose Check:** Home Improvement equity evaluation requested. Recommend validation of property evaluation.",
            ConfidenceScore = 0.90m,
            AssessedAt = DateTime.UtcNow.AddMonths(-1)
        };

        // Add to DB
        _context.Customers.AddRange(customer1, customer2, customer3);
        _context.LoanApplications.AddRange(loan1, loan2, loan3);
        _context.AssessmentResults.AddRange(assessment1, assessment2, assessment3);

        await _context.SaveChangesAsync();
        _logger.LogInformation("Database seeding completed successfully.");
    }
}

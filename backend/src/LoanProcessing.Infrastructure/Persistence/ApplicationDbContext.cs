using Microsoft.EntityFrameworkCore;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Domain.Entities;

namespace LoanProcessing.Infrastructure.Persistence;

public class ApplicationDbContext : DbContext, IApplicationDbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<LoanApplication> LoanApplications => Set<LoanApplication>();
    public DbSet<Document> Documents => Set<Document>();
    public DbSet<AssessmentResult> AssessmentResults => Set<AssessmentResult>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Customer Configurations
        modelBuilder.Entity<Customer>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.FirstName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.LastName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Email).IsRequired().HasMaxLength(150);
            entity.Property(e => e.PhoneNumber).HasMaxLength(20);
            entity.Property(e => e.AnnualIncome).HasPrecision(18, 2);
            entity.HasIndex(e => e.Email).IsUnique();
        });

        // LoanApplication Configurations
        modelBuilder.Entity<LoanApplication>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.AmountRequested).HasPrecision(18, 2);
            entity.Property(e => e.Purpose).IsRequired().HasMaxLength(250);
            entity.Property(e => e.Status).HasConversion<string>().HasMaxLength(50);

            entity.HasOne(e => e.Customer)
                .WithMany(c => c.LoanApplications)
                .HasForeignKey(e => e.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Document Configurations
        modelBuilder.Entity<Document>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.FileName).IsRequired().HasMaxLength(250);
            entity.Property(e => e.DocumentType).HasConversion<string>().HasMaxLength(50);
            entity.Property(e => e.StorageUrl).HasMaxLength(2048);

            entity.HasOne(e => e.LoanApplication)
                .WithMany(l => l.Documents)
                .HasForeignKey(e => e.LoanApplicationId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // AssessmentResult Configurations
        modelBuilder.Entity<AssessmentResult>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.DecisionRecommendation).IsRequired().HasMaxLength(50);
            entity.Property(e => e.ConfidenceScore).HasPrecision(5, 2);
            entity.Property(e => e.Explanation); // default nvarchar(max)

            entity.HasOne(e => e.LoanApplication)
                .WithOne(l => l.AssessmentResult)
                .HasForeignKey<AssessmentResult>(e => e.LoanApplicationId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}

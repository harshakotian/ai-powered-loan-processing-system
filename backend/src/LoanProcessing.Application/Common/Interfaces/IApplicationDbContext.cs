using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using LoanProcessing.Domain.Entities;

namespace LoanProcessing.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    DbSet<Customer> Customers { get; }
    DbSet<LoanApplication> LoanApplications { get; }
    DbSet<Document> Documents { get; }
    DbSet<AssessmentResult> AssessmentResults { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}

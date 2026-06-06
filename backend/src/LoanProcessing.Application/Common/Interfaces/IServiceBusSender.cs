using System.Threading.Tasks;
using LoanProcessing.Domain.Entities;

namespace LoanProcessing.Application.Common.Interfaces;

public interface IServiceBusSender
{
    Task PublishLoanApplicationSubmittedAsync(LoanApplication loanApplication);
}

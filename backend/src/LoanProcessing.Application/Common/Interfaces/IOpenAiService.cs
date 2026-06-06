using System.Threading.Tasks;
using LoanProcessing.Domain.Entities;

namespace LoanProcessing.Application.Common.Interfaces;

public interface IOpenAiService
{
    Task<AssessmentResult> AssessLoanApplicationAsync(LoanApplication loanApplication, Customer customer);
    Task<string> ChatAboutLoanAsync(string conversationHistoryJson, string userMessage, LoanApplication loanApplication, Customer customer);
}

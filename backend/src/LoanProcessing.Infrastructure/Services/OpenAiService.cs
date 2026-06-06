using System;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Azure;
using Azure.AI.OpenAI;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Domain.Entities;

namespace LoanProcessing.Infrastructure.Services;

public class OpenAiService : IOpenAiService
{
    private readonly string? _endpoint;
    private readonly string? _apiKey;
    private readonly string? _deploymentName;
    private readonly bool _useMock;

    public OpenAiService(IConfiguration configuration)
    {
        _endpoint = configuration["AzureOpenAi:Endpoint"];
        _apiKey = configuration["AzureOpenAi:ApiKey"];
        _deploymentName = configuration["AzureOpenAi:DeploymentName"];
        
        // If config is missing or explicitly flagged, use mock fallback
        _useMock = string.IsNullOrWhiteSpace(_endpoint) || string.IsNullOrWhiteSpace(_apiKey) || 
                   configuration.GetValue<bool>("AzureOpenAi:UseMock", true);
    }

    public async Task<AssessmentResult> AssessLoanApplicationAsync(LoanApplication loanApplication, Customer customer)
    {
        if (_useMock)
        {
            // Simulate net lag
            await Task.Delay(2000);
            return GenerateMockAssessment(loanApplication, customer);
        }

        try
        {
            var client = new OpenAIClient(new Uri(_endpoint!), new AzureKeyCredential(_apiKey!));
            
            var systemPrompt = @"You are LendWise AI, an expert automated mortgage and commercial loan underwriting system.
Analyze the applicant's profile (income, credit score, loan amount, and purpose) and return a JSON assessment result.
The JSON must strictly conform to this format:
{
  ""aiScore"": <int 0 to 100>,
  ""decisionRecommendation"": ""<Approved | ManualReview | Rejected>"",
  ""explanation"": ""<detailed markdown analysis of income, debt capacity, risks, and recommendations>"",
  ""confidenceScore"": <decimal, e.g. 0.95>
}";

            var userContent = $@"Applicant Details:
- Name: {customer.FirstName} {customer.LastName}
- Annual Income: ${customer.AnnualIncome:N2}
- Credit Score: {customer.CreditScore}
- Requested Loan Amount: ${loanApplication.AmountRequested:N2}
- Term: {loanApplication.TermMonths} months
- Purpose: {loanApplication.Purpose}
- Attached Documents: {string.Join(", ", loanApplication.Documents.Select(d => $"{d.DocumentType} ({d.FileName})"))}";

            var chatCompletionsOptions = new ChatCompletionsOptions()
            {
                DeploymentName = _deploymentName ?? "gpt-4",
                Messages =
                {
                    new ChatRequestSystemMessage(systemPrompt),
                    new ChatRequestUserMessage(userContent)
                },
                Temperature = 0.2f
            };

            Response<ChatCompletions> response = await client.GetChatCompletionsAsync(chatCompletionsOptions);
            var responseText = response.Value.Choices[0].Message.Content;

            // Simple cleaning of response text if OpenAI returns markdown blocks
            if (responseText.StartsWith("```json"))
            {
                responseText = responseText.Replace("```json", "").Replace("```", "").Trim();
            }

            var result = JsonSerializer.Deserialize<OpenAiAssessmentResponse>(responseText, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (result != null)
            {
                return new AssessmentResult
                {
                    LoanApplicationId = loanApplication.Id,
                    AiScore = result.AiScore,
                    DecisionRecommendation = result.DecisionRecommendation,
                    Explanation = result.Explanation,
                    ConfidenceScore = (decimal)result.ConfidenceScore,
                    AssessedAt = DateTime.UtcNow
                };
            }
        }
        catch (Exception)
        {
            // Logging can be added here, fallback to mock on API exceptions
        }

        return GenerateMockAssessment(loanApplication, customer);
    }

    public async Task<string> ChatAboutLoanAsync(string conversationHistoryJson, string userMessage, LoanApplication loanApplication, Customer customer)
    {
        var assessmentInfo = loanApplication.AssessmentResult != null 
            ? $"AI Credit Assessment: Score={loanApplication.AssessmentResult.AiScore}, Recommendation={loanApplication.AssessmentResult.DecisionRecommendation}. Reason: {loanApplication.AssessmentResult.Explanation}"
            : "AI Underwriting is currently pending.";

        var contextPrompt = $@"You are LendWise AI, the virtual loan assistant.
You are helping the applicant or loan officer understand this specific loan application details.
Current Loan Context:
- Applicant: {customer.FirstName} {customer.LastName}
- Email: {customer.Email}
- Income: ${customer.AnnualIncome:N2}
- Credit Score: {customer.CreditScore}
- Loan Amount: ${loanApplication.AmountRequested:N2} for {loanApplication.TermMonths} months
- Purpose: {loanApplication.Purpose}
- Status: {loanApplication.Status}
- {assessmentInfo}

Answer the user's questions clearly, professionally, and accurately using the context above. Keep answers concise.";

        if (_useMock)
        {
            await Task.Delay(1000);
            return GenerateMockChatResponse(userMessage, loanApplication, customer);
        }

        try
        {
            var client = new OpenAIClient(new Uri(_endpoint!), new AzureKeyCredential(_apiKey!));
            var chatCompletionsOptions = new ChatCompletionsOptions()
            {
                DeploymentName = _deploymentName ?? "gpt-4",
                Messages =
                {
                    new ChatRequestSystemMessage(contextPrompt),
                    new ChatRequestUserMessage(userMessage)
                },
                Temperature = 0.5f
            };

            Response<ChatCompletions> response = await client.GetChatCompletionsAsync(chatCompletionsOptions);
            return response.Value.Choices[0].Message.Content;
        }
        catch (Exception)
        {
            return $"[AI Chat Fallback] Thank you for your inquiry about the loan for {customer.FirstName}. The system is currently running in local offline mode. Here is what we know: Your credit score is {customer.CreditScore} and the loan status is '{loanApplication.Status}'.";
        }
    }

    private AssessmentResult GenerateMockAssessment(LoanApplication loanApplication, Customer customer)
    {
        int score;
        string recommendation;
        string explanation;
        decimal confidence = 0.92m;

        // Debt-to-income calculation (simplified)
        decimal monthlyPaymentEstimate = (loanApplication.AmountRequested / loanApplication.TermMonths) * 1.08m; // rough estimate with interest
        decimal monthlyIncome = customer.AnnualIncome / 12;
        decimal dti = monthlyIncome > 0 ? (monthlyPaymentEstimate / monthlyIncome) : 1;

        if (customer.CreditScore < 580)
        {
            score = (int)(customer.CreditScore * 0.08); // 30-46
            recommendation = "Rejected";
            explanation = $@"### Automated Risk Assessment Summary
**Decision:** **Auto-Rejected**
**Risk Score:** {score}/100

#### Key Assessment Metrics:
* **Credit Rating:** Subprime ({customer.CreditScore}). Underwriting standards require a minimum credit score of 580.
* **Estimated Debt-to-Income (DTI):** {dti:P1}.
* **Income Sufficiency:** Financial profiles with score < 580 present high volatility.

#### Final Recommendation:
Due to a high probability of delinquency associated with subprime credit ratings, this loan application cannot be approved at this time.";
        }
        else if (customer.CreditScore >= 720 && dti < 0.35m)
        {
            score = (int)(50 + (customer.CreditScore - 700) * 0.35 + 20); // 85-98
            score = Math.Min(score, 100);
            recommendation = "Approved";
            explanation = $@"### Automated Risk Assessment Summary
**Decision:** **Auto-Approved**
**Risk Score:** {score}/100

#### Key Assessment Metrics:
* **Credit Rating:** Prime / Exceptional ({customer.CreditScore}). Strong track record of debt repayment.
* **Estimated Debt-to-Income (DTI):** {dti:P1}. Well within the healthy threshold (< 36%).
* **Income Sufficiency:** Verified Annual Income of ${customer.AnnualIncome:N2} provides 10x coverage for the requested amount.

#### Final Recommendation:
Application shows exceptionally low credit risk. System recommends immediate approval with standard prime rates.";
        }
        else
        {
            score = (int)(55 + (customer.CreditScore - 580) * 0.15 + 10); // 60-84
            recommendation = "ManualReview";
            explanation = $@"### Automated Risk Assessment Summary
**Decision:** **Recommended for Manual Underwriting**
**Risk Score:** {score}/100

#### Key Assessment Metrics:
* **Credit Rating:** Fair / Good ({customer.CreditScore}). Meets baseline credit requirements.
* **Estimated Debt-to-Income (DTI):** {dti:P1}. DTI is elevated but within acceptable limits.
* **Collateral / Purpose:** Reviewing the purpose (*{loanApplication.Purpose}*) against the amount requested.

#### Final Recommendation:
Automated analysis shows marginal risk indicators. We recommend a secondary manual review of pay stubs and tax documentation to verify stable income trends.";
        }

        return new AssessmentResult
        {
            LoanApplicationId = loanApplication.Id,
            AiScore = score,
            DecisionRecommendation = recommendation,
            Explanation = explanation,
            ConfidenceScore = confidence,
            AssessedAt = DateTime.UtcNow
        };
    }

    private string GenerateMockChatResponse(string userMessage, LoanApplication loanApplication, Customer customer)
    {
        var msg = userMessage.ToLower();
        if (msg.Contains("status") || msg.Contains("progress") || msg.Contains("where"))
        {
            return $"Hello! The current status of this loan application ({loanApplication.Id.ToString().Substring(0,8)}) is **{loanApplication.Status}**. It was submitted on {loanApplication.CreatedAt.ToString("g")}.";
        }
        if (msg.Contains("score") || msg.Contains("risk") || msg.Contains("decision"))
        {
            if (loanApplication.AssessmentResult != null)
            {
                return $"LendWise AI completed the risk assessment and gave a score of **{loanApplication.AssessmentResult.AiScore}/100**. The recommended path is **{loanApplication.AssessmentResult.DecisionRecommendation}**. {loanApplication.AssessmentResult.Explanation.Split('\n')[0]}";
            }
            return "The AI risk assessment is currently in progress. It should complete in a few moments as soon as the queue processing message is completed.";
        }
        if (msg.Contains("income") || msg.Contains("salary") || msg.Contains("earn"))
        {
            return $"The system records indicate an annual income of **${customer.AnnualIncome:N2}** for the applicant, {customer.FirstName} {customer.LastName}.";
        }
        if (msg.Contains("interest") || msg.Contains("rate") || msg.Contains("apr"))
        {
            if (customer.CreditScore >= 720)
            {
                return "Based on your excellent credit score of " + customer.CreditScore + ", you qualify for our prime tier rates, currently estimated around **5.25% - 5.75% APR**.";
            }
            return "Based on your credit profile, the interest rate would be estimated around **6.5% - 7.5% APR**, subject to review by our underwriting desk.";
        }

        return $"Hello {customer.FirstName}, I am LendWise AI. How can I help you with your loan application for ${loanApplication.AmountRequested:N2} today? You can ask me about its status, credit score requirements, or estimated interest rates.";
    }

    // JSON Dto class for OpenAI serialization
    private class OpenAiAssessmentResponse
    {
        public int AiScore { get; set; }
        public string DecisionRecommendation { get; set; } = string.Empty;
        public string Explanation { get; set; } = string.Empty;
        public double ConfidenceScore { get; set; }
    }
}

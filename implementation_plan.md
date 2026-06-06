# AI-Powered Loan Processing System - Implementation Plan

The AI-Powered Loan Processing System is a secure, cloud-native enterprise application for managing loan applications, automating risk assessment using Azure OpenAI, and driving asynchronous workflow updates using Azure Service Bus.

This implementation plan defines the complete architecture, structure, and database schema for the system.

---

## User Review Required

> [!IMPORTANT]
> The solution is designed to run locally using Docker (with local SQL Server and local emulations/mocks for Azure Service Bus and Azure OpenAI if cloud credentials are not supplied) and in Azure using Terraform deployment.
> 
> Please review and approve the following design decisions:
> 1. **Local Development Mocks**: To ensure you can run the system immediately without active Azure credentials, we will implement mock fallbacks for Azure Service Bus and Azure OpenAI in the local development environment, switchable via `appsettings.json`.
> 2. **AI Flow**: When a loan application is submitted, it is written to the DB as "Pending AI Assessment" and a message is sent to Azure Service Bus. A background service listens to this queue, calls Azure OpenAI to perform automated income verification, credit risk scoring, and text sentiment analysis, then saves the result and updates the status to "Under Review" or "Auto-Rejected/Auto-Approved".
> 3. **UI / Styling**: The frontend will use a modern, interactive Dark/Light Mode interface with a clean dashboard, application wizard (with drag-and-drop document upload), and a real-time loan details page featuring interactive AI scoring visuals.

---

## Proposed Project Structure

We will create a multi-project solution in `.NET 8` for the backend and a Vite+React+TS app for the frontend.

```
d:/HRK/Inhouse_Projects/
├── .github/
│   └── workflows/
│       ├── build-and-test.yml
│       └── deploy-infrastructure.yml
├── terraform/
│   ├── main.tf
│   ├── variables.tf
│   ├── outputs.tf
│   └── provider.tf
├── docker-compose.yml
├── backend/
│   ├── LoanProcessing.sln
│   ├── src/
│   │   ├── LoanProcessing.Domain/
│   │   │   ├── Entities/
│   │   │   │   ├── LoanApplication.cs
│   │   │   │   ├── Customer.cs
│   │   │   │   ├── Document.cs
│   │   │   │   └── AssessmentResult.cs
│   │   │   ├── Enums/
│   │   │   │   ├── LoanStatus.cs
│   │   │   │   └── DocumentType.cs
│   │   │   └── Common/
│   │   ├── LoanProcessing.Application/
│   │   │   ├── Common/
│   │   │   │   ├── Interfaces/
│   │   │   │   └── Behaviours/
│   │   │   ├── LoanApplications/
│   │   │   │   ├── Commands/
│   │   │   │   │   ├── CreateLoanApplication/
│   │   │   │   │   └── UpdateLoanStatus/
│   │   │   │   └── Queries/
│   │   │   │       ├── GetLoanApplicationById/
│   │   │   │       └── GetLoanApplicationsList/
│   │   │   └── Customers/
│   │   ├── LoanProcessing.Infrastructure/
│   │   │   ├── Persistence/
│   │   │   │   ├── ApplicationDbContext.cs
│   │   │   │   └── Migrations/
│   │   │   ├── Services/
│   │   │   │   ├── ServiceBusSender.cs
│   │   │   │   ├── OpenAIClientService.cs
│   │   │   │   └── KeyVaultService.cs
│   │   │   └── BackgroundJobs/
│   │   │       └── ServiceBusQueueListener.cs
│   │   └── LoanProcessing.WebApi/
│   │       ├── Controllers/
│   │       │   ├── LoanApplicationsController.cs
│   │       │   └── DashboardController.cs
│   │       ├── Program.cs
│   │       ├── appsettings.json
│   │       └── Dockerfile
└── frontend/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── index.html
    ├── src/
    │   ├── main.tsx
    │   ├── App.tsx
    │   ├── index.css
    │   ├── components/
    │   │   ├── ThemeProvider.tsx
    │   │   ├── Navbar.tsx
    │   │   ├── Dashboard/
    │   │   ├── LoanWizard/
    │   │   └── LoanDetail/
    │   └── services/
    │       └── api.ts
```

---

## Database Schema (SQL Server)

We will use Entity Framework Core with SQL Server. The entities will map to the following tables:

### 1. `Customers`
* `Id`: `Guid` (PK)
* `FirstName`: `NVarChar(100)`
* `LastName`: `NVarChar(100)`
* `Email`: `NVarChar(150)`
* `PhoneNumber`: `NVarChar(20)`
* `AnnualIncome`: `Decimal(18,2)`
* `CreditScore`: `Int`
* `CreatedAt`: `DateTime`

### 2. `LoanApplications`
* `Id`: `Guid` (PK)
* `CustomerId`: `Guid` (FK to Customers)
* `AmountRequested`: `Decimal(18,2)`
* `TermMonths`: `Int`
* `Purpose`: `NVarChar(250)`
* `Status`: `NVarChar(50)` (Pending, Pending_AI_Assessment, Under_Review, Approved, Rejected)
* `CreatedAt`: `DateTime`
* `UpdatedAt`: `DateTime`

### 3. `Documents`
* `Id`: `Guid` (PK)
* `LoanApplicationId`: `Guid` (FK to LoanApplications)
* `FileName`: `NVarChar(250)`
* `DocumentType`: `NVarChar(50)` (PayStub, TaxReturn, IdentityProof)
* `StorageUrl`: `NVarChar(2048)`
* `UploadedAt`: `DateTime`

### 4. `AssessmentResults`
* `Id`: `Guid` (PK)
* `LoanApplicationId`: `Guid` (FK to LoanApplications)
* `AiScore`: `Int` (Scale of 0-100)
* `DecisionRecommendation`: `NVarChar(50)` (Approved, ManualReview, Rejected)
* `Explanation`: `NVarChar(MAX)`
* `ConfidenceScore`: `Decimal(5,2)`
* `AssessedAt`: `DateTime`

---

## Messaging Architecture (Azure Service Bus)

1. **Submission Event**: When a new loan application is created:
   * The Web API saves the application and publishes a `LoanApplicationSubmittedEvent` to the Azure Service Bus queue `loan-submissions-queue`.
2. **Asynchronous Processor**: A background service (`ServiceBusQueueListener`) listens on `loan-submissions-queue`.
3. **AI Processing**: The processor processes the application:
   * It calls the Azure OpenAI Service to review the customer's financial profile and documents.
   * Based on the response, it populates `AssessmentResults` in the database.
   * It transitions the loan status to `Under Review` (or `Auto-Approved`/`Auto-Rejected`).
   * It publishes a `LoanAssessmentCompletedEvent` to another queue (or logs it) to trigger notifications.

---

## Infrastructure & DevOps (Terraform, Docker, GitHub Actions)

### Terraform Resource Checklist:
- Azure Resource Group
- Azure SQL Database Server & Elastic Pool (or Single DB)
- Azure App Service Plan (Linux/Windows)
- Azure App Service for Backend Web API
- Azure App Service (Static Web App or Web App) for Frontend React Client
- Azure Service Bus Namespace + Submissions Queue
- Azure Key Vault for Secrets Configuration
- Azure OpenAI Cognitive Account

### Docker Development Environment:
- A `docker-compose.yml` including:
  1. SQL Server container (`mcr.microsoft.com/mssql/server:2022-latest`)
  2. Mock Azure Service Bus listener API (or direct in-memory fallback inside App if running without Docker)
  3. API service builds
  4. Frontend dev server setup

### CI/CD Workflow:
- `.github/workflows/build-and-test.yml`: Runs on pull requests to build frontend, backend, runs dotnet test and linting steps.
- `.github/workflows/deploy-infrastructure.yml`: Manual/release-trigger pipeline running `terraform plan` and `terraform apply`, then packaging the frontend static build and backend package and publishing to Azure App Services.

---

## Verification Plan

### Automated Verification
- **Unit Tests**:
  - Test MediatR Handlers using standard mock contexts.
  - Test Business Logic (e.g., scoring calculations, validation rules).
- **Integration Verification**:
  - Locally run database migrations.
  - Start up application services with mock configs and verify database table creations.
  - Validate API end-to-end flow using custom scripts.

### Manual Verification
- Launch the React Frontend and backend Web API locally.
- Access the dashboard at `http://localhost:5173`.
- Create a mock loan application, upload a dummy paycheck, and verify that the status moves asynchronously through Service Bus message queues and gets analyzed by Azure OpenAI (mocked or live).
- Visual checks of the user interface (dark mode, graphs, animations).

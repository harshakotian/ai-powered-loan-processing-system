# Walkthrough - AI-Powered Loan Processing System

We have successfully designed and built the complete directory structure and source code files for the **LendWise AI-Powered Loan Processing System**. 

The system implements a modern Clean Architecture pattern with CQRS (MediatR), decoupled databases, Azure Service Bus asynchronous messaging, and Azure OpenAI risk modeling.

---

## 1. Summary of Completed Components

### Backend Architecture (`.NET 8`)
- **Domain Layer (`LoanProcessing.Domain`)**: Core enums ([LoanStatus](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Domain/Enums/LoanStatus.cs), [DocumentType](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Domain/Enums/DocumentType.cs)) and entities ([Customer](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Domain/Entities/Customer.cs), [LoanApplication](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Domain/Entities/LoanApplication.cs), [Document](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Domain/Entities/Document.cs), [AssessmentResult](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Domain/Entities/AssessmentResult.cs)).
- **Application Layer (`LoanProcessing.Application`)**:
  - MediatR commands and queries including [CreateLoanApplicationCommand](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Application/LoanApplications/Commands/CreateLoanApplication/CreateLoanApplicationCommand.cs), [GetLoanApplicationByIdQuery](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Application/LoanApplications/Queries/GetLoanApplicationById/GetLoanApplicationByIdQuery.cs), [GetLoanApplicationsListQuery](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Application/LoanApplications/Queries/GetLoanApplicationsList/GetLoanApplicationsListQuery.cs), and [GetDashboardStatsQuery](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Application/LoanApplications/Queries/GetDashboardStats/GetDashboardStatsQuery.cs).
  - Business interfaces mapping DbContext, Service Bus message dispatchers, and OpenAI.
- **Infrastructure Layer (`LoanProcessing.Infrastructure`)**:
  - EF Core SQL Server DbContext configurations ([ApplicationDbContext](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Infrastructure/Persistence/ApplicationDbContext.cs)) and schema setups.
  - Automatic migration runner and development database data seeder ([ApplicationDbContextInitializer](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Infrastructure/Persistence/ApplicationDbContextInitializer.cs)).
  - Production-ready Azure OpenAI Client and a robust rule-based mock engine fallback ([OpenAiService](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Infrastructure/Services/OpenAiService.cs)).
  - Azure Service Bus client and local thread-safe memory queue listener ([ServiceBusSender](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Infrastructure/Services/ServiceBusSender.cs), [ServiceBusQueueListener](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Infrastructure/BackgroundJobs/ServiceBusQueueListener.cs), [InMemoryQueueChannel](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.Infrastructure/Services/InMemoryQueueChannel.cs)).
- **Web API Layer (`LoanProcessing.WebApi`)**:
  - Exposes REST controller endpoints ([LoanApplicationsController](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.WebApi/Controllers/LoanApplicationsController.cs) and [DashboardController](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.WebApi/Controllers/DashboardController.cs)) with Swagger integration, CORS policies, and startup pipelines configured in [Program.cs](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.WebApi/Program.cs) and [appsettings.json](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.WebApi/appsettings.json).

### Frontend UI (`React + TypeScript + Vite`)
- **Theme and CSS Variables ([index.css](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/frontend/src/index.css))**: Harmonious Dark/Light themes, custom scrollbars, transitions, glassmorphic cards, and custom CSS progress dials.
- **API Client ([api.ts](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/frontend/src/services/api.ts))**: Asynchronous fetch definitions calling backend endpoints with TypeScript typings.
- **App Layout ([App.tsx](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/frontend/src/App.tsx))**:
  - *Dashboard View*: Displaying loan volumes, approval stats, distribution SVG graphs, and tabular records.
  - *Loan Wizard Form*: Multi-step application guide incorporating profile detail inputs, income details, and document upload simulation.
  - *Risk Assessment Details*: Displaying the AI-produced credit underwriting report, risk dials, and an embedded chatbot assistant console.

### DevOps & Infrastructure
- **Docker Integration**: Multi-stage Web API [Dockerfile](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/backend/src/LoanProcessing.WebApi/Dockerfile) and a root [docker-compose.yml](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/docker-compose.yml) linking SQL Server databases and the Web API service.
- **Terraform Configurations**: Automated Azure resource deployment scripts including [provider.tf](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/terraform/provider.tf), [variables.tf](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/terraform/variables.tf), [main.tf](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/terraform/main.tf), and [outputs.tf](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/terraform/outputs.tf).
- **GitHub Actions**: Continuous integration and validation pipelines configured in [build-and-test.yml](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/.github/workflows/build-and-test.yml) and [deploy-infrastructure.yml](file:///d:/HRK/Inhouse_Projects/AI-Powered%20Loan%20Processing%20System/.github/workflows/deploy-infrastructure.yml).

---

## 2. Instructions to Run Locally (Zero Config)

To run the application locally on your machine, follow these steps:

### Prerequisites:
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js (v18 or higher)](https://nodejs.org/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Optional, to run SQL Server via Docker)

### Step A: Start the SQL Database
If you have Docker installed, spin up SQL Server using our compose file:
```powershell
docker-compose up -d db
```
*Note: If you have a local SQL Server Express or LocalDB running, update the ConnectionString in `backend/src/LoanProcessing.WebApi/appsettings.json` to point to it, and ensure SQL Server is running.*

### Step B: Run the Backend Web API
1. Navigate to the backend directory:
   ```powershell
   cd backend
   ```
2. Restore package dependencies and start the API project:
   ```powershell
   dotnet run --project src/LoanProcessing.WebApi/LoanProcessing.WebApi.csproj
   ```
3. The API will start and seed database entries.
   - Swagger Documentation will be available at: [http://localhost:5000/swagger](http://localhost:5000/swagger)
   - API endpoints will listen at: `http://localhost:5000`

### Step C: Run the React Frontend Client
1. Open a new terminal and navigate to the frontend directory:
   ```powershell
   cd frontend
   ```
2. Install the node packages:
   ```powershell
   npm install
   ```
3. Start the Vite development server:
   ```powershell
   npm run dev
   ```
4. Access the LendWise Dashboard in your web browser at: [http://localhost:3000](http://localhost:3000)

---

## 3. Asynchronous Execution Workflow Verification

When you submit a new application:
1. The React wizard posts payload to the API Controller.
2. The controller commits records to SQL Server database with a `Submitted` / `PendingAiAssessment` status badge.
3. The handler pushes a message containing the transaction Guid to the `InMemoryQueueChannel` (emulating Azure Service Bus locally).
4. The background `ServiceBusQueueListener` picks up the message asynchronously, triggers a 2-second simulation delay, and routes details to `OpenAiService`.
5. The AI service evaluates FICO ratings and income logs, and compiles a comprehensive markdown report.
6. The background listener writes the compiled report to the `AssessmentResults` table and advances the application status to `Approved`, `Rejected`, or `UnderReview`.
7. The React client detail screen polls the API, and immediately updates the UI with the visual dials and assessment reports without manual reloads!

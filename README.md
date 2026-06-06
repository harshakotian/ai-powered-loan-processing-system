# LendWise AI: Intelligent Loan Underwriting & Processing System

LendWise AI is a modern, enterprise-grade automated loan underwriting and mortgage processing system. It leverages artificial intelligence (via OpenAI/Azure OpenAI) to perform automatic credit risk analysis, calculate debt-to-income (DTI) ratios, evaluate applicant criteria, and make underwriting decision recommendations.

---

## 🌟 Key Features

*   **Automated AI Underwriting:** Deep integration with OpenAI GPT models to assess applicant financials, generate comprehensive risk reports, and recommend approval or manual review.
*   **Clean Architecture (Backend):** Built using .NET 8, following Clean Architecture principles (Domain, Application, Infrastructure, WebApi layers) to maximize testability and separation of concerns.
*   **Modern React UI (Frontend):** A premium dashboard built with React, TypeScript, Vite, and Lucide React featuring:
    *   Dynamic dark/light mode.
    *   Visual credit score gauges and interactive loan statistics.
    *   Interactive loan officer AI assistant chatbot to discuss application details.
*   **Service Bus Queue Integration:** Local in-memory queueing alongside cloud-ready Azure Service Bus integration for asynchronous background underwriting.
*   **Automatic Database Migrations:** Integrated database initialization and automatic seeding for MS SQL Server.

---

## 🏗️ Architecture Design

```
                     +---------------------------------------+
                     |           React Frontend              |
                     |           (Port: 3000)                |
                     +-------------------+-------------------+
                                         |
                                         | Proxy (/api)
                                         v
                     +-------------------+-------------------+
                     |          .NET WebApi Layer            |
                     |           (Port: 5000)                |
                     +-------------------+-------------------+
                                         |
             +---------------------------+---------------------------+
             |                                                       |
             v                                                       v
+------------+------------+                             +------------+------------+
|    Application Layer    |                             |   Infrastructure Layer  |
| (Queries, Commands, etc)|                             | (EF Core, OpenAI, SB)   |
+------------+------------+                             +------------+------------+
             |                                                       |
             v                                                       v
+------------+------------+                             +------------+------------+
|      Domain Layer       |                             |     SQL Server (DB)     |
|   (Entities & Enums)    |                             |      (Port: 1433)       |
+-------------------------+                             +-------------------------+
```

---

## 🚀 Getting Started

### Prerequisites
*   [.NET 8.0 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
*   [Node.js](https://nodejs.org/) (v18 or higher recommended)
*   [MS SQL Server](https://www.microsoft.com/sql-server/) (or Docker to run SQL Server container)

---

### 1. Database Setup
Ensure you have a SQL Server instance running. The default connection string points to `localhost,1433` with user `sa` and password `YourPassword123!`.

If using Docker, you can start the database container using the included docker-compose file:
```bash
docker-compose up -d db
```

---

### 2. Backend Setup & Run
Navigate to the `backend` folder and start the API server:
```bash
cd backend
dotnet run --project src/LoanProcessing.WebApi/LoanProcessing.WebApi.csproj
```
*   The API server will automatically run migrations and seed sample records on startup.
*   Access the Swagger API documentation directly at **`http://localhost:5000`** (which redirects to `/swagger`).

---

### 3. Frontend Setup & Run
Navigate to the `frontend` folder, install dependencies, and start the development server:
```bash
cd frontend
npm install
npm run dev
```
*   The React dashboard will be accessible at **`http://localhost:3000`**.
*   Requests to `/api` are automatically proxied to the backend at port 5000.

---

## ⚙️ Configuration

You can configure features (like mock modes and connection strings) in the backend's `appsettings.json`:

*   **`ServiceBus:UseMock`**: Set to `true` to run asynchronous underwriting tasks locally in-memory without an Azure subscription.
*   **`AzureOpenAi:UseMock`**: Set to `true` to run credit evaluations locally using a rule-based mock engine. Set to `false` and fill in `Endpoint` and `ApiKey` to use live Azure OpenAI / OpenAI service.

# Build stage
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build-env
WORKDIR /app

# Copy solution and project files
COPY LoanProcessing.sln ./
COPY src/LoanProcessing.Domain/LoanProcessing.Domain.csproj src/LoanProcessing.Domain/
COPY src/LoanProcessing.Application/LoanProcessing.Application.csproj src/LoanProcessing.Application/
COPY src/LoanProcessing.Infrastructure/LoanProcessing.Infrastructure.csproj src/LoanProcessing.Infrastructure/
COPY src/LoanProcessing.WebApi/LoanProcessing.WebApi.csproj src/LoanProcessing.WebApi/

# Restore dependencies
RUN dotnet restore

# Copy source code and build
COPY . ./
RUN dotnet publish src/LoanProcessing.WebApi/LoanProcessing.WebApi.csproj -c Release -o out

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build-env /app/out .

# Expose ports
EXPOSE 80
EXPOSE 443
EXPOSE 5000

ENV ASPNETCORE_URLS=http://+:5000
ENV ASPNETCORE_ENVIRONMENT=Development

ENTRYPOINT ["dotnet", "LoanProcessing.WebApi.dll"]

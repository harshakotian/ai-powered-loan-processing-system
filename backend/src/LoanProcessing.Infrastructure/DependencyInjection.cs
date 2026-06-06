using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using LoanProcessing.Application.Common.Interfaces;
using LoanProcessing.Infrastructure.Persistence;
using LoanProcessing.Infrastructure.Services;
using LoanProcessing.Infrastructure.BackgroundJobs;

namespace LoanProcessing.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
    {
        // 1. Configure EF Core DbContext with SQL Server
        var connectionString = configuration.GetConnectionString("DefaultConnection") ?? 
                               "Server=(localdb)\\mssqllocaldb;Database=LendWiseDb;Trusted_Connection=True;MultipleActiveResultSets=true";

        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseSqlServer(connectionString,
                b => b.MigrationsAssembly(typeof(ApplicationDbContext).Assembly.FullName)));

        services.AddScoped<IApplicationDbContext>(provider => provider.GetRequiredService<ApplicationDbContext>());

        services.AddScoped<ApplicationDbContextInitializer>();

        // 2. Register local channel singleton for in-memory Service Bus fallback
        services.AddSingleton<InMemoryQueueChannel>();

        // 3. Register Application Interfaces
        services.AddScoped<IServiceBusSender, ServiceBusSender>();
        services.AddScoped<IOpenAiService, OpenAiService>();

        // 4. Register Background Listener Job
        services.AddHostedService<ServiceBusQueueListener>();

        return services;
    }
}

using BasicFinance.Infrastructure;
using BasicFinance.Infrastructure.Seeding;
using BasicFinance.MigrationWorker;
using BasicFinance.ServiceDefaults;
using BasicFinance.SharedServiceDefaults;
using Microsoft.EntityFrameworkCore;

var builder = Host.CreateApplicationBuilder(args);
builder.AddServiceDefaults();
builder.Services.AddHostedService<Worker>();

builder.Services.AddOpenTelemetry()
    .WithTracing(tracing => tracing.AddSource(Worker.ActivitySourceName));

builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseNpgsql(builder.Configuration.GetConnectionString(ServiceDiscoveryNames.BasicFinanceDb));
    options.EnableSensitiveDataLogging();

    // Runs inside every MigrateAsync, even with no pending migrations, so the lookup tables always match SystemData.
    options.UseAsyncSeeding(SystemData.ApplyAsync);
});

builder.EnrichNpgsqlDbContext<AppDbContext>();

var host = builder.Build();
await host.RunAsync();
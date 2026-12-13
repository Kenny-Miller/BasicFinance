using System.Diagnostics;
using BasicFinance.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace BasicFinance.MigrationWorker
{
    /// <summary>
    /// Background service that migrates the BasicFinance database, which also applies
    /// <see cref="Infrastructure.Seeding.SystemData"/>, then seeds mock data in development.
    /// </summary>
    /// <param name="serviceProvider"></param>
    /// <param name="hostApplicationLifetime"></param>
    /// <param name="logger"></param>
    /// <param name="configuration"></param>
    public partial class Worker(
        IServiceProvider serviceProvider,
        IHostApplicationLifetime hostApplicationLifetime,
        ILogger<Worker> logger,
        IConfiguration configuration) : BackgroundService
    {
        public const string ActivitySourceName = "Migrations";
        private static readonly ActivitySource _activitySource = new(ActivitySourceName);

        /// <inheritdoc/>
        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            using var activity = _activitySource.StartActivity("Migrating Database", ActivityKind.Client);

            try
            {
                using var scope = serviceProvider.CreateScope();
                var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                LogMigrationStarted(logger);

                var pendingMigrations = await dbContext.Database.GetPendingMigrationsAsync(stoppingToken);
                if (!pendingMigrations.Any())
                {
                    LogNoPendingMigrationsFound(logger);
                }

                // Always migrate: the UseAsyncSeeding callback that applies SystemData runs inside MigrateAsync.
                await dbContext.Database.MigrateAsync(stoppingToken);

                var environment = serviceProvider.GetRequiredService<IHostEnvironment>();
                if (environment.IsDevelopment())
                {
                    var reseed = configuration.GetValue<bool>("MockData:Reseed");
                    await MockDataSeeder.SeedAsync(dbContext, logger, reseed, stoppingToken);
                }

                LogMigrationCompleted(logger);
            }
            catch (Exception ex)
            {
                LogMigrationErrored(logger, ex);
                activity?.AddException(ex);
                throw;
            }

            hostApplicationLifetime.StopApplication();
        }

        /// <summary>
        /// Logs the start of the database migration process.
        /// </summary>
        /// <param name="logger"></param>
        [LoggerMessage(
           EventName = nameof(LogMigrationStarted),
           Level = LogLevel.Information,
           Message = "Starting database migration...")]
        private static partial void LogMigrationStarted(ILogger logger);

        /// <summary>
        /// Logs that no pending migrations were found in the database.
        /// </summary>
        /// <param name="logger"></param>
        [LoggerMessage(
           EventName = nameof(LogNoPendingMigrationsFound),
           Level = LogLevel.Information,
           Message = "No pending migrations found")]
        private static partial void LogNoPendingMigrationsFound(ILogger logger);

        [LoggerMessage(
           EventName = nameof(LogMigrationCompleted),
           Level = LogLevel.Information,
           Message = "Database migration completed")]
        private static partial void LogMigrationCompleted(ILogger logger);

        /// <summary>
        /// Logs an error that occurred during the database migration process.
        /// </summary>
        /// <param name="logger"></param>
        /// <param name="ex"></param>
        [LoggerMessage(
           EventName = nameof(LogMigrationErrored),
           Level = LogLevel.Error,
           Message = "Database migration failed")]
        private static partial void LogMigrationErrored(ILogger logger, Exception ex);
    }
}
using Andromeda.Api.Services;

namespace Andromeda.Api.BackgroundServices
{
    public class ChargeExpirationWorker : BackgroundService
    {
        private static readonly TimeSpan CheckInterval = TimeSpan.FromHours(6);

        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<ChargeExpirationWorker> _logger;

        public ChargeExpirationWorker(
            IServiceScopeFactory scopeFactory,
            ILogger<ChargeExpirationWorker> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            await RunExpirationAsync(stoppingToken);

            using var timer = new PeriodicTimer(CheckInterval);
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                await RunExpirationAsync(stoppingToken);
            }
        }

        private async Task RunExpirationAsync(CancellationToken stoppingToken)
        {
            try
            {
                await using var scope = _scopeFactory.CreateAsyncScope();
                var expirationService = scope.ServiceProvider
                    .GetRequiredService<ChargeExpirationService>();

                var expiredCount = await expirationService.ExpireOverdueChargesAsync(stoppingToken);

                if (expiredCount > 0)
                {
                    _logger.LogInformation(
                        "Se expiraron {Count} cargos pendientes cuyo período mensual finalizó.",
                        expiredCount);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                // Graceful shutdown requested.
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error al ejecutar la expiración automática de cargos.");
            }
        }
    }
}

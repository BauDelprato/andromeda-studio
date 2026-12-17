using Andromeda.Api.Data;
using Andromeda.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Andromeda.Api.Services
{
    public class ChargeExpirationService
    {
        private readonly ApplicationDbContext _context;
        private readonly TimeProvider _timeProvider;

        public ChargeExpirationService(
            ApplicationDbContext context,
            TimeProvider timeProvider)
        {
            _context = context;
            _timeProvider = timeProvider;
        }

        /// <summary>
        /// Marks pending monthly Crew charges whose BillingPeriod month has already ended as Expired.
        /// Marca los cargos pendientes de Crew mensuales cuyo mes de BillingPeriod ya terminó como Expirado (Expired).
        /// </summary>
        public async Task<int> ExpireOverdueChargesAsync(
            CancellationToken cancellationToken = default)
        {
            var businessTimeZone = ResolveBusinessTimeZone();
            var localNow = TimeZoneInfo.ConvertTime(_timeProvider.GetUtcNow(), businessTimeZone);
            var currentMonthStart = new DateOnly(localNow.Year, localNow.Month, 1);

            return await _context.Charges
                .Where(c =>
                    c.Status == ChargeStatus.Pending &&
                    c.Type == ChargeType.Crew &&
                    c.BillingPeriod.HasValue &&
                    c.BillingPeriod.Value < currentMonthStart)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(c => c.Status, ChargeStatus.Expired),
                    cancellationToken);
        }

        private static TimeZoneInfo ResolveBusinessTimeZone()
        {
            try
            {
                return TimeZoneInfo.FindSystemTimeZoneById("America/Argentina/Buenos_Aires");
            }
            catch (TimeZoneNotFoundException)
            {
                return TimeZoneInfo.FindSystemTimeZoneById("Argentina Standard Time");
            }
        }
    }
}

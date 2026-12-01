
using Andromeda.Api.Data;
using Andromeda.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Andromeda.Api.Services
{
    public class AutomaticChargeUpdateService
    {
        private readonly ApplicationDbContext _context;

        public AutomaticChargeUpdateService(
            ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<int> UpdatePendingChargesAsync( int priceId, decimal newAmount) //update del precio de los charge cuando cambia price
        {
            var pendingCharges = await _context.Charges
                .Where(charge =>
                    charge.PriceId == priceId &&
                    charge.Status == ChargeStatus.Pending)
                .ToListAsync();

            foreach (var charge in pendingCharges)
            {
                charge.Amount = newAmount;
            }

            return pendingCharges.Count;
        }
    }
}

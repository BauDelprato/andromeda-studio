using Andromeda.Api.Data;
using Andromeda.Api.DTOs.Agencies;
using Andromeda.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Andromeda.Api.Services
{
    public class AgencyService
    {
        private readonly ApplicationDbContext _context;

        public AgencyService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<AgencyResponse>> GetAllAsync()
        {
            var agencies = await _context.Agencies
                .AsNoTracking()
                .OrderBy(a => a.Name)
                .ToListAsync();

            return agencies
                .Select(MapToResponse)
                .ToList();
        }

        public async Task<AgencyResponse?> GetByIdAsync(int id)
        {
            var agency = await _context.Agencies
                .AsNoTracking()
                .FirstOrDefaultAsync(a => a.Id == id);

            return agency == null
                ? null
                : MapToResponse(agency);
        }

        public async Task<AgencyResponse> CreateAsync(CreateAgencyRequest request)
        {
            var name = NormalizeName(request.Name);

            var alreadyExists = await _context.Agencies
                .AnyAsync(a => a.Name.ToLower() == name.ToLower());

            if (alreadyExists)
            {
                throw new InvalidOperationException(
                    "Ya existe una sucursal con ese nombre.");
            }

            var agency = new Agency
            {
                Name = name
            };

            _context.Agencies.Add(agency);

            await _context.SaveChangesAsync();

            return MapToResponse(agency);
        }

        public async Task<AgencyResponse?> UpdateAsync(int id, UpdateAgencyRequest request)
        {
            var agency = await _context.Agencies
                .FirstOrDefaultAsync(a => a.Id == id);

            if (agency == null)
            {
                return null;
            }

            if (request.Name == null)
            {
                throw new InvalidOperationException(
                    "Debe proporcionar al menos un campo para actualizar.");
            }

            var name = NormalizeName(request.Name);

            var alreadyExists = await _context.Agencies
                .AnyAsync(a =>
                    a.Id != id &&
                    a.Name.ToLower() == name.ToLower());

            if (alreadyExists)
            {
                throw new InvalidOperationException(
                    "Ya existe otra sucursal con ese nombre.");
            }

            agency.Name = name;

            await _context.SaveChangesAsync();

            return MapToResponse(agency);
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var agency = await _context.Agencies
                .FirstOrDefaultAsync(a => a.Id == id);

            if (agency == null)
            {
                return false;
            }

            var hasCashRegisters = await _context.CashRegisters
                .AnyAsync(cr => cr.AgencyId == id);

            if (hasCashRegisters)
            {
                throw new InvalidOperationException(
                    "No se puede eliminar una sucursal que tiene cajas asociadas.");
            }

            _context.Agencies.Remove(agency);

            await _context.SaveChangesAsync();

            return true;
        }

        private static string NormalizeName(string name)
        {
            if (string.IsNullOrWhiteSpace(name))
            {
                throw new InvalidOperationException(
                    "El nombre de la sucursal es obligatorio.");
            }

            return name.Trim();
        }

        private static AgencyResponse MapToResponse(Agency agency)
        {
            return new AgencyResponse
            {
                Id = agency.Id,
                Name = agency.Name
            };
        }
    }
}

using Andromeda.Api.Constants;
using Andromeda.Api.DTOs.Agencies;
using Andromeda.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Andromeda.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = AppPolicies.Agencies.Read)]
    public class AgencyController : ControllerBase
    {
        private readonly AgencyService _agencyService;

        public AgencyController(AgencyService agencyService)
        {
            _agencyService = agencyService;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<AgencyResponse>>> GetAgencies()
        {
            var agencies = await _agencyService.GetAllAsync();

            return Ok(agencies);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<AgencyResponse>> GetAgency(int id)
        {
            var agency = await _agencyService.GetByIdAsync(id);

            if (agency == null)
            {
                return NotFound();
            }

            return Ok(agency);
        }

        [HttpPost]
        [Authorize(Policy = AppPolicies.Agencies.Manage)]
        public async Task<ActionResult<AgencyResponse>> CreateAgency(
            CreateAgencyRequest request)
        {
            try
            {
                var agency = await _agencyService.CreateAsync(request);

                return CreatedAtAction(
                    nameof(GetAgency),
                    new { id = agency.Id },
                    agency);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPatch("{id}")]
        [Authorize(Policy = AppPolicies.Agencies.Manage)]
        public async Task<ActionResult<AgencyResponse>> UpdateAgency(
            int id,
            UpdateAgencyRequest request)
        {
            try
            {
                var agency = await _agencyService.UpdateAsync(id, request);

                if (agency == null)
                {
                    return NotFound();
                }

                return Ok(agency);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = AppPolicies.Agencies.Manage)]
        public async Task<IActionResult> DeleteAgency(int id)
        {
            try
            {
                var deleted = await _agencyService.DeleteAsync(id);

                if (!deleted)
                {
                    return NotFound();
                }

                return NoContent();
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}

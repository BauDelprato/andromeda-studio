using Andromeda.Api.Constants;
using Andromeda.Api.DTOs.Dashboard;
using Andromeda.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Andromeda.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = AppPolicies.Dashboard.Read)]
    public class DashboardController : ControllerBase
    {
        private readonly DashboardService _dashboardService;

        public DashboardController(DashboardService dashboardService)
        {
            _dashboardService = dashboardService;
        }

        [HttpGet("stats")]
        public async Task<ActionResult<DashboardStatsResponse>> GetStats(
            [FromQuery] DashboardStatsFilter filter,
            CancellationToken cancellationToken)
        {
            try
            {
                var stats = await _dashboardService.GetStatsAsync(filter, cancellationToken);
                return Ok(stats);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}

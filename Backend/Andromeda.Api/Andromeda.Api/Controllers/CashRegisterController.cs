using Andromeda.Api.Constants;
using Andromeda.Api.DTOs.CashRegisters;
using Andromeda.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Andromeda.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = AppPolicies.CashRegister.Read)]
    public class CashRegisterController : ControllerBase
    {
        private readonly CashRegisterService _cashRegisterService;

        public CashRegisterController(CashRegisterService cashRegisterService)
        {
            _cashRegisterService = cashRegisterService;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<CashRegisterResponse>>> GetCashRegisters(
            [FromQuery] int? agencyId = null)
        {
            var cashRegisters = await _cashRegisterService.GetAllAsync(agencyId);

            return Ok(cashRegisters);
        }

        [HttpGet("business-date")]
        public ActionResult<DateOnly> GetBusinessDate()
        {
            return Ok(_cashRegisterService.GetBusinessDate());
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<CashRegisterResponse>> GetCashRegister(int id)
        {
            var cashRegister = await _cashRegisterService.GetByIdAsync(id);

            if (cashRegister == null)
            {
                return NotFound();
            }

            return Ok(cashRegister);
        }

        [HttpPost]
        public async Task<ActionResult<CashRegisterResponse>> CreateCashRegister(
            CreateCashRegisterRequest request)
        {
            try
            {
                var cashRegister = await _cashRegisterService.CreateAsync(request);

                return CreatedAtAction(
                    nameof(GetCashRegister),
                    new { id = cashRegister.Id },
                    cashRegister);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPost("{id}/close")]
        public async Task<ActionResult<CashRegisterResponse>> CloseCashRegister(int id)
        {
            try
            {
                var cashRegister = await _cashRegisterService.CloseAsync(id);

                if (cashRegister == null)
                {
                    return NotFound();
                }

                return Ok(cashRegister);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPatch("{id}")]
        [Authorize(Policy = AppPolicies.CashRegister.Manage)]
        public async Task<ActionResult<CashRegisterResponse>> UpdateCashRegister(
            int id,
            UpdateCashRegisterRequest request)
        {
            try
            {
                var cashRegister = await _cashRegisterService.UpdateAsync(id, request);

                if (cashRegister == null)
                {
                    return NotFound();
                }

                return Ok(cashRegister);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = AppPolicies.CashRegister.Manage)]
        public async Task<IActionResult> DeleteCashRegister(int id)
        {
            try
            {
                var deleted = await _cashRegisterService.DeleteAsync(id);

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
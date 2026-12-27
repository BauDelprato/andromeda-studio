
using Andromeda.Api.Constants;
using Andromeda.Api.DTOs.Discounts;
using Andromeda.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Andromeda.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = AppPolicies.Discounts.Read)]
    public class DiscountController : ControllerBase
    {
        private readonly DiscountService _discountService;

        public DiscountController(DiscountService discountService)
        {
            _discountService = discountService;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<DiscountResponse>>> GetDiscounts()
        {
            var discounts = await _discountService.GetAllAsync();

            return Ok(discounts);
        }

        [HttpPost]
        [Authorize(Policy = AppPolicies.Discounts.Manage)]
        public async Task<ActionResult<DiscountResponse>> CreateDiscount(
            CreateDiscountRequest request)
        {
            try
            {
                var discount = await _discountService.CreateAsync(request);

                return Created(string.Empty, discount);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPut("{id}")]
        [Authorize(Policy = AppPolicies.Discounts.Manage)]
        public async Task<ActionResult<DiscountResponse>> UpdateDiscount(
            int id,
            UpdateDiscountRequest request)
        {
            try
            {
                var discount = await _discountService.UpdateAsync(id, request);

                if (discount == null)
                {
                    return NotFound();
                }

                return Ok(discount);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpDelete("{id}")]
        [Authorize(Policy = AppPolicies.Discounts.Manage)]
        public async Task<IActionResult> DeleteDiscount(int id)
        {
            var deleted = await _discountService.DeleteAsync(id);

            if (!deleted)
            {
                return NotFound();
            }

            return NoContent();
        }

        [HttpPut("{id}/toggle")]
        [Authorize(Policy = AppPolicies.Discounts.Manage)]
        public async Task<ActionResult<DiscountResponse>> ToggleDiscount(int id)
        {
            var discount = await _discountService.ToggleActiveAsync(id);

            if (discount == null)
                return NotFound();

            return Ok(discount);
        }
    }
}

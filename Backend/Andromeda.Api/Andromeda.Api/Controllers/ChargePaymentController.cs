using Andromeda.Api.Constants;
using Andromeda.Api.DTOs.ChargePayment;
using Andromeda.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Andromeda.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = AppPolicies.Charges.Read)]
    public class ChargePaymentController : ControllerBase
    {
        private readonly ChargePaymentService _chargePaymentService;

        public ChargePaymentController(ChargePaymentService chargePaymentService)
        {
            _chargePaymentService = chargePaymentService;
        }

        [HttpGet("payment/{paymentId}")]
        public async Task<ActionResult<IEnumerable<ChargePaymentResponse>>> GetByPaymentId(
            int paymentId)
        {
            var chargePayments = await _chargePaymentService.GetByPaymentIdAsync(paymentId);
            return Ok(chargePayments);
        }
    }
}

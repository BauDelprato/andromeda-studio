using Andromeda.Api.Models;
using Andromeda.Api.DTOs.ChargePayment;

namespace Andromeda.Api.DTOs.Payments
{
    public class CreatePaymentRequest
    {
        public int? AgencyId { get; set; }

        public int StudentId { get; set; }

        public decimal Amount { get; set; }

        public decimal DiscountAmount { get; set; }

        // Fecha y hora local de la zona de negocio, sin offset.
        public DateTime Date { get; set; }

        public PaymentMethod Method { get; set; }

        public string? Notes { get; set; }

        public string? TransactionReference { get; set; }

        public List<int> DiscountIds { get; set; } = new();

        public List<CreateChargePaymentRequest> Charges { get; set; } = new();
    }
}

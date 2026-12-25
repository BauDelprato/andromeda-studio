namespace Andromeda.Api.DTOs.Dashboard
{
    public class DashboardStatsFilter
    {
        /// <summary>
        /// Granularidad del período: day, week, month, year o all.
        /// </summary>
        public string Period { get; set; } = "month";

        /// <summary>
        /// Fecha de referencia en zona horaria del negocio (opcional; por defecto hoy).
        /// </summary>
        public DateOnly? ReferenceDate { get; set; }

        /// <summary>
        /// Filtro opcional por sucursal (Agency). Null incluye todas las sucursales.
        /// </summary>
        public int? AgencyId { get; set; }
    }
}

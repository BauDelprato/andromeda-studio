namespace Andromeda.Api.Services
{
    public sealed class BusinessTimeService(TimeZoneInfo timeZone)
    {
        private readonly TimeZoneInfo _timeZone = timeZone;

        public DateTimeOffset GetUtcNow() => DateTimeOffset.UtcNow;

        public DateOnly GetBusinessDate(DateTimeOffset utcInstant)
        {
            var localDateTime = TimeZoneInfo.ConvertTime(utcInstant, _timeZone);
            return DateOnly.FromDateTime(localDateTime.DateTime);
        }

        public DateOnly GetCurrentBusinessDate() =>
            GetBusinessDate(GetUtcNow());

        public DateTime ConvertBusinessLocalDateTimeToUtc(DateTime localDateTime)
        {
            if (localDateTime == default ||
                localDateTime.Kind != DateTimeKind.Unspecified)
            {
                throw new InvalidOperationException(
                    "Date debe ser una fecha y hora local de la zona de negocio, sin zona ni offset.");
            }

            if (_timeZone.IsInvalidTime(localDateTime))
            {
                throw new InvalidOperationException(
                    "Date no corresponde a una hora válida en la zona de negocio.");
            }

            if (_timeZone.IsAmbiguousTime(localDateTime))
            {
                throw new InvalidOperationException(
                    "Date es una hora ambigua en la zona de negocio.");
            }

            return TimeZoneInfo.ConvertTimeToUtc(localDateTime, _timeZone);
        }

        public DateTime GetBusinessLocalDateTime(DateTime utcDateTime)
        {
            var normalizedUtc = utcDateTime.Kind == DateTimeKind.Utc
                ? utcDateTime
                : DateTime.SpecifyKind(utcDateTime, DateTimeKind.Utc);

            return TimeZoneInfo.ConvertTimeFromUtc(normalizedUtc, _timeZone);
        }

        public DateOnly GetBusinessDate(DateTime utcDateTime) =>
            DateOnly.FromDateTime(GetBusinessLocalDateTime(utcDateTime));

        /// <summary>
        /// Convierte un rango inclusivo de fechas locales de negocio a un rango UTC semiabierto [fromUtc, toUtcExclusive).
        /// </summary>
        public (DateTime FromUtc, DateTime ToUtcExclusive) GetUtcRangeForBusinessDates(
            DateOnly fromInclusive,
            DateOnly toInclusive)
        {
            var startLocal = fromInclusive.ToDateTime(TimeOnly.MinValue, DateTimeKind.Unspecified);
            var endExclusiveLocal = toInclusive.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Unspecified);

            var fromUtc = TimeZoneInfo.ConvertTimeToUtc(startLocal, _timeZone);
            var toUtcExclusive = TimeZoneInfo.ConvertTimeToUtc(endExclusiveLocal, _timeZone);

            return (fromUtc, toUtcExclusive);
        }
    }
}

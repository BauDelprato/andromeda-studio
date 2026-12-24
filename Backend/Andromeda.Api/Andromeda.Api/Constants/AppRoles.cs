namespace Andromeda.Api.Constants
{
    public static class AppRoles
    {
        public const string Admin = "Admin";
        public const string Leader = "Leader";
        public const string Staff = "Staff";

        private static readonly HashSet<string> ValidRoles = new(StringComparer.Ordinal)
        {
            Admin,
            Leader,
            Staff
        };

        public static bool IsValid(string? role) =>
            !string.IsNullOrWhiteSpace(role) && ValidRoles.Contains(role);
    }
}

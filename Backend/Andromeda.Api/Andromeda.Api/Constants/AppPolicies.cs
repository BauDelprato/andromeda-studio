namespace Andromeda.Api.Constants
{
    public static class AppPolicies
    {

        public static class Students
        {
            public const string Read = "students:read";
            public const string Manage = "students:manage";
        }

        public static class Crews
        {
            public const string Read = "crews:read";
            public const string Manage = "crews:manage";
            public const string Create = "crews:create";
        }

        public static class Charges
        {
            public const string Read = "charges:read";
            public const string Generate = "charges:generate";
            public const string Manage = "charges:manage";
        }

        public static class Payments
        {
            public const string Read = "payments:read";
            public const string Register = "payments:register";
            public const string Cancel = "payments:cancel";
            public const string Manage = "payments:manage";
        }

        public static class CashRegister
        {
            public const string Read = "cash_register:read";
            public const string Manage = "cash_register:manage";
        }

        public static class Discounts
        {
            public const string Read = "discounts:read";
            public const string Apply = "discounts:apply";
            public const string Manage = "discounts:manage";
        }

        public static class Categories
        {
            public const string Read = "categories:read";
            public const string Apply = "categories:apply";
            public const string Manage = "categories:manage";
        }

        public static class Prices
        {
            public const string Read = "prices:read";
            public const string Apply = "prices:apply";
            public const string Manage = "prices:manage";
        }

        public static class Transactions
        {
            public const string Manage = "transactions:manage";
        }

        public static class Agencies
        {
            public const string Read = "agencies:read";
            public const string Manage = "agencies:manage";
        }

        public static class Dashboard
        {
            public const string Read = "dashboard:read";
        }
    }
}

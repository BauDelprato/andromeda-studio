using Andromeda.Api.Constants;
using Microsoft.AspNetCore.Authorization;

namespace Andromeda.Api.Extensions;

public static class AuthorizationExtensions
{
    public static IServiceCollection AddAppAuthorization(this IServiceCollection services)
    {
        // Grupos de autoridad (evitan repetir combinaciones de roles)
        string[] allRoles = [AppRoles.Admin, AppRoles.Leader, AppRoles.Staff];
        string[] leaderAndAdmin = [AppRoles.Admin, AppRoles.Leader];
        string[] adminOnly = [AppRoles.Admin];

        services.AddAuthorizationBuilder()
            // Todo endpoint sin [AllowAnonymous] exige usuario autenticado
            .SetFallbackPolicy(new AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .Build())

            // Students
            .AddPolicy(AppPolicies.Students.Read, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Students.Manage, p => p.RequireRole(allRoles))

            // Crews
            .AddPolicy(AppPolicies.Crews.Read, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Crews.Manage, p => p.RequireRole(leaderAndAdmin))
            .AddPolicy(AppPolicies.Crews.Create, p => p.RequireRole(leaderAndAdmin))


            // Charges
            .AddPolicy(AppPolicies.Charges.Read, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Charges.Generate, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Charges.Manage, p => p.RequireRole(leaderAndAdmin))

            // Payments
            .AddPolicy(AppPolicies.Payments.Read, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Payments.Register, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Payments.Cancel, p => p.RequireRole(leaderAndAdmin))
            .AddPolicy(AppPolicies.Payments.Manage, p => p.RequireRole(adminOnly))

            // CashRegister
            .AddPolicy(AppPolicies.CashRegister.Read, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.CashRegister.Manage, p => p.RequireRole(allRoles))

            // Discounts
            .AddPolicy(AppPolicies.Discounts.Read, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Discounts.Apply, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Discounts.Manage, p => p.RequireRole(adminOnly))

            // Categories
            .AddPolicy(AppPolicies.Categories.Read, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Categories.Apply, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Categories.Manage, p => p.RequireRole(leaderAndAdmin))

            // Prices
            .AddPolicy(AppPolicies.Prices.Read, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Prices.Apply, p => p.RequireRole(leaderAndAdmin))
            .AddPolicy(AppPolicies.Prices.Manage, p => p.RequireRole(adminOnly))

            // Transactions
            .AddPolicy(AppPolicies.Transactions.Manage, p => p.RequireRole(allRoles))
            
            //Agencies
            .AddPolicy(AppPolicies.Agencies.Read, p => p.RequireRole(allRoles))
            .AddPolicy(AppPolicies.Agencies.Manage, p => p.RequireRole(leaderAndAdmin))

            // Dashboard
            .AddPolicy(AppPolicies.Dashboard.Read, p => p.RequireRole(adminOnly));

        return services;
    }
}
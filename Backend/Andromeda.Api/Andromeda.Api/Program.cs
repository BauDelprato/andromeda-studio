using System.Text;
using System.Threading.RateLimiting;
using Andromeda.Api.BackgroundServices;
using Andromeda.Api.Data;
using Andromeda.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

var businessTimeZoneId = builder.Configuration["BusinessTimeZone"]
    ?? "America/Argentina/Buenos_Aires";
var businessTimeZone = TimeZoneInfo.FindSystemTimeZoneById(businessTimeZoneId);
builder.Services.AddSingleton(new BusinessTimeService(businessTimeZone));


builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:3000") // URLs de tu Frontend (React/Vite, Next, etc.)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});


builder.Services.AddControllers();


var jwtSecretKey = builder.Configuration["JwtSettings:SecretKey"] 
    ?? throw new InvalidOperationException("Falta configurar 'JwtSettings:SecretKey' en los secretos.");
var jwtIssuer = builder.Configuration["JwtSettings:Issuer"];
var jwtAudience = builder.Configuration["JwtSettings:Audience"];

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecretKey)),
            ValidateIssuer = !string.IsNullOrWhiteSpace(jwtIssuer),
            ValidIssuer = jwtIssuer,
            ValidateAudience = !string.IsNullOrWhiteSpace(jwtAudience),
            ValidAudience = jwtAudience,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });

builder.Services.AddAuthorization(options =>
{
    // Todo endpoint sin [AllowAnonymous] exige un JWT válido emitido por Andromeda.
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});

// Límite para /api/auth/google: evita que se use como amplificador de fuerza bruta/DoS.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
});

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString(
            "DefaultConnection")
    )
);

// Services
builder.Services.AddScoped<StudentService>();
builder.Services.AddScoped<CrewService>();
builder.Services.AddScoped<StudentCrewService>();

builder.Services.AddScoped<PriceService>();
builder.Services.AddScoped<ChargeService>();
builder.Services.AddScoped<ChargeGenerationService>();

builder.Services.AddScoped<PaymentService>();
builder.Services.AddScoped<ChargePaymentService>();
builder.Services.AddScoped<DiscountService>();
builder.Services.AddScoped<StudentDiscountService>();

builder.Services.AddScoped<CategoryService>();
builder.Services.AddScoped<TransactionService>();
builder.Services.AddScoped<CashRegisterService>();
builder.Services.AddScoped<AgencyService>();

builder.Services.AddScoped<AutomaticChargeGenerationService>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<AutomaticChargeUpdateService>();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<ChargeExpirationService>();
builder.Services.AddHostedService<ChargeExpirationWorker>();

builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
    app.MapScalarApiReference().AllowAnonymous();
}

app.UseCors("AllowFrontend");

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

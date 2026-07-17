using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MyMane.API.Data;
using MyMane.API.Hubs;
using MyMane.API.Security;
using MyMane.API.Models;
using MyMane.API.Services;
using MyMane.API.Services.Public;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    options.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
});
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.CustomSchemaIds(type => type.FullName?.Replace("+", "."));
});
builder.Services.AddSignalR();

builder.Services.AddDbContext<AppDbContext>(options =>
{
    var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
    options.UseNpgsql(connectionString);
});

// ─── CRM internal services ───────────────────────────────────────
builder.Services.AddScoped<JwtTokenService>();
builder.Services.AddScoped<PasswordHasherService>();
builder.Services.AddScoped<ActivityLogService>();
builder.Services.AddScoped<IActivityLogger>(sp => sp.GetRequiredService<ActivityLogService>());

// ─── Public / website-facing services ────────────────────────────
builder.Services.AddScoped<TokenService>();
builder.Services.AddScoped<ActivityLogger>();
builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
builder.Services.AddScoped<NotificationService>();
builder.Services.AddScoped<ExternalAuthService>();
builder.Services.AddScoped<WhatsAppSignatureValidator>();
builder.Services.AddScoped<WhatsAppOTPService>();
builder.Services.AddScoped<GcsService>();

builder.Services.AddHttpClient<WhatsAppService>();
builder.Services.AddHttpClient<WhatsAppApiService>();

builder.Services.Configure<GoogleCloudSettings>(builder.Configuration.GetSection("GoogleCloud"));
builder.Services.Configure<WhatsAppOTPSettings>(builder.Configuration.GetSection("WhatsAppOTP"));
builder.Services.Configure<RazorpaySettings>(builder.Configuration.GetSection("Razorpay"));

builder.Services.AddScoped<RazorpayService>();

var jwtSettings = builder.Configuration.GetSection("Jwt");
var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings["Key"] ?? throw new InvalidOperationException("Jwt:Key is missing.")));

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings["Issuer"],
            ValidAudience = jwtSettings["Audience"],
            IssuerSigningKey = signingKey,
            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });

builder.Services.AddAuthorization();

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.AllowAnyHeader()
              .AllowAnyMethod()
              .AllowAnyOrigin();
    });

    options.AddPolicy("SignalR", policy =>
    {
        policy.SetIsOriginAllowed(_ => true)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "MyMane CRM API v1");
        c.RoutePrefix = "swagger";
    });
}

app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHub<WhatsAppHub>("/hubs/whatsapp");

// Run DB migrations + seeder at startup
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var db = services.GetRequiredService<AppDbContext>();
    var hasher = services.GetRequiredService<PasswordHasherService>();
    try
    {
        // Apply pending migrations (creates DB if needed).
        // Migrations 2 (AddIsRegistered) and 4 (AddUniqueIndexOnUserEmail) are idempotent
        // via IF NOT EXISTS / EXCEPTION blocks, so this works on both fresh and existing DBs.
        await db.Database.MigrateAsync();
        await SeedData.InitializeAsync(db, hasher, CancellationToken.None);
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger("Database");
        logger.LogWarning(ex, "Database setup failed. Skipping migrations and seeding.");
    }
}

app.MapGet("/health", () => Results.Ok(new { status = "ok", service = "MyMane.API" }))
    .WithName("HealthCheck");

app.Run();

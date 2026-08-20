using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.IdentityModel.Tokens;
using MyMane.API.Data;
using MyMane.API.Hubs;
using MyMane.API.Models;
using MyMane.API.Security;
using MyMane.API.Services;
using MyMane.API.Services.Public;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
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
    options.ConfigureWarnings(w =>
        w.Ignore(RelationalEventId.PendingModelChangesWarning));
});

// ─── Authentication ──────────────────────────────────────────────
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Jwt:Key is missing from configuration.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization();

// ─── CRM internal services ───────────────────────────────────────
builder.Services.AddScoped<ActivityLogService>();
builder.Services.AddScoped<IActivityLogger>(sp => sp.GetRequiredService<ActivityLogService>());
builder.Services.AddScoped<PasswordHasherService>();
builder.Services.AddScoped<JwtTokenService>();

// ─── Public / website-facing services ────────────────────────────
builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
builder.Services.AddScoped<NotificationService>();
builder.Services.AddScoped<WhatsAppSignatureValidator>();
builder.Services.AddScoped<GcsService>();
builder.Services.AddScoped<TokenService>();

builder.Services.AddHostedService<FollowUpReminderService>();
builder.Services.AddHostedService<SiteVisitReminderService>();

builder.Services.AddHttpClient<WhatsAppService>();
builder.Services.AddHttpClient<WhatsAppApiService>();

builder.Services.Configure<GoogleCloudSettings>(builder.Configuration.GetSection("GoogleCloud"));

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

app.UseStaticFiles();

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
app.MapHub<NotificationHub>("/hubs/notifications");

// Run DB migrations + seeder at startup
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var db = services.GetRequiredService<AppDbContext>();
    var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger("Database");
    try
    {
        await db.Database.MigrateAsync();
        await SeedData.InitializeAsync(db, CancellationToken.None);
    }
    catch (Exception ex)
    {
        logger.LogCritical(ex, "Database setup failed. Exiting so the container can restart and retry.");
        throw;
    }
}

app.MapGet("/health", () => Results.Ok(new { status = "ok", service = "MyMane.API" }))
    .WithName("HealthCheck");

app.Run();

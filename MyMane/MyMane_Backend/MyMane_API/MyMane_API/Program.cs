using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MyMane_AP.Services;
using MyMane_API;
using MyMane_API.Contracts;
using MyMane_API.Hubs;
using MyMane_API.Middleware;
using MyMane_API.Models.Data;
using MyMane_API.Models.Request;
using MyMane_API.Services;
using Npgsql;
using System;
using System.Text;
using System.Text.Json.Serialization;
using System.Security.Claims;
using Microsoft.AspNetCore.HttpOverrides;
using BCrypt.Net;
using System.Linq;

var builder = WebApplication.CreateBuilder(args);

builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();

builder.WebHost.ConfigureKestrel(options =>
{
    // Disable the Kestrel request body size limit.
    options.Limits.MaxRequestBodySize = null;
});

var frontendUrl = builder.Configuration.GetSection("ExternalAuth:FrontendBaseUrl").Value;
var allowedOrigin = !string.IsNullOrEmpty(frontendUrl) ? frontendUrl : "http://localhost:5173";

builder.Services.AddCors(options =>
{
    options.AddPolicy("cors", policy =>
    {
        policy
            .WithOrigins(allowedOrigin)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownNetworks.Clear();
    options.KnownProxies.Clear();
    options.KnownNetworks.Add(new Microsoft.AspNetCore.HttpOverrides.IPNetwork(System.Net.IPAddress.Parse("172.16.0.0"), 12));
    options.KnownNetworks.Add(new Microsoft.AspNetCore.HttpOverrides.IPNetwork(System.Net.IPAddress.Parse("10.0.0.0"), 8));
    options.KnownNetworks.Add(new Microsoft.AspNetCore.HttpOverrides.IPNetwork(System.Net.IPAddress.Parse("192.168.0.0"), 16));
});


// Add services to the container.
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddDbContext<MyManeDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
builder.Services.Configure<GoogleCloudSettings>(builder.Configuration.GetSection("GoogleCloud"));
builder.Services.Configure<ExternalAuthSettings>(builder.Configuration.GetSection("ExternalAuth"));
builder.Services.AddSingleton<GcsService>();
builder.Services.AddScoped<EmailService>();
builder.Services.Configure<EmailSettings>(builder.Configuration.GetSection("EmailSettings"));
builder.Services.Configure<WhatsAppOTPSettings>(builder.Configuration.GetSection("WhatsApp"));
builder.Services.AddHttpClient<WhatsaAppOTPService>();
builder.Services.AddHttpClient<ExternalAuthService>();
builder.Services.AddScoped<IGMapsRepository, GMapsRepository>();
builder.Services.AddHttpClient<WhatsAppApiService>();
builder.Services.AddHttpClient<WhatsAppService>();
builder.Services.AddScoped<WhatsAppSignatureValidator>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<TokenService>();
builder.Services.AddScoped<IActivityLogger, ActivityLogger>();

var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey))
{
    throw new InvalidOperationException("JWT configuration is missing. Set Jwt:Key in appsettings or use an environment variable.");
}

if (Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException("JWT configuration is too weak. Jwt:Key must be at least 32 bytes (256 bits).");
}

builder.Services.AddSignalR();
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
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
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
        RoleClaimType = ClaimTypes.Role
    };

    // MAGICAL PART: Read token from Cookie instead of Header
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            context.Token = context.Request.Cookies["accessToken"];
            return Task.CompletedTask;
        },
        OnTokenValidated = context =>
        {
            var identity = context.Principal?.Identity as ClaimsIdentity;
            if (identity != null)
            {
                var roleClaim = identity.FindFirst("role");
                var hasRole = identity.HasClaim(c => c.Type == ClaimTypes.Role);
                if (roleClaim != null && !hasRole)
                {
                    identity.AddClaim(new Claim(ClaimTypes.Role, roleClaim.Value));
                }
            }
            return Task.CompletedTask;
        }
    };
});

var app = builder.Build();

app.UseForwardedHeaders();

app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        context.Response.ContentType = "application/json";
        var errorFeature = context.Features.Get<IExceptionHandlerFeature>();
        var exception = errorFeature?.Error;

        if (exception is BadHttpRequestException badRequest &&
            badRequest.Message.Contains("Request body too large", StringComparison.OrdinalIgnoreCase))
        {
            context.Response.StatusCode = StatusCodes.Status413PayloadTooLarge;
            await context.Response.WriteAsJsonAsync(new { message = "Property size is too large" });
            return;
        }

        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await context.Response.WriteAsJsonAsync(new { message = "An unexpected server error occurred." });
    });
});

app.UseRouting();

app.UseCors("cors");
app.UseStaticFiles();

app.UseMiddleware<WhatsAppWebhookSecurityMiddleware>();

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<WhatsAppHub>("/hubs/whatsapp");

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

using (var scope = app.Services.CreateScope())
{
    try
    {
        var db = scope.ServiceProvider.GetRequiredService<MyManeDbContext>();

        if (app.Environment.IsDevelopment())
        {
            var adminPhone = Environment.GetEnvironmentVariable("DEV_ADMIN_PHONE");
            var adminPassword = Environment.GetEnvironmentVariable("DEV_ADMIN_PASSWORD");

            if (!string.IsNullOrWhiteSpace(adminPhone) &&
                !string.IsNullOrWhiteSpace(adminPassword) &&
                !db.Users.Any(u => u.Phone == adminPhone))
            {
                var admin = new MyMane_API.Models.Users
                {
                    Firstname = "Admin",
                    Lastname = "User",
                    Email = "admin@example.com",
                    Phone = adminPhone,
                    Password_Hash = BCrypt.Net.BCrypt.HashPassword(adminPassword),
                    Role = MyMane_API.Models.UserRole.admin,
                    Birth_Date = DateOnly.FromDateTime(DateTime.UtcNow),
                    Status = MyMane_API.Models.UserStatus.Active,
                    Is_Verified = true,
                    Created_At = DateTime.UtcNow
                };

                db.Users.Add(admin);
                db.SaveChanges();
                Console.WriteLine("Seeded admin user from environment variables.");
            }
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Failed to seed admin user: {ex.Message}");
    }
}

app.Run();

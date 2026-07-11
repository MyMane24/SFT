using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Security;
using MyMane.API.Services;

namespace MyMane.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AuthController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly PasswordHasherService passwordHasher;
    private readonly JwtTokenService tokenService;
    private readonly ActivityLogService activityLog;
    private readonly ILogger<AuthController> logger;

    public AuthController(AppDbContext dbContext, PasswordHasherService passwordHasher, JwtTokenService tokenService, ActivityLogService activityLog, ILogger<AuthController> logger)
    {
        this.dbContext = dbContext;
        this.passwordHasher = passwordHasher;
        this.tokenService = tokenService;
        this.activityLog = activityLog;
        this.logger = logger;
    }

    [HttpPost("activate-employee")]
    public async Task<IActionResult> ActivateEmployee(
    ActivateEmployeeRequest request,
    CancellationToken ct)
    {
        logger.LogInformation("Activate-employee called for email={Email} from {IP}", request.Email, HttpContext.Connection.RemoteIpAddress);
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var user = await dbContext.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, ct);

        if (user is null)
        {
            logger.LogWarning("Activate-employee: user not found for email={Email}", normalizedEmail);
            return NotFound("Employee not found.");
        }

        if (user.Role?.Name == "FieldAssociate")
        {
            if (!user.IsActive)
            {
                logger.LogWarning("Activate-employee: inactive account for email={Email}", normalizedEmail);
                return Unauthorized("This account is inactive. Please contact your administrator.");
            }

            if (!string.IsNullOrEmpty(user.PasswordHash))
            {
                logger.LogWarning("Activate-employee: already activated for email={Email}", normalizedEmail);
                return Conflict("This account is already activated. Please login.");
            }

            if (string.IsNullOrWhiteSpace(request.MobileNumber))
            {
                logger.LogWarning("Activate-employee: missing mobile for email={Email}", normalizedEmail);
                return BadRequest("Mobile number is required for activation.");
            }

            if (request.MobileNumber.Trim().Length < 10)
            {
                logger.LogWarning("Activate-employee: invalid mobile format for email={Email}", normalizedEmail);
                return BadRequest("Please enter a valid 10-digit mobile number.");
            }
        }

        if (await dbContext.Users.AnyAsync(
                u => u.MobileNumber == request.MobileNumber && u.Id != user.Id,
                ct))
        {
            logger.LogWarning("Activate-employee: mobile already exists for email={Email}", normalizedEmail);
            return Conflict("Mobile number already exists.");
        }

        user.MobileNumber = request.MobileNumber.Trim();

        user.PasswordHash = passwordHasher.HashPassword(request.Password);
        user.IsActive = true;
        user.IsRegistered = true;
        await dbContext.SaveChangesAsync(ct);

        logger.LogInformation("Activate-employee: success for email={Email}", normalizedEmail);
        return Ok(new
        {
            message = "Employee account activated successfully."
        });
    }
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(
    MyMane.API.Contracts.LoginRequest request,
    CancellationToken ct)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await dbContext.Users
    .Include(u => u.Role)
    .FirstOrDefaultAsync(u => u.Email == normalizedEmail, ct);

        if (user is null)
    return Unauthorized("Invalid email or password.");

    if (!user.IsActive)
    return Unauthorized("Your account is inactive. Please contact the administrator.");

    if (string.IsNullOrEmpty(user.PasswordHash))
    return Unauthorized("Account not activated. Please activate your account first.");

    if (!passwordHasher.VerifyPassword(request.Password, user.PasswordHash))
    return Unauthorized("Invalid email or password.");

        var token = tokenService.CreateToken(user);
        await activityLog.LogAsync(user.Id, "User logged in", "User", user.Id.ToString(), ct);
        return Ok(new AuthResponse(token, user.Id, user.FullName, user.Role?.Name ?? string.Empty));
    }

    [HttpPost("reset-password")]
    [Authorize(Roles = "OpsHead")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request, CancellationToken ct)
    {
        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.Email == request.Email, ct);
        if (user is null) return NotFound("User not found.");

        user.PasswordHash = passwordHasher.HashPassword(request.NewPassword);
        await dbContext.SaveChangesAsync(ct);
        return NoContent();
    }
}
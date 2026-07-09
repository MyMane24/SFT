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

    public AuthController(AppDbContext dbContext, PasswordHasherService passwordHasher, JwtTokenService tokenService, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.passwordHasher = passwordHasher;
        this.tokenService = tokenService;
        this.activityLog = activityLog;
    }

    [HttpPost("activate-employee")]
public async Task<IActionResult> ActivateEmployee(
    ActivateEmployeeRequest request,
    CancellationToken ct)
{
    var user = await dbContext.Users
        .FirstOrDefaultAsync(u => u.Email == request.Email, ct);

    if (user is null)
        return NotFound("Employee not found.");

    if (user.IsRegistered)
        return Conflict("Employee account is already activated.");

    if (await dbContext.Users.AnyAsync(
            u => u.MobileNumber == request.MobileNumber && u.Id != user.Id,
            ct))
    {
        return Conflict("Mobile number already exists.");
    }
    user.MobileNumber = request.MobileNumber;
    user.PasswordHash = passwordHasher.HashPassword(request.Password);

    user.IsRegistered = true;
    user.IsVerified = true;
    user.IsActive = true;
    await dbContext.SaveChangesAsync(ct);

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
        var user = await dbContext.Users
    .Include(u => u.Role)
    .FirstOrDefaultAsync(u => u.Email == request.Email, ct);

        if (user is null)
    return Unauthorized("Invalid email or password.");

    if (!user.IsActive)
    return Unauthorized("Your account is inactive. Please contact the administrator.");

    if (!user.IsRegistered)
    return Unauthorized("Please activate your account before logging in.");

    if (!user.IsVerified)
    return Unauthorized("Your account is not verified.");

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
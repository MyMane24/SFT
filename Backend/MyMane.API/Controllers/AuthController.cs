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

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request, CancellationToken ct)
    {
        if (await dbContext.Users.AnyAsync(u => u.MobileNumber == request.MobileNumber, ct))
            return Conflict("Mobile number already exists.");

        var role = await dbContext.Roles.FirstOrDefaultAsync(r => r.Name == request.RoleName, ct)
                   ?? new Role { Name = request.RoleName };

        if (role.Id == 0)
        {
            dbContext.Roles.Add(role);
            await dbContext.SaveChangesAsync(ct);
        }

        var user = new AppUser
        {
            FullName = request.FullName,
            MobileNumber = request.MobileNumber,
            Email = request.Email,
            PasswordHash = passwordHasher.HashPassword(request.Password),
            RoleId = role.Id,
            IsActive = true
        };

        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(ct);

        user.Role = role;
        var token = tokenService.CreateToken(user);

        return Ok(new AuthResponse(token, user.Id, user.FullName, role.Name));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct)
    {
        var user = await dbContext.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.MobileNumber == request.MobileNumber, ct);

        if (user is null || !user.IsActive || !passwordHasher.VerifyPassword(request.Password, user.PasswordHash))
            return Unauthorized("Invalid credentials.");

        var token = tokenService.CreateToken(user);
        await activityLog.LogAsync(user.Id, "User logged in", "User", user.Id.ToString(), ct);
        return Ok(new AuthResponse(token, user.Id, user.FullName, user.Role?.Name ?? string.Empty));
    }

    [HttpPost("reset-password")]
    [Authorize(Roles = "OpsHead")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request, CancellationToken ct)
    {
        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.MobileNumber == request.MobileNumber, ct);
        if (user is null) return NotFound("User not found.");

        user.PasswordHash = passwordHasher.HashPassword(request.NewPassword);
        await dbContext.SaveChangesAsync(ct);
        return NoContent();
    }
}
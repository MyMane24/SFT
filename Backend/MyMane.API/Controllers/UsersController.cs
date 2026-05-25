using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Security;
using System.IdentityModel.Tokens.Jwt;
using MyMane.API.Services;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize(Roles = "OpsHead")]
[Route("api/[controller]")]
public sealed class UsersController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly PasswordHasherService passwordHasher;
    private readonly ActivityLogService activityLog;

    public UsersController(AppDbContext dbContext, PasswordHasherService passwordHasher, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.passwordHasher = passwordHasher;
        this.activityLog = activityLog;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserResponse>>> GetAll(CancellationToken ct)
    {
        var users = await dbContext.Users
            .Include(u => u.Role)
            .AsNoTracking()
            .Select(u => new UserResponse(u.Id, u.FullName, u.MobileNumber, u.Email, u.Role!.Name, u.IsActive, u.CreatedAt))
            .ToListAsync(ct);
        return Ok(users);
    }

    [HttpGet("roles")]
    public async Task<ActionResult<IEnumerable<string>>> GetRoles(CancellationToken ct)
    {
        var roles = await dbContext.Roles.AsNoTracking().Select(r => r.Name).ToListAsync(ct);
        return Ok(roles);
    }

    [HttpPost]
    public async Task<ActionResult<UserResponse>> Create(RegisterRequest request, CancellationToken ct)
    {
        if (await dbContext.Users.AnyAsync(u => u.MobileNumber == request.MobileNumber, ct))
            return Conflict("Mobile number already exists.");

        var role = await dbContext.Roles.FirstOrDefaultAsync(r => r.Name == request.RoleName, ct);
        if (role is null) return BadRequest($"Role '{request.RoleName}' not found.");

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

        await activityLog.LogAsync(GetCurrentUserId(), $"Created user '{user.FullName}'", "User", user.Id.ToString(), ct);

        return Ok(new UserResponse(user.Id, user.FullName, user.MobileNumber, user.Email, role.Name, true, user.CreatedAt));
    }

    [HttpPatch("{id:int}/assign-role")]
    public async Task<IActionResult> AssignRole(int id, AssignRoleRequest request, CancellationToken ct)
    {
        var user = await dbContext.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.Id == id, ct);
        if (user is null) return NotFound();

        var role = await dbContext.Roles.FirstOrDefaultAsync(r => r.Name == request.RoleName, ct);
        if (role is null) return BadRequest($"Role '{request.RoleName}' not found.");

        user.RoleId = role.Id;
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(GetCurrentUserId(), $"Assigned role '{role.Name}' to user '{user.FullName}'", "User", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/toggle-status")]
    public async Task<IActionResult> ToggleStatus(int id, CancellationToken ct)
    {
        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.Id == id, ct);
        if (user is null) return NotFound();

        user.IsActive = !user.IsActive;
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(GetCurrentUserId(), $"Toggled user '{user.FullName}' active status to {user.IsActive}", "User", id.ToString(), ct);
        return NoContent();
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;
}
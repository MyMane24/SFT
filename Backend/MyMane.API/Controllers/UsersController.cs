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
[Authorize(Roles = "OpsHead,Founder,CRS,SalesAssociate")]
[Route("api/[controller]")]
public sealed class UsersController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public UsersController(AppDbContext dbContext, PasswordHasherService passwordHasher, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    [HttpGet]
    public async Task<ActionResult<object>> GetUsers(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        [FromQuery] string? search = null,
        [FromQuery] string? role = null,
        [FromQuery] string? status = null,
        CancellationToken ct = default)
    {
        var query = dbContext.Users
            .Include(u => u.Role)
            .AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLowerInvariant();
            query = query.Where(u => u.FullName.ToLower().Contains(s) || (u.Email != null && u.Email.ToLower().Contains(s)));
        }

        if (!string.IsNullOrWhiteSpace(role))
        {
            query = query.Where(u => u.Role != null && u.Role.Name == role);
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            if (status == "Active") query = query.Where(u => u.IsActive && u.IsRegistered);
            else if (status == "Provisioned") query = query.Where(u => u.IsActive && !u.IsRegistered);
            else if (status == "Inactive") query = query.Where(u => !u.IsActive);
        }

        var totalCount = await query.CountAsync(ct);
        var users = await query
            .OrderByDescending(u => u.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new UserResponse(u.Id, u.FullName, u.MobileNumber, u.Email, u.Role!.Name, u.IsActive, u.IsRegistered, u.CreatedAt))
            .ToListAsync(ct);

        return Ok(new
        {
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            Users = users
        });
    }

    [HttpGet("roles")]
    public async Task<ActionResult<IEnumerable<string>>> GetRoles(CancellationToken ct)
    {
        var roles = await dbContext.Roles.AsNoTracking().Select(r => r.Name).ToListAsync(ct);
        return Ok(roles);
    }

    private const string ApprovedEmailDomain = "mymane.com";

    [HttpPost]
    public async Task<ActionResult<UserResponse>> Create(CreateEmployeeRequest request, CancellationToken ct)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        if (await dbContext.Users.AnyAsync(u => u.Email == normalizedEmail, ct))
            return Conflict("Company email already exists.");
    
        var role = await dbContext.Roles.FirstOrDefaultAsync(r => r.Name == request.RoleName, ct);
        if (role is null) return BadRequest($"Role '{request.RoleName}' not found.");

        var user = new AppUser
        {
            FullName = request.FullName.Trim(),
            MobileNumber = null,
            Email = normalizedEmail,
            PasswordHash = string.Empty,
            RoleId = role.Id,
            IsActive = true,
            IsVerified = false,
            IsRegistered = false
        };

        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(GetCurrentUserId(), $"Created user '{user.FullName}'", "User", user.Id.ToString(), ct);

        return Ok(new UserResponse(user.Id, user.FullName, user.MobileNumber, user.Email, role.Name, true, false, user.CreatedAt));
    }

    [HttpPost("provision-field-associate")]
    [Authorize(Roles = "OpsHead")]
    public async Task<ActionResult<UserResponse>> ProvisionFieldAssociate(
        ProvisionFieldAssociateRequest request,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.FullName))
            return BadRequest("Full name is required.");

        if (string.IsNullOrWhiteSpace(request.Email))
            return BadRequest("Email is required.");

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var domain = normalizedEmail.Contains('@') ? normalizedEmail.Split('@')[1] : string.Empty;
        if (domain != ApprovedEmailDomain)
            return BadRequest($"Email must be a @{ApprovedEmailDomain} company address.");

        if (await dbContext.Users.AnyAsync(u => u.Email == normalizedEmail, ct))
            return Conflict("A user with this email already exists.");

        if (!string.IsNullOrWhiteSpace(request.MobileNumber)
            && await dbContext.Users.AnyAsync(u => u.MobileNumber == request.MobileNumber, ct))
            return Conflict("A user with this mobile number already exists.");

        var role = await dbContext.Roles.FirstOrDefaultAsync(r => r.Name == "FieldAssociate", ct);
        if (role is null)
            return BadRequest("FieldAssociate role not found in the system.");

        var user = new AppUser
        {
            FullName = request.FullName.Trim(),
            MobileNumber = string.IsNullOrWhiteSpace(request.MobileNumber) ? null : request.MobileNumber.Trim(),
            Email = normalizedEmail,
            PasswordHash = string.Empty,
            RoleId = role.Id,
            IsActive = true,
            IsVerified = false,
            IsRegistered = false
        };

        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(GetCurrentUserId(), $"Provisioned Field Associate '{user.FullName}'", "User", user.Id.ToString(), ct);

        return Ok(new UserResponse(user.Id, user.FullName, user.MobileNumber, user.Email, "FieldAssociate", true, false, user.CreatedAt));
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
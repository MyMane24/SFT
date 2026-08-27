using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services;
using System.Security.Claims;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public sealed class UsersController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public UsersController(AppDbContext dbContext, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    [HttpGet]
    public async Task<ActionResult> GetUsers(
        [FromQuery] int? page = null,
        [FromQuery] int? pageSize = null,
        [FromQuery] string? search = null,
        [FromQuery] string? role = null,
        [FromQuery] string? status = null,
        [FromQuery] string? sortBy = null,
        [FromQuery] string? sortDir = null,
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

        var ordered = (sortBy?.ToLowerInvariant(), sortDir?.ToLowerInvariant()) switch
        {
            ("fullname", "asc") => query.OrderBy(u => u.FullName),
            ("fullname", _) => query.OrderByDescending(u => u.FullName),
            ("email", "asc") => query.OrderBy(u => u.Email),
            ("email", _) => query.OrderByDescending(u => u.Email),
            ("rolename", "asc") => query.OrderBy(u => u.Role!.Name),
            ("rolename", _) => query.OrderByDescending(u => u.Role!.Name),
            ("status", "asc") => query.OrderBy(u => u.IsActive).ThenBy(u => u.IsRegistered),
            ("status", _) => query.OrderByDescending(u => u.IsActive).ThenByDescending(u => u.IsRegistered),
            ("createdat", "asc") => query.OrderBy(u => u.CreatedAt),
            _ => query.OrderByDescending(u => u.CreatedAt),
        };

        // If no pagination params, return all
        if (!page.HasValue && !pageSize.HasValue)
        {
            var allUsers = await ordered
                .Select(u => new UserResponse(u.Id, u.FullName, u.MobileNumber, u.Email, u.Role!.Name, u.IsActive, u.IsRegistered, u.CreatedAt))
                .ToListAsync(ct);
            return Ok(allUsers);
        }

        var effectivePage = Math.Max(1, page ?? 1);
        var effectivePageSize = Math.Clamp(pageSize ?? 50, 1, 100);

        var totalCount = await ordered.CountAsync(ct);
        var users = await ordered
            .Skip((effectivePage - 1) * effectivePageSize)
            .Take(effectivePageSize)
            .Select(u => new UserResponse(u.Id, u.FullName, u.MobileNumber, u.Email, u.Role!.Name, u.IsActive, u.IsRegistered, u.CreatedAt))
            .ToListAsync(ct);

        return Ok(new
        {
            totalCount,
            page = effectivePage,
            pageSize = effectivePageSize,
            users
        });
    }

    [HttpGet("roles")]
    public async Task<ActionResult<IEnumerable<string>>> GetRoles(CancellationToken ct)
    {
        var roles = await dbContext.Roles.AsNoTracking().Select(r => r.Name).ToListAsync(ct);
        return Ok(roles);
    }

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

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.Id == id, ct);
        if (user is null) return NotFound();

        var currentUserId = GetCurrentUserId();
        if (user.Id == currentUserId)
            return BadRequest("Cannot delete your own account.");

        // Backup user to DeletedUsers before removing
        var roleName = await dbContext.Roles.Where(r => r.Id == user.RoleId).Select(r => r.Name).FirstOrDefaultAsync(ct);
        dbContext.DeletedUsers.Add(new DeletedUser
        {
            OriginalUserId = user.Id,
            FullName = user.FullName,
            MobileNumber = user.MobileNumber,
            Email = user.Email,
            PasswordHash = user.PasswordHash,
            RoleName = roleName,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt,
            DeletedAt = DateTime.UtcNow,
            DeletedByUserId = currentUserId,
        });

        var refreshTokens = await dbContext.UserRefreshTokens.Where(t => t.UserId == id).ToListAsync(ct);
        dbContext.UserRefreshTokens.RemoveRange(refreshTokens);

        var fallbackUserId = await dbContext.Users.Where(u => u.Id != id).Select(u => u.Id).MinAsync(ct);

        await dbContext.Leads.Where(l => l.AssignedToUserId == id)
            .ExecuteUpdateAsync(s => s.SetProperty(l => l.AssignedToUserId, (int?)null), ct);

        await dbContext.Escalations.Where(e => e.RaisedById == id)
            .ExecuteUpdateAsync(s => s.SetProperty(e => e.RaisedById, fallbackUserId), ct);

        await dbContext.PropertyEvaluations.Where(e => e.EvaluatedById == id)
            .ExecuteUpdateAsync(s => s.SetProperty(e => e.EvaluatedById, fallbackUserId), ct);

        await dbContext.Blogs.Where(b => b.AuthorId == id)
            .ExecuteUpdateAsync(s => s.SetProperty(b => b.AuthorId, (int?)null), ct);

        await dbContext.Properties.Where(p => p.OwnerId == id)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.OwnerId, (int?)null), ct);

        await dbContext.PropertyRequirements.Where(p => p.UserId == id)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.UserId, (int?)null), ct);

        dbContext.Users.Remove(user);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(currentUserId, $"Deleted user '{user.FullName}'", "User", id.ToString(), ct);
        return NoContent();
    }

    private int GetCurrentUserId() =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? User.FindFirstValue("sub")
                  ?? "1");
}
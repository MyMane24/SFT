using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[Route("api/admin/users")]
[Authorize]
[ApiController]
public class AdminUsersController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminUsersController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetUsers([FromQuery] string? role, [FromQuery] bool? isActive)
    {
        var query = _db.Users.Include(u => u.Role).AsNoTracking();

        if (!string.IsNullOrWhiteSpace(role))
            query = query.Where(u => u.Role != null && u.Role.Name == role);

        if (isActive.HasValue)
            query = query.Where(u => u.IsActive == isActive.Value);

        var users = await query.ToListAsync();

        var result = users.Select(u => new
        {
            u.Id,
            FullName = u.FullName,
            Phone = u.MobileNumber,
            Email = u.Email,
            Role = u.Role?.Name,
            IsActive = u.IsActive,
            IsVerified = u.IsVerified,
            CreatedAt = u.CreatedAt
        });

        return Ok(result);
    }

    [HttpPut("{id}/activate")]
    public async Task<IActionResult> ActivateUser(int id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();

        user.IsActive = true;
        await _db.SaveChangesAsync();

        return Ok(new { message = "User activated" });
    }

    [HttpPut("{id}/deactivate")]
    public async Task<IActionResult> DeactivateUser(int id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();

        user.IsActive = false;
        await _db.SaveChangesAsync();

        return Ok(new { message = "User deactivated" });
    }

    [HttpPut("{id}/role")]
    public async Task<IActionResult> ChangeUserRole(int id, [FromBody] string newRoleName)
    {
        var user = await _db.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.Id == id);
        if (user == null) return NotFound();

        var role = await _db.Roles.FirstOrDefaultAsync(r => r.Name == newRoleName);
        if (role == null)
            return BadRequest($"Role '{newRoleName}' not found");

        user.RoleId = role.Id;
        await _db.SaveChangesAsync();

        return Ok(new { message = "User role updated" });
    }
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;
using MyMane_API.Models.Admin;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/admin/users")]
    [Authorize(Roles = "admin")]
    public class AdminUsersController : ControllerBase
    {
        private readonly IRepository<Users> _userRepo;

        public AdminUsersController(IRepository<Users> userRepo)
        {
            _userRepo = userRepo;
        }

        // ========================
        // LIST USERS
        // ========================
        [HttpGet]
        public async Task<IActionResult> GetUsers(
            [FromQuery] UserRole? role,
            [FromQuery] UserStatus? status
        )
        {
            var users = await _userRepo.GetAllAsync();

            if (role.HasValue)
                users = users.Where(u => u.Role == role.Value);

            if (status.HasValue)
                users = users.Where(u => u.Status == status.Value);

            var result = users.Select(u => new AdminUser
            {
                Id = u.Id,
                FullName = $"{u.Firstname} {u.Lastname}",
                Phone = u.Phone,
                Role = u.Role,
                Status = u.Status,
                IsVerified = u.Is_Verified,
                CreatedAt = u.Created_At
            });

            return Ok(result);
        }

        // ========================
        // ACTIVATE USER
        // ========================
        [HttpPut("{id}/activate")]
        public async Task<IActionResult> ActivateUser(int id)
        {
            var user = await _userRepo.GetByIdAsync(id);
            if (user == null) return NotFound();

            user.Status = UserStatus.Active;
            await _userRepo.UpdateAsync(user);

            return Ok(new { message = "User activated" });
        }

        // ========================
        // DEACTIVATE USER
        // ========================
        [HttpPut("{id}/deactivate")]
        public async Task<IActionResult> DeactivateUser(int id)
        {
            var user = await _userRepo.GetByIdAsync(id);
            if (user == null) return NotFound();

            user.Status = UserStatus.Inactive;
            await _userRepo.UpdateAsync(user);

            return Ok(new { message = "User deactivated" });
        }

        // ========================
        // CHANGE ROLE
        // ========================
        [HttpPut("{id}/role")]
        public async Task<IActionResult> ChangeUserRole(
            int id,
            [FromBody] UserRole newRole
        )
        {
            var user = await _userRepo.GetByIdAsync(id);
            if (user == null) return NotFound();

            user.Role = newRole;
            await _userRepo.UpdateAsync(user);

            return Ok(new { message = "User role updated" });
        }
    }

}



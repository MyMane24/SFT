using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;
using System.Linq;
using System.Security.Claims;
using System.Text.RegularExpressions;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/admin/security")]
    public class AdminSecurityController : ControllerBase
    {
        private readonly IRepository<Users> _userRepo;
        private readonly IConfiguration _config;

        public AdminSecurityController(IRepository<Users> userRepo, IConfiguration config)
        {
            _userRepo = userRepo;
            _config = config;
        }

        public class AdminPromotionRequest
        {
            public int? UserId { get; set; }
            public string? Phone { get; set; }
        }

        [HttpPost("promote")]
        public async Task<IActionResult> PromoteAdmin([FromBody] AdminPromotionRequest request)
        {
            if (!IsAuthorizedToPromote())
            {
                return Forbid();
            }

            if (request == null || (request.UserId == null && string.IsNullOrWhiteSpace(request.Phone)))
            {
                return BadRequest(new { message = "Provide userId or phone." });
            }

            Users? user = null;
            if (request.UserId.HasValue)
            {
                user = await _userRepo.GetByIdAsync(request.UserId.Value);
            }
            else
            {
                var targetPhone = NormalizePhone(request.Phone!);
                var allUsers = await _userRepo.GetAllAsync();
                user = allUsers.FirstOrDefault(u => NormalizePhone(u.Phone) == targetPhone);
            }

            if (user == null)
            {
                return NotFound(new { message = "User not found." });
            }

            if (user.Role == UserRole.admin)
            {
                return Ok(new { message = "User is already an admin.", userId = user.Id });
            }

            user.Role = UserRole.admin;
            await _userRepo.UpdateAsync(user);

            return Ok(new { message = "User promoted to admin.", userId = user.Id });
        }

        private bool IsAuthorizedToPromote()
        {
            if (User?.Identity?.IsAuthenticated == true)
            {
                var roleClaim = User.Claims.FirstOrDefault(c =>
                    c.Type == "role" || c.Type == ClaimTypes.Role);

                if (roleClaim != null &&
                    roleClaim.Value.Equals("admin", StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
            }

            var expectedToken = _config["Admin:BootstrapToken"];
            if (string.IsNullOrWhiteSpace(expectedToken))
            {
                return false;
            }

            var providedToken = Request.Headers["X-Admin-Bootstrap-Token"].FirstOrDefault()
                ?? Request.Query["bootstrapToken"].FirstOrDefault();

            return string.Equals(providedToken, expectedToken, StringComparison.Ordinal);
        }

        private static string NormalizePhone(string? phone)
        {
            if (string.IsNullOrWhiteSpace(phone)) return "";
            return Regex.Replace(phone, @"\D", "");
        }
    }
}

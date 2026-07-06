using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;
using MyMane_API.Services;

namespace MyMane_API.Controllers
{
    [EnableCors("cors")]
    [ApiController]
    [Route("api/[controller]")]
    public class UsersController : Controller
    {
        private readonly IRepository<Users> _repo;
        private readonly IActivityLogger _activityLogger;

        public UsersController(IRepository<Users> repo, IActivityLogger activityLogger)
        {
            _repo = repo;
            _activityLogger = activityLogger;
        }

        [HttpGet] public async Task<IActionResult> Get() => Ok(await _repo.GetAllAsync());
        [HttpGet("{id}")] public async Task<IActionResult> Get(int id) => await _repo.GetByIdAsync(id) is Users u ? Ok(u) : NotFound();
        [HttpGet("exists")]
        public async Task<IActionResult> CheckPhoneExists([FromQuery] string phone)
        {
            if (string.IsNullOrEmpty(phone))
                return BadRequest(new { error = "Phone parameter is required" });

            var allUsers = await _repo.GetAllAsync();
            var normalizedPhone = System.Text.RegularExpressions.Regex.Replace(phone, @"\D", "");
            var exists = allUsers.Any(u => 
                System.Text.RegularExpressions.Regex.Replace(u.Phone ?? "", @"\D", "") == normalizedPhone
            );

            return Ok(new { exists });
        }
        [HttpPost]
        public async Task<IActionResult> Post(Users obj)
        {
            var created = await _repo.AddAsync(obj);
            try
            {
                var userLabel = $"{created.Firstname} {created.Lastname}".Trim();
                if (string.IsNullOrWhiteSpace(userLabel))
                    userLabel = created.Phone ?? $"User #{created.Id}";
                var roleLabel = created.Role == UserRole.owner ? "Owner" : "User";
                await _activityLogger.LogAsync("User", $"New {roleLabel} registered: {userLabel}", created.Id);
            }
            catch { }

            return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
        }
        [HttpPut("{id}")] public async Task<IActionResult> Put(int id, Users obj) => await _repo.UpdateAsync(id, obj) is Users u ? Ok(u) : NotFound();
        [HttpDelete("{id}")] public async Task<IActionResult> Delete(int id) => await _repo.DeleteAsync(id) is Users u ? Ok(u) : NotFound();
    }
}

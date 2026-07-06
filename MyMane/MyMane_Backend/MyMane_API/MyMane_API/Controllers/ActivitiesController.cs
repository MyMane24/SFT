using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Services;

namespace MyMane_API.Controllers
{
    [EnableCors("cors")]
    [ApiController]
    [Route("api/activities")]
    public class ActivitiesController : ControllerBase
    {
        private readonly MyManeDbContext _db;
        private readonly IActivityLogger _activityLogger;

        public ActivitiesController(MyManeDbContext db, IActivityLogger activityLogger)
        {
            _db = db;
            _activityLogger = activityLogger;
        }

        public class ActivityLogRequest
        {
            public string? Action { get; set; }
            public int? UserId { get; set; }
            public int? PropertyId { get; set; }
        }

        [HttpPost("log")]
        public async Task<IActionResult> Log([FromBody] ActivityLogRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Action))
                return BadRequest(new { message = "Action is required" });

            var action = request.Action.Trim().ToLowerInvariant();

            switch (action)
            {
                case "contact_owner":
                {
                    var user = request.UserId.HasValue
                        ? await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == request.UserId.Value)
                        : null;
                    var who = user != null
                        ? $"{user.Firstname} {user.Lastname}".Trim()
                        : "Guest";
                    var propertyLabel = request.PropertyId.HasValue
                        ? $"property #{request.PropertyId.Value}"
                        : "a property";
                    var message = $"{who} clicked Contact Owner for {propertyLabel}";

                    await _activityLogger.LogAsync("Contact", message, request.UserId, request.PropertyId);
                    return Ok(new { message = "Logged" });
                }
                default:
                    return BadRequest(new { message = "Unsupported action" });
            }
        }
    }
}


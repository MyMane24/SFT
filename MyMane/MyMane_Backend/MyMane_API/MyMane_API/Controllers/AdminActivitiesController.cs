using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MyMane_API.Controllers
{
    [EnableCors("cors")]
    [ApiController]
    [Route("api/admin/activities")]
    [Authorize(Roles = "admin")]
    public class AdminActivitiesController : ControllerBase
    {
        private readonly MyManeDbContext _db;

        public AdminActivitiesController(MyManeDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetRecent([FromQuery] int limit = 10)
        {
            if (limit < 1) limit = 1;
            if (limit > 50) limit = 50;

            var logs = await _db.Activity_Logs
                .AsNoTracking()
                .Where(a => a.Type != "WhatsApp" || !a.Is_Read)
                .OrderByDescending(a => a.Created_At)
                .Take(limit)
                .Select(a => new
                {
                    id = a.Id,
                    type = a.Type,
                    message = a.Message,
                    createdAt = a.Created_At,
                    userId = a.User_Id,
                    propertyId = a.Property_Id,
                    phone = a.Phone_Number,
                    isRead = a.Is_Read
                })
                .ToListAsync();

            return Ok(logs);
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteOne(int id)
        {
            var log = await _db.Activity_Logs.FindAsync(id);
            if (log == null) return NotFound();

            _db.Activity_Logs.Remove(log);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("clear")]
        public async Task<IActionResult> ClearAll()
        {
            var logs = await _db.Activity_Logs.ToListAsync();
            if (logs.Count == 0) return NoContent();

            _db.Activity_Logs.RemoveRange(logs);
            await _db.SaveChangesAsync();
            return NoContent();
        }
    }
}



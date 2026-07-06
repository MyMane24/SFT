using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [EnableCors("cors")]
    [ApiController]
    public class VisitsController : ControllerBase
    {
        private readonly MyManeDbContext _db;

        public VisitsController(MyManeDbContext db)
        {
            _db = db;
        }

        [HttpPost("api/visits/log")]
        [EnableCors("cors")]
        public async Task<IActionResult> Log([FromBody] VisitLogRequest request)
        {
            var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
            if (string.IsNullOrWhiteSpace(ip) || ip == "::1")
            {
                ip = "127.0.0.1";
            }

            var visit = new Visit
            {
                Page_Url = request?.PageUrl ?? "/",
                Ip_Address = ip,
                User_Id = request?.UserId,
                Visited_At = DateTime.UtcNow
            };

            _db.Visits.Add(visit);
            await _db.SaveChangesAsync();

            return Ok(new { message = "Logged" });
        }

        [HttpGet("api/admin/visits/stats")]
        [Authorize(Roles = "admin")]
        public async Task<IActionResult> GetStats()
        {
            var now = DateTime.UtcNow;
            var todayStart = now.Date;
            var weekStart = now.AddDays(-(int)now.DayOfWeek).Date;
            var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

            var todayCount = await _db.Visits.CountAsync(v => v.Visited_At >= todayStart);
            var weekCount = await _db.Visits.CountAsync(v => v.Visited_At >= weekStart);
            var monthCount = await _db.Visits.CountAsync(v => v.Visited_At >= monthStart);
            var totalCount = await _db.Visits.CountAsync();

            var todayUserIds = await _db.Visits
                .Where(v => v.Visited_At >= todayStart && v.User_Id != null)
                .Select(v => v.User_Id)
                .Distinct()
                .CountAsync();
            var todayGuestIps = await _db.Visits
                .Where(v => v.Visited_At >= todayStart && v.User_Id == null && v.Ip_Address != null)
                .Select(v => v.Ip_Address)
                .Distinct()
                .CountAsync();
            var todayUnique = todayUserIds + todayGuestIps;

            var weekUserIds = await _db.Visits
                .Where(v => v.Visited_At >= weekStart && v.User_Id != null)
                .Select(v => v.User_Id)
                .Distinct()
                .CountAsync();
            var weekGuestIps = await _db.Visits
                .Where(v => v.Visited_At >= weekStart && v.User_Id == null && v.Ip_Address != null)
                .Select(v => v.Ip_Address)
                .Distinct()
                .CountAsync();
            var weekUnique = weekUserIds + weekGuestIps;

            var monthUserIds = await _db.Visits
                .Where(v => v.Visited_At >= monthStart && v.User_Id != null)
                .Select(v => v.User_Id)
                .Distinct()
                .CountAsync();
            var monthGuestIps = await _db.Visits
                .Where(v => v.Visited_At >= monthStart && v.User_Id == null && v.Ip_Address != null)
                .Select(v => v.Ip_Address)
                .Distinct()
                .CountAsync();
            var monthUnique = monthUserIds + monthGuestIps;

            var recentVisits = await _db.Visits
                .OrderByDescending(v => v.Visited_At)
                .Take(20)
                .Select(v => new
                {
                    v.Id,
                    v.Page_Url,
                    v.Ip_Address,
                    v.User_Id,
                    UserName = v.User_Id != null
                        ? _db.Users.Where(u => u.Id == v.User_Id).Select(u => u.Firstname + " " + u.Lastname).FirstOrDefault()
                        : null,
                    v.Visited_At
                })
                .ToListAsync();

            return Ok(new
            {
                today = todayCount,
                thisWeek = weekCount,
                thisMonth = monthCount,
                total = totalCount,
                uniqueToday = todayUnique,
                uniqueThisWeek = weekUnique,
                uniqueThisMonth = monthUnique,
                recentVisits
            });
        }
    }

    public class VisitLogRequest
    {
        public string? PageUrl { get; set; }
        public int? UserId { get; set; }
    }
}

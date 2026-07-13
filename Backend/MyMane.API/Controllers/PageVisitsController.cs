using Microsoft.AspNetCore.Mvc;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[ApiController]
public class PageVisitsController : ControllerBase
{
    private readonly AppDbContext _db;

    public PageVisitsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost("api/visits/log")]
    public async Task<IActionResult> Log([FromBody] VisitLogRequest request)
    {
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        if (string.IsNullOrWhiteSpace(ip) || ip == "::1")
            ip = "127.0.0.1";

        var visit = new Visit
        {
            PageUrl = request?.PageUrl ?? "/",
            IpAddress = ip,
            UserId = request?.UserId,
            VisitedAt = DateTime.UtcNow
        };

        _db.Visits.Add(visit);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Logged" });
    }

    public sealed class VisitLogRequest
    {
        public string? PageUrl { get; set; }
        public int? UserId { get; set; }
    }
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services;
using System.IdentityModel.Tokens.Jwt;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/escalations")]
public sealed class EscalationsController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public EscalationsController(AppDbContext dbContext, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Escalation>>> GetAll(
        [FromQuery] string? status,
        [FromQuery] string? priority,
        [FromQuery] int? assignedToId,
        CancellationToken ct)
    {
        var query = dbContext.Escalations
            .Include(e => e.RaisedBy)
            .Include(e => e.AssignedTo)
            .AsNoTracking();

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<EscalationStatus>(status, true, out var es))
            query = query.Where(e => e.Status == es);

        if (!string.IsNullOrWhiteSpace(priority) && Enum.TryParse<EscalationPriority>(priority, true, out var ep))
            query = query.Where(e => e.Priority == ep);

        if (assignedToId.HasValue)
            query = query.Where(e => e.AssignedToId == assignedToId.Value);

        var escalations = await query.OrderByDescending(e => e.CreatedAt).ToListAsync(ct);
        return Ok(escalations);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Escalation>> GetById(int id, CancellationToken ct)
    {
        var escalation = await dbContext.Escalations
            .Include(e => e.RaisedBy)
            .Include(e => e.AssignedTo)
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == id, ct);

        return escalation is null ? NotFound() : Ok(escalation);
    }

    [HttpPost]
    public async Task<ActionResult<Escalation>> Create(EscalationRequest request, CancellationToken ct)
    {
        var escalation = new Escalation
        {
            Title = request.Title,
            Description = request.Description,
            EntityType = request.EntityType,
            EntityId = request.EntityId,
            RaisedById = GetCurrentUserId(),
            Priority = request.Priority,
            Status = EscalationStatus.Open
        };

        dbContext.Escalations.Add(escalation);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(GetCurrentUserId(), $"Created escalation '{request.Title}'", "Escalation", escalation.Id.ToString(), ct);

        return CreatedAtAction(nameof(GetById), new { id = escalation.Id }, escalation);
    }

    [HttpPatch("{id:int}/assign")]
    [Authorize(Roles = "OpsHead,Founder")]
    public async Task<IActionResult> Assign(int id, EscalationAssignRequest request, CancellationToken ct)
    {
        var escalation = await dbContext.Escalations.FirstOrDefaultAsync(e => e.Id == id, ct);
        if (escalation is null) return NotFound();

        escalation.AssignedToId = request.AssignedToId;
        escalation.Status = EscalationStatus.InProgress;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Assigned escalation {id} to user {request.AssignedToId}", "Escalation", id.ToString(), ct);

        return NoContent();
    }

    [HttpPatch("{id:int}/resolve")]
    [Authorize(Roles = "OpsHead,Founder")]
    public async Task<IActionResult> Resolve(int id, EscalationResolveRequest request, CancellationToken ct)
    {
        var escalation = await dbContext.Escalations.FirstOrDefaultAsync(e => e.Id == id, ct);
        if (escalation is null) return NotFound();

        escalation.Status = EscalationStatus.Resolved;
        escalation.Resolution = request.Resolution;
        escalation.ResolvedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Resolved escalation {id}", "Escalation", id.ToString(), ct);

        return NoContent();
    }

    [HttpPatch("{id:int}/close")]
    public async Task<IActionResult> Close(int id, CancellationToken ct)
    {
        var escalation = await dbContext.Escalations.FirstOrDefaultAsync(e => e.Id == id, ct);
        if (escalation is null) return NotFound();

        escalation.Status = EscalationStatus.Closed;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Closed escalation {id}", "Escalation", id.ToString(), ct);

        return NoContent();
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;
}

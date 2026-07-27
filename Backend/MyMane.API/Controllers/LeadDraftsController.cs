using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;
using System.Security.Claims;
using System.Text.Json;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/lead-drafts")]
public class LeadDraftsController : ControllerBase
{
    private readonly AppDbContext _db;
    private static readonly JsonSerializerOptions _jsonOpts = new() { PropertyNameCaseInsensitive = true };

    public LeadDraftsController(AppDbContext db)
    {
        _db = db;
    }

    private int GetCurrentUserId() =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? User.FindFirstValue("sub")
                  ?? "1");

    [HttpPost("save")]
    public async Task<IActionResult> SaveDraft([FromBody] LeadDraftRequestDto request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.MobileNumber))
            return BadRequest("Name and Mobile Number are required.");

        LeadDraft draft;
        var isNew = false;

        if (request.DraftId.HasValue && request.DraftId > 0)
        {
            draft = await _db.LeadDrafts.FindAsync(request.DraftId.Value);
            if (draft == null) return NotFound("Draft not found.");
            if (draft.OwnerId != GetCurrentUserId())
                return StatusCode(403, "Not your draft.");
        }
        else
        {
            draft = new LeadDraft
            {
                OwnerId = GetCurrentUserId(),
                CreatedAt = DateTime.UtcNow,
            };
            _db.LeadDrafts.Add(draft);
            isNew = true;
        }

        draft.Name = request.Name.Trim();
        draft.MobileNumber = request.MobileNumber.Trim();
        draft.CurrentStep = request.CurrentStep;
        draft.DraftData = JsonSerializer.Serialize(request.Data, _jsonOpts);
        draft.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);

        return Ok(new { draftId = draft.Id, isNew });
    }

    [HttpGet]
    public async Task<IActionResult> ListDrafts(
        [FromQuery] string? search,
        [FromQuery] int? page,
        [FromQuery] int? pageSize,
        CancellationToken ct)
    {
        var ownerId = GetCurrentUserId();
        var query = _db.LeadDrafts
            .AsNoTracking()
            .Where(d => d.OwnerId == ownerId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(d =>
                d.Name.ToLower().Contains(term) ||
                d.MobileNumber.Contains(term));
        }

        var p = page ?? 1;
        var ps = pageSize ?? 20;
        var total = await query.CountAsync(ct);

        var drafts = await query
            .OrderByDescending(d => d.UpdatedAt)
            .Skip((p - 1) * ps)
            .Take(ps)
            .Select(d => new LeadDraftListItemDto
            {
                Id = d.Id,
                Name = d.Name,
                MobileNumber = d.MobileNumber,
                CurrentStep = d.CurrentStep,
                UpdatedAt = d.UpdatedAt,
            })
            .ToListAsync(ct);

        return Ok(new { drafts, total, page = p, pageSize = ps });
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetDraft(int id, CancellationToken ct)
    {
        var draft = await _db.LeadDrafts
            .AsNoTracking()
            .FirstOrDefaultAsync(d => d.Id == id && d.OwnerId == GetCurrentUserId(), ct);

        if (draft == null) return NotFound();

        object? data = null;
        if (!string.IsNullOrEmpty(draft.DraftData))
            data = JsonSerializer.Deserialize<object>(draft.DraftData, _jsonOpts);

        return Ok(new
        {
            draftId = draft.Id,
            name = draft.Name,
            mobileNumber = draft.MobileNumber,
            currentStep = draft.CurrentStep,
            data,
        });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteDraft(int id, CancellationToken ct)
    {
        var draft = await _db.LeadDrafts
            .FirstOrDefaultAsync(d => d.Id == id && d.OwnerId == GetCurrentUserId(), ct);

        if (draft == null) return NotFound();

        _db.LeadDrafts.Remove(draft);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}

public class LeadDraftRequestDto
{
    public int? DraftId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public int CurrentStep { get; set; }
    public Dictionary<string, object?>? Data { get; set; }
}

public class LeadDraftListItemDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public int CurrentStep { get; set; }
    public DateTime UpdatedAt { get; set; }
}

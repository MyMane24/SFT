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
[Route("api/document-submissions")]
public sealed class DocumentSubmissionsController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public DocumentSubmissionsController(AppDbContext dbContext, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<DocumentSubmission>>> GetAll(
        [FromQuery] int? propertyId,
        [FromQuery] string? status,
        CancellationToken ct)
    {
        var query = dbContext.DocumentSubmissions
            .Include(d => d.Property)
            .Include(d => d.CollectedBy)
            .Include(d => d.VerifiedBy)
            .AsNoTracking();

        if (propertyId.HasValue)
            query = query.Where(d => d.PropertyId == propertyId.Value);

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<DocumentStatus>(status, true, out var ds))
            query = query.Where(d => d.Status == ds);

        var submissions = await query.OrderByDescending(d => d.CreatedAt).ToListAsync(ct);
        return Ok(submissions);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DocumentSubmission>> GetById(int id, CancellationToken ct)
    {
        var submission = await dbContext.DocumentSubmissions
            .Include(d => d.Property)
            .Include(d => d.CollectedBy)
            .Include(d => d.VerifiedBy)
            .AsNoTracking()
            .FirstOrDefaultAsync(d => d.Id == id, ct);

        return submission is null ? NotFound() : Ok(submission);
    }

    [HttpPost]
    public async Task<ActionResult<DocumentSubmission>> Create(DocumentSubmissionRequest request, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == request.PropertyId, ct);
        if (property is null)
            return BadRequest(new { message = "Property not found" });

        var existing = await dbContext.DocumentSubmissions.AnyAsync(d => d.PropertyId == request.PropertyId, ct);
        if (existing)
            return Conflict(new { message = "Document submission already exists for this property" });

        var submission = new DocumentSubmission
        {
            PropertyId = request.PropertyId,
            SaleDeedCollected = request.SaleDeedCollected,
            KhataCertificateCollected = request.KhataCertificateCollected,
            TaxReceiptsCollected = request.TaxReceiptsCollected,
            OtherDocumentsCollected = request.OtherDocumentsCollected,
            OtherDocumentNotes = request.OtherDocumentNotes,
            Status = DocumentStatus.Pending
        };

        dbContext.DocumentSubmissions.Add(submission);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(GetCurrentUserId(), $"Created document submission for property #{request.PropertyId}", "DocumentSubmission", submission.Id.ToString(), ct);

        return CreatedAtAction(nameof(GetById), new { id = submission.Id }, submission);
    }

    [HttpPatch("{id:int}/collect")]
    [Authorize(Roles = "DocExecutive")]
    public async Task<IActionResult> MarkCollected(int id, CancellationToken ct)
    {
        var submission = await dbContext.DocumentSubmissions.FirstOrDefaultAsync(d => d.Id == id, ct);
        if (submission is null) return NotFound();

        submission.Status = DocumentStatus.Collected;
        submission.CollectedById = GetCurrentUserId();
        submission.CollectedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Marked document submission {id} as collected", "DocumentSubmission", id.ToString(), ct);

        return NoContent();
    }

    [HttpPatch("{id:int}/verify")]
    [Authorize(Roles = "OpsHead")]
    public async Task<IActionResult> Verify(int id, DocumentVerificationRequest request, CancellationToken ct)
    {
        var submission = await dbContext.DocumentSubmissions
            .Include(d => d.Property)
            .FirstOrDefaultAsync(d => d.Id == id, ct);

        if (submission is null) return NotFound();
        if (submission.Status != DocumentStatus.Collected){
    return BadRequest(new
    {
        message = "Documents must be collected before they can be verified."
    });
}
        submission.Status = request.Approved ? DocumentStatus.Verified : DocumentStatus.Rejected;
        submission.VerifiedById = GetCurrentUserId();
        submission.VerifiedAt = DateTime.UtcNow;
        submission.VerificationNotes = request.VerificationNotes;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Verified document submission {id} as {(request.Approved ? "approved" : "rejected")}", "DocumentSubmission", id.ToString(), ct);

        return NoContent();
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;
}

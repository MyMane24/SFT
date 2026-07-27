using System.Security.Cryptography;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[ApiController]
[Route("api/internal/leads")]
public sealed class InternalLeadsController : ControllerBase
{
    private readonly IConfiguration configuration;
    private readonly AppDbContext dbContext;

    public InternalLeadsController(IConfiguration configuration, AppDbContext dbContext)
    {
        this.configuration = configuration;
        this.dbContext = dbContext;
    }

    // Step 2 test endpoint - just checks the API key, does nothing else yet.
    [HttpGet("ping")]
    public IActionResult Ping()
    {
        if (!IsValidApiKey())
            return Unauthorized(new { message = "Invalid or missing internal API key." });

        return Ok(new { status = "ok", service = "InternalLeads" });
    }

    // Real endpoint: receives a website enquiry.
    // If the mobile number is new, creates a Lead.
    // If the mobile number already has a Lead, appends this enquiry as a note on the existing Lead instead of rejecting it.
    [HttpPost]
    public async Task<IActionResult> Create(InternalLeadRequest request, CancellationToken ct)
    {
        if (!IsValidApiKey())
            return Unauthorized(new { message = "Invalid or missing internal API key." });

        if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.MobileNumber))
            return BadRequest(new { message = "Name and MobileNumber are required." });

        var existingLead = await dbContext.Leads.FirstOrDefaultAsync(l => l.MobileNumber == request.MobileNumber, ct);

        if (existingLead is not null)
        {
            var noteEntry = FormatEnquiryNote(request);
            var combinedNotes = string.IsNullOrWhiteSpace(existingLead.Notes)
                ? noteEntry
                : $"{noteEntry}\n---\n{existingLead.Notes}";

            // Keep Notes within the model's 2000-character limit, trimming oldest history if needed.
            if (combinedNotes.Length > 2000)
                combinedNotes = combinedNotes.Substring(0, 2000);

            existingLead.Notes = combinedNotes;
            existingLead.UpdatedAt = DateTime.UtcNow;

            await dbContext.SaveChangesAsync(ct);

            return Ok(new { leadId = existingLead.Id, leadNumber = existingLead.LeadNumber, merged = true });
        }

        var lead = new Lead
        {
            LeadNumber = $"L-{DateTime.UtcNow:yyyyMMddHHmmssfff}",
            Name = request.Name,
            MobileNumber = request.MobileNumber,
            Email = request.Email,
            City = request.City,
            Budget = request.Budget,
            RequirementType = request.RequirementType,
            LeadType = request.LeadType,
            Quality = null,
            SourceChannel = "Website",
            CampaignId = request.CampaignId,
            AdSource = request.AdSource,
            UtmData = request.UtmData,
            Notes = request.Notes,
            Status = LeadStatus.NewLead
        };

        dbContext.Leads.Add(lead);
        await dbContext.SaveChangesAsync(ct);

        return Ok(new { leadId = lead.Id, leadNumber = lead.LeadNumber, merged = false });
    }

    private static string FormatEnquiryNote(InternalLeadRequest request)
    {
        var timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm") + " UTC";
        var parts = new List<string>
        {
            $"[{timestamp}] New enquiry - {request.RequirementType} / {request.LeadType}"
        };

        if (!string.IsNullOrWhiteSpace(request.City))
            parts.Add($"City: {request.City}");
        if (request.Budget.HasValue)
            parts.Add($"Budget: {request.Budget.Value:N0}");
        if (!string.IsNullOrWhiteSpace(request.Notes))
            parts.Add($"Notes: {request.Notes}");

        return string.Join(" | ", parts);
    }

    private bool IsValidApiKey()
    {
        var expectedKey = configuration["InternalApi:ApiKey"];
        if (string.IsNullOrEmpty(expectedKey))
            return false;

        if (!Request.Headers.TryGetValue("X-Internal-Api-Key", out var providedKey))
            return false;

        return CryptographicOperations.FixedTimeEquals(
            System.Text.Encoding.UTF8.GetBytes(providedKey!),
            System.Text.Encoding.UTF8.GetBytes(expectedKey));
    }
}

public sealed record InternalLeadRequest(
    string Name,
    string MobileNumber,
    string? Email,
    string? City,
    decimal? Budget,
    RequirementType RequirementType,
    LeadType LeadType,
    string? CampaignId,
    string? AdSource,
    string? UtmData,
    string? Notes);

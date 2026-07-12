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

    // Real endpoint: receives a website enquiry and creates a CRM Lead.
    [HttpPost]
    public async Task<IActionResult> Create(InternalLeadRequest request, CancellationToken ct)
    {
        if (!IsValidApiKey())
            return Unauthorized(new { message = "Invalid or missing internal API key." });

        if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.MobileNumber))
            return BadRequest(new { message = "Name and MobileNumber are required." });

        var mobileExists = await dbContext.Leads.AnyAsync(l => l.MobileNumber == request.MobileNumber, ct);
        if (mobileExists)
            return Conflict(new { message = "A lead with this mobile number already exists.", existingMobile = request.MobileNumber });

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

        return Ok(new { leadId = lead.Id, leadNumber = lead.LeadNumber });
    }

    private bool IsValidApiKey()
    {
        var expectedKey = configuration["InternalApi:ApiKey"];
        if (string.IsNullOrEmpty(expectedKey))
            return false;

        if (!Request.Headers.TryGetValue("X-Internal-Api-Key", out var providedKey))
            return false;

        return providedKey == expectedKey;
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

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services;
using System.Globalization;
using System.Security.Claims;
using System.Text;
using CsvHelper;
using CsvHelper.Configuration;
using ClosedXML.Excel;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public sealed class LeadsController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public LeadsController(AppDbContext dbContext, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Lead>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] string? sourceChannel,
        [FromQuery] int? assignedToUserId,
        [FromQuery] DateTime? followUpFrom,
        [FromQuery] DateTime? followUpTo,
        [FromQuery] bool? hasFollowUp,
        [FromQuery] string? leadType,
        [FromQuery] string? quality,
        [FromQuery] string? city,
        [FromQuery] string? requirementType,
        [FromQuery] string? apartmentType,
        CancellationToken ct)
    {
        var query = dbContext.Leads
            .Include(l => l.AssignedToUser)
            .AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(l =>
                l.Name.ToLower().Contains(term) ||
                l.MobileNumber.Contains(term) ||
                (l.LeadNumber != null && l.LeadNumber.ToLower().Contains(term)) ||
                (l.City != null && l.City.ToLower().Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<LeadStatus>(status, true, out var parsedStatus))
            query = query.Where(l => l.Status == parsedStatus);

        if (!string.IsNullOrWhiteSpace(sourceChannel))
            query = query.Where(l => l.SourceChannel != null && l.SourceChannel == sourceChannel);

        if (assignedToUserId.HasValue)
            query = query.Where(l => l.AssignedToUserId == assignedToUserId.Value);

        if (followUpFrom.HasValue)
            query = query.Where(l => l.FollowUpDate >= followUpFrom.Value);

        if (followUpTo.HasValue)
            query = query.Where(l => l.FollowUpDate <= followUpTo.Value);

        if (hasFollowUp == true)
            query = query.Where(l => l.FollowUpDate != null);

        if (!string.IsNullOrWhiteSpace(leadType) && Enum.TryParse<LeadType>(leadType, true, out var lt))
            query = query.Where(l => l.LeadType == lt);

        if (!string.IsNullOrWhiteSpace(quality) && Enum.TryParse<LeadQuality>(quality, true, out var lq))
            query = query.Where(l => l.Quality == lq);

        if (!string.IsNullOrWhiteSpace(city))
        {
            var cityTerm = city.Trim().ToLower();
            query = query.Where(l => l.City != null && l.City.ToLower().Contains(cityTerm));
        }

        if (!string.IsNullOrWhiteSpace(requirementType) && Enum.TryParse<RequirementType>(requirementType, true, out var rt))
            query = query.Where(l => l.RequirementType == rt);

        if (!string.IsNullOrWhiteSpace(apartmentType))
        {
            var apt = apartmentType.Trim().ToLower();
            query = query.Where(l => l.ApartmentType != null && l.ApartmentType.ToLower() == apt);
        }

        var leads = await query.OrderByDescending(l => l.CreatedAt).ToListAsync(ct);
        return Ok(leads);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Lead>> GetById(int id, CancellationToken ct)
    {
        var lead = await dbContext.Leads
            .Include(l => l.AssignedToUser)
            .Include(l => l.SiteVisits)
            .AsNoTracking()
            .FirstOrDefaultAsync(l => l.Id == id, ct);
        return lead is null ? NotFound() : Ok(lead);
    }

    [HttpPost]
    public async Task<ActionResult<Lead>> Create(LeadRequest request, CancellationToken ct)
    {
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
            Quality = request.Quality,
            SourceChannel = request.SourceChannel,
            CampaignId = request.CampaignId,
            AdSource = request.AdSource,
            UtmData = request.UtmData,
            Notes = request.Notes,
            WizardData = request.WizardData,
            Status = LeadStatus.NewLead
        };

        dbContext.Leads.Add(lead);
        await dbContext.SaveChangesAsync(ct);

        var userId = GetCurrentUserId();
        await activityLog.LogForLeadAsync(GetCurrentUserId(), lead.Id, $"Created lead '{lead.Name}'", ct);

        return CreatedAtAction(nameof(GetById), new { id = lead.Id }, lead);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, LeadRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        lead.Name = request.Name;
        lead.MobileNumber = request.MobileNumber;
        lead.Email = request.Email;
        lead.City = request.City;
        lead.Budget = request.Budget;
        lead.RequirementType = request.RequirementType;
        lead.LeadType = request.LeadType;
        lead.Quality = request.Quality;
        lead.SourceChannel = request.SourceChannel;
        lead.CampaignId = request.CampaignId;
        lead.AdSource = request.AdSource;
        lead.UtmData = request.UtmData;
        lead.Notes = request.Notes;
        lead.WizardData = request.WizardData;
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Updated lead '{lead.Name}'", ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, LeadStatusRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        lead.Status = request.Status;
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Updated lead '{lead.Name}' status to {request.Status}", ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/assign")]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<IActionResult> Assign(int id, LeadAssignRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        lead.AssignedToUserId = request.AssignedToUserId;
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Assigned lead '{lead.Name}' to user {request.AssignedToUserId}", ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/skip")]
    public async Task<IActionResult> Skip(int id, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        lead.Status = LeadStatus.Lost;
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Skipped from qualification queue", ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/notes")]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<IActionResult> UpdateNotes(int id, LeadNotesRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var timestamp = DateTime.UtcNow.ToString("dd MMM yyyy, HH:mm");
        var newNote = $"[{timestamp}] {request.Notes}";
        lead.Notes = string.IsNullOrWhiteSpace(lead.Notes)
            ? newNote
            : $"{newNote}\n---\n{lead.Notes}";
        if (lead.Notes.Length > 2000) lead.Notes = lead.Notes.Substring(0, 2000);
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Added note to lead '{lead.Name}': {request.Notes?.Substring(0, Math.Min(request.Notes?.Length ?? 0, 100))}", ct);
        return NoContent();
    }

    [HttpGet("{id:int}/follow-ups")]
    public async Task<IActionResult> GetFollowUps(int id, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var followUps = await dbContext.FollowUps
            .Where(f => f.LeadId == id)
            .OrderByDescending(f => f.CreatedAt)
            .Select(f => new
            {
                f.Id,
                f.ScheduledFor,
                f.CompletedAt,
                f.Outcome,
                f.Notes,
                f.CreatedAt,
                ScheduledBy = f.ScheduledByUser != null ? f.ScheduledByUser.FullName : null,
            })
            .ToListAsync(ct);

        return Ok(followUps);
    }

    [HttpGet("{id:int}/activities")]
    public async Task<IActionResult> GetActivities(int id, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var activities = await dbContext.ActivityLogs
            .Where(a => a.LeadId == id)
            .OrderByDescending(a => a.Timestamp)
            .Take(100)
            .Select(a => new
            {
                a.Id,
                a.Action,
                a.EntityType,
                a.EntityId,
                a.Timestamp,
                UserName = a.User != null ? a.User.FullName : null
            })
            .ToListAsync(ct);

        return Ok(activities);
    }

    [HttpPatch("{id:int}/follow-up")]
    public async Task<IActionResult> SetFollowUp(int id, LeadFollowUpRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var userId = GetCurrentUserId();

        // If clearing follow-up, mark any pending follow-ups as Rescheduled
        if (request.FollowUpDate == null)
        {
            var pendingFus = await dbContext.FollowUps
                .Where(f => f.LeadId == id && f.Outcome == FollowUpOutcome.Pending)
                .ToListAsync(ct);
            foreach (var fu in pendingFus)
            {
                fu.Outcome = FollowUpOutcome.Rescheduled;
                fu.CompletedAt = DateTime.UtcNow;
            }
        }

        lead.FollowUpDate = request.FollowUpDate;
        lead.UpdatedAt = DateTime.UtcNow;

        // Create a new FollowUp record if scheduling
        if (request.FollowUpDate.HasValue)
        {
            dbContext.FollowUps.Add(new FollowUp
            {
                LeadId = id,
                ScheduledByUserId = userId,
                ScheduledFor = request.FollowUpDate.Value,
                Outcome = FollowUpOutcome.Pending,
            });
        }

        await dbContext.SaveChangesAsync(ct);
        var dateStr = request.FollowUpDate?.ToString("yyyy-MM-dd") ?? "none";
        await activityLog.LogForLeadAsync(userId, id, $"Scheduled follow-up for lead '{lead.Name}' to {dateStr}", ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/follow-up/{followUpId:int}/complete")]
    public async Task<IActionResult> CompleteFollowUp(int id, int followUpId, CompleteFollowUpRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var followUp = await dbContext.FollowUps.FirstOrDefaultAsync(f => f.Id == followUpId && f.LeadId == id, ct);
        if (followUp is null) return NotFound();

        followUp.Outcome = request.Outcome;
        followUp.CompletedAt = DateTime.UtcNow;
        followUp.Notes = request.Notes;

        // If rescheduled, create a new pending follow-up
        if (request.Outcome == FollowUpOutcome.Rescheduled && request.NextScheduledFor.HasValue)
        {
            lead.FollowUpDate = request.NextScheduledFor.Value;
            dbContext.FollowUps.Add(new FollowUp
            {
                LeadId = id,
                ScheduledByUserId = GetCurrentUserId(),
                ScheduledFor = request.NextScheduledFor.Value,
                Outcome = FollowUpOutcome.Pending,
            });
        }
        else if (request.Outcome != FollowUpOutcome.Rescheduled)
        {
            // For Called/NoAnswer, clear the FollowUpDate on lead (next follow-up needs to be scheduled)
            lead.FollowUpDate = null;
        }

        lead.UpdatedAt = DateTime.UtcNow;
        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Completed follow-up for lead '{lead.Name}': {request.Outcome}{(string.IsNullOrEmpty(request.Notes) ? "" : $" — {request.Notes}")}", ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        // Remove related records first
        var siteVisits = await dbContext.SiteVisits.Where(sv => sv.LeadId == id).ToListAsync(ct);
        dbContext.SiteVisits.RemoveRange(siteVisits);

        var followUps = await dbContext.FollowUps.Where(f => f.LeadId == id).ToListAsync(ct);
        dbContext.FollowUps.RemoveRange(followUps);

        dbContext.Leads.Remove(lead);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Deleted lead '{lead.Name}'", ct);
        return NoContent();
    }

    // ─────────────────────────────────────────────────────
    //  BULK LEAD IMPORT
    // ─────────────────────────────────────────────────────

    [HttpGet("import/template")]
    [AllowAnonymous]
    public IActionResult DownloadTemplate()
    {
        var csv = "Name,Mobile Number,Email,City,Quality,Source Channel,Notes\n";
        csv += "Rahul Sharma,9876543210,rahul@gmail.com,Mumbai,Hot,website,Interested in 2BHK\n";
        var bytes = Encoding.UTF8.GetBytes(csv);
        return File(bytes, "text/csv", "lead_import_template.csv");
    }

    private sealed class CsvRow
    {
        public string Name { get; set; } = string.Empty;
        [CsvHelper.Configuration.Attributes.Name("Mobile Number")]
        public string MobileNumber { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string City { get; set; } = string.Empty;
        public string Quality { get; set; } = string.Empty;
        [CsvHelper.Configuration.Attributes.Name("Source Channel")]
        public string SourceChannel { get; set; } = string.Empty;
        public string Notes { get; set; } = string.Empty;
    }

    [HttpPost("import")]
    [DisableRequestSizeLimit]
    public async Task<ActionResult<LeadImportPreviewResponse>> PreviewImport(
        [FromForm] IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
            return BadRequest("No file uploaded.");

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext != ".csv" && ext != ".xlsx")
            return BadRequest("Only CSV and XLSX files are supported.");

        List<CsvRow> rows;
        try
        {
            rows = ext == ".csv"
                ? await ParseCsvAsync(file, ct)
                : ParseExcel(file);
        }
        catch (Exception ex)
        {
            return BadRequest($"Failed to parse file: {ex.Message}");
        }

        if (rows.Count == 0)
            return BadRequest("File contains no data rows.");

        var mobiles = rows
            .Select(r => r.MobileNumber.Replace(" ", "").Replace("-", "").Replace("+91", ""))
            .ToList();

        var existingLeads = await dbContext.Leads
            .Where(l => mobiles.Contains(l.MobileNumber))
            .Select(l => new { l.Id, l.MobileNumber, l.Name })
            .ToListAsync(ct);

        var existingMap = existingLeads
            .GroupBy(l => l.MobileNumber)
            .ToDictionary(g => g.Key, g => g.First());

        var result = new LeadImportPreviewResponse { TotalRows = rows.Count };

        for (int i = 0; i < rows.Count; i++)
        {
            var row = rows[i];
            var cleanMobile = mobiles[i];
            var previewRow = new LeadImportPreviewRow
            {
                RowIndex = i + 1,
                Data = new LeadImportRow
                {
                    Name = row.Name,
                    MobileNumber = cleanMobile,
                    Email = NullIfEmpty(row.Email),
                    City = NullIfEmpty(row.City),
                    Quality = NullIfEmpty(row.Quality),
                    SourceChannel = NullIfEmpty(row.SourceChannel),
                    Notes = NullIfEmpty(row.Notes)
                }
            };

            if (string.IsNullOrWhiteSpace(row.Name) || string.IsNullOrWhiteSpace(cleanMobile))
            {
                previewRow.Status = "error";
                previewRow.ErrorMessage = "Name and Mobile Number are required.";
                result.ErrorRows++;
            }
            else if (existingMap.TryGetValue(cleanMobile, out var existing))
            {
                previewRow.Status = "duplicate";
                previewRow.ExistingLeadId = existing.Id;
                previewRow.ExistingLeadName = existing.Name;
                result.DuplicateRows++;
            }
            else
            {
                previewRow.Status = "valid";
                result.ValidRows++;
            }

            result.Rows.Add(previewRow);
        }

        return Ok(result);
    }

    [HttpPost("import/confirm")]
    public async Task<ActionResult<LeadImportConfirmResponse>> ConfirmImport(
        [FromBody] LeadImportFullRequest request, CancellationToken ct)
    {
        var result = new LeadImportConfirmResponse();
        var userId = GetCurrentUserId();

        var today = DateTime.UtcNow.ToString("yyyyMMdd");
        var sequenceBase = await dbContext.Leads
            .Where(l => l.LeadNumber != null && l.LeadNumber!.StartsWith($"L-{today}"))
            .CountAsync(ct);

        var sequence = sequenceBase;

        foreach (var decision in request.Decisions)
        {
            if (decision.Action == "skip")
            {
                result.Skipped++;
                continue;
            }

            if (decision.Action == "update" && decision.ExistingLeadId.HasValue)
            {
                var existing = await dbContext.Leads.FindAsync(decision.ExistingLeadId.Value, ct);
                if (existing is not null)
                {
                    existing.Name = decision.Data.Name;
                    existing.MobileNumber = decision.Data.MobileNumber;
                    existing.Email = NullIfEmpty(decision.Data.Email);
                    existing.City = NullIfEmpty(decision.Data.City);
                    existing.Quality = ParseNullableEnum<LeadQuality>(decision.Data.Quality);
                    existing.SourceChannel = NullIfEmpty(decision.Data.SourceChannel) ?? existing.SourceChannel;
                    existing.Notes = NullIfEmpty(decision.Data.Notes);
                    existing.UpdatedAt = DateTime.UtcNow;
                    result.Created++;
                }
                else
                {
                    result.Errors++;
                    result.ErrorMessages.Add($"Row {decision.RowIndex}: Existing lead not found.");
                }
                continue;
            }

            // "import" — create new lead as Unqualified
            sequence++;
            var leadNumber = $"L-{today}{sequence:D3}";

            var lead = new Lead
            {
                LeadNumber = leadNumber,
                Name = decision.Data.Name,
                MobileNumber = decision.Data.MobileNumber,
                Email = NullIfEmpty(decision.Data.Email),
                City = NullIfEmpty(decision.Data.City),
                Quality = ParseNullableEnum<LeadQuality>(decision.Data.Quality),
                SourceChannel = NullIfEmpty(decision.Data.SourceChannel) ?? "bulk_import",
                CampaignId = null,
                AdSource = null,
                UtmData = null,
                Notes = NullIfEmpty(decision.Data.Notes),
                WizardData = null,
                AssignedToUserId = null,
                Status = LeadStatus.Unqualified,
                FollowUpDate = null,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            dbContext.Leads.Add(lead);
            result.Created++;
        }

        if (result.Created > 0)
        {
            await dbContext.SaveChangesAsync(ct);
            await activityLog.LogForLeadAsync(userId, 0,
                $"Bulk imported {result.Created} leads ({result.Skipped} skipped, {result.Errors} errors)", ct);
        }

        return Ok(result);
    }

    [HttpPatch("{id:int}/qualify")]
    public async Task<IActionResult> QualifyLead(
        int id, [FromBody] LeadQualifyRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FindAsync(id, ct);
        if (lead is null) return NotFound();
        if (lead.Status != LeadStatus.Unqualified)
            return BadRequest("Lead is not in Unqualified status.");

        lead.Email = NullIfEmpty(request.Email);
        lead.City = NullIfEmpty(request.City);
        lead.Budget = request.Budget;
        if (!string.IsNullOrWhiteSpace(request.ApartmentType))
            lead.ApartmentType = NullIfEmpty(request.ApartmentType);
        lead.RequirementType = request.RequirementType;
        lead.LeadType = request.LeadType;
        lead.Quality = request.Quality;
        lead.SourceChannel = NullIfEmpty(request.SourceChannel) ?? lead.SourceChannel;
        lead.Notes = NullIfEmpty(request.Notes);
        lead.WizardData = NullIfEmpty(request.WizardData);
        lead.Status = LeadStatus.NewLead;
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);

        var userId = GetCurrentUserId();
        await activityLog.LogForLeadAsync(userId, id, $"Qualified lead — changed status from Unqualified to New Lead", ct);

        return Ok(lead);
    }

    // ── Helpers ──

    private static async Task<List<CsvRow>> ParseCsvAsync(IFormFile file, CancellationToken ct)
    {
        using var reader = new StreamReader(file.OpenReadStream());
        using var csv = new CsvReader(reader, new CsvConfiguration(CultureInfo.InvariantCulture)
        {
            HeaderValidated = null,
            MissingFieldFound = null,
            TrimOptions = TrimOptions.Trim,
            DetectDelimiter = true
        });
        return await csv.GetRecordsAsync<CsvRow>(ct).ToListAsync(ct);
    }

    private static List<CsvRow> ParseExcel(IFormFile file)
    {
        using var stream = file.OpenReadStream();
        using var workbook = new XLWorkbook(stream);
        var sheet = workbook.Worksheet(1);
        var rows = new List<CsvRow>();

        var lastRow = sheet.LastRowUsed()?.RowNumber() ?? 1;
        for (int r = 2; r <= lastRow; r++)
        {
            var row = sheet.Row(r);
            if (row.CellsUsed().All(c => string.IsNullOrWhiteSpace(c.GetString())))
                continue;

            rows.Add(new CsvRow
            {
                Name = GetCell(row, 1),
                MobileNumber = GetCell(row, 2),
                Email = GetCell(row, 3),
                City = GetCell(row, 4),
                Quality = GetCell(row, 5),
                SourceChannel = GetCell(row, 6),
                Notes = GetCell(row, 7)
            });
        }
        return rows;
    }

    private static string GetCell(IXLRow row, int col)
        => row.Cell(col).GetString().Trim();

    private static string? NullIfEmpty(string? s)
        => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    private static T ParseEnum<T>(string? value, T fallback) where T : struct
    {
        if (string.IsNullOrWhiteSpace(value)) return fallback;

        // Try numeric first
        if (int.TryParse(value, out var num) && Enum.IsDefined(typeof(T), num))
            return (T)(object)num;

        // Try string match (case-insensitive)
        if (Enum.TryParse<T>(value, ignoreCase: true, out var result))
            return result;

        return fallback;
    }

    private static T? ParseNullableEnum<T>(string? value) where T : struct
    {
        if (string.IsNullOrWhiteSpace(value)) return null;

        if (int.TryParse(value, out var num) && Enum.IsDefined(typeof(T), num))
            return (T)(object)num;

        if (Enum.TryParse<T>(value, ignoreCase: true, out var result))
            return result;

        return null;
    }

    private int GetCurrentUserId() =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? User.FindFirstValue("sub")
                  ?? "1");
}

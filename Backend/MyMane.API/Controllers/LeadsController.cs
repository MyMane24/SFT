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
            IsImported = request.IsImported,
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
        lead.InventorySlNo = request.InventorySlNo;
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

    [HttpPatch("{id:int}/wizard-data")]
    public async Task<IActionResult> UpdateWizardData(int id, UpdateWizardDataRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var changes = new List<string>();
        if (!string.IsNullOrWhiteSpace(lead.WizardData))
        {
            try
            {
                var oldData = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, object>>(lead.WizardData);
                var newData = System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, object>>(request.WizardData ?? "{}");
                if (oldData != null && newData != null)
                {
                    var fieldLabels = new Dictionary<string, string> {
                        { "propertyCategory", "Category" }, { "bhkConfiguration", "Configuration" },
                        { "floorPreference", "Floor" }, { "facingPreference", "Facing" },
                        { "requiredTower", "Tower" }, { "parkingRequired", "Parking" },
                        { "occupationType", "Occupation" }, { "expectedMoveInDate", "Move-in Date" }, { "remarks", "Remarks" }
                    };
                    foreach (var kv in newData)
                    {
                        var oldVal = oldData.TryGetValue(kv.Key, out var ov) ? ov?.ToString() ?? "" : "";
                        var newVal = kv.Value?.ToString() ?? "";
                        if (oldVal != newVal && fieldLabels.TryGetValue(kv.Key, out var label))
                        {
                            var oldDisplay = string.IsNullOrEmpty(oldVal) ? "None" : oldVal;
                            var newDisplay = string.IsNullOrEmpty(newVal) ? "None" : newVal;
                            changes.Add($"{label}: {oldDisplay} → {newDisplay}");
                        }
                    }
                }
            }
            catch { }
        }

        lead.WizardData = string.IsNullOrWhiteSpace(request.WizardData) ? null : request.WizardData;
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);

        var changeMsg = changes.Count > 0 ? $" — {string.Join(", ", changes)}" : "";
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Updated property requirements for lead '{lead.Name}'{changeMsg}", ct);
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

        lead.LastFollowUpCompletedAt = DateTime.UtcNow;

        // If rescheduled or not called with a reschedule date, create a new pending follow-up
        if ((request.Outcome == FollowUpOutcome.Rescheduled || request.Outcome == FollowUpOutcome.NotCalled) && request.NextScheduledFor.HasValue)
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
        else
        {
            // For Called/NoAnswer/NotCalled without reschedule, clear the FollowUpDate on lead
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

        // Backup lead to DeletedLeads before removing
        dbContext.DeletedLeads.Add(new DeletedLead
        {
            OriginalLeadId = lead.Id,
            LeadNumber = lead.LeadNumber,
            Name = lead.Name,
            MobileNumber = lead.MobileNumber,
            Email = lead.Email,
            City = lead.City,
            Budget = lead.Budget,
            ApartmentType = lead.ApartmentType,
            RequirementType = (int)lead.RequirementType,
            LeadType = (int)lead.LeadType,
            Quality = lead.Quality.HasValue ? (int)lead.Quality.Value : null,
            SourceChannel = lead.SourceChannel,
            AssignedToUserId = lead.AssignedToUserId,
            Status = (int)lead.Status,
            FollowUpDate = lead.FollowUpDate,
            Notes = lead.Notes,
            WizardData = lead.WizardData,
            CreatedAt = lead.CreatedAt,
            DeletedAt = DateTime.UtcNow,
            DeletedByUserId = GetCurrentUserId(),
        });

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

    [HttpPost("bulk-delete")]
    public async Task<IActionResult> BulkDelete([FromBody] BulkDeleteRequest request, CancellationToken ct)
    {
        if (request.Ids == null || request.Ids.Count == 0) return BadRequest("No lead IDs provided.");

        var leads = await dbContext.Leads.Where(l => request.Ids.Contains(l.Id)).ToListAsync(ct);
        if (leads.Count == 0) return NotFound("No matching leads found.");

        var leadIds = leads.Select(l => l.Id).ToList();

        var currentUserId = GetCurrentUserId();

        // Backup all leads to DeletedLeads before removing
        foreach (var lead in leads)
        {
            dbContext.DeletedLeads.Add(new DeletedLead
            {
                OriginalLeadId = lead.Id,
                LeadNumber = lead.LeadNumber,
                Name = lead.Name,
                MobileNumber = lead.MobileNumber,
                Email = lead.Email,
                City = lead.City,
                Budget = lead.Budget,
                ApartmentType = lead.ApartmentType,
                RequirementType = (int)lead.RequirementType,
                LeadType = (int)lead.LeadType,
                Quality = lead.Quality.HasValue ? (int)lead.Quality.Value : null,
                SourceChannel = lead.SourceChannel,
                AssignedToUserId = lead.AssignedToUserId,
                Status = (int)lead.Status,
                FollowUpDate = lead.FollowUpDate,
                Notes = lead.Notes,
                WizardData = lead.WizardData,
                CreatedAt = lead.CreatedAt,
                DeletedAt = DateTime.UtcNow,
                DeletedByUserId = currentUserId,
            });
        }

        var siteVisits = await dbContext.SiteVisits.Where(sv => sv.LeadId.HasValue && leadIds.Contains(sv.LeadId.Value)).ToListAsync(ct);
        dbContext.SiteVisits.RemoveRange(siteVisits);

        var followUps = await dbContext.FollowUps.Where(f => leadIds.Contains(f.LeadId)).ToListAsync(ct);
        dbContext.FollowUps.RemoveRange(followUps);

        dbContext.Leads.RemoveRange(leads);
        await dbContext.SaveChangesAsync(ct);

        foreach (var lead in leads)
            await activityLog.LogForLeadAsync(currentUserId, lead.Id, $"Bulk deleted lead '{lead.Name}'", ct);

        return Ok(new { deleted = leads.Count });
    }

    // ─────────────────────────────────────────────────────
    //  BULK LEAD IMPORT
    // ─────────────────────────────────────────────────────

    [HttpGet("import/template")]
    [AllowAnonymous]
    public IActionResult DownloadTemplate()
    {
        using var wb = new XLWorkbook();
        var ws = wb.Worksheets.Add("Import Template");

        // ── Headers ──
        string[] headers = [
            "Name", "Mobile Number", "Email", "City", "Quality", "Source Channel", "Notes",
            "Property Category", "BHK Configuration", "Floor Preference", "Facing Preference",
            "Required Tower", "Parking Required", "Occupation Type", "Expected Move-In", "Remarks"
        ];
        for (int c = 0; c < headers.Length; c++)
        {
            var cell = ws.Cell(1, c + 1);
            cell.Value = headers[c];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.LightGray;
        }

        // ── Sample row ──
        string[] sample = [
            "Rahul Sharma", "9876543210", "rahul@gmail.com", "Mumbai", "Hot", "website", "Interested in 2BHK",
            "residential", "3bhk", "2nd", "north", "B", "1slot", "working_professional", "within_1month", "Prefers high floor"
        ];
        for (int c = 0; c < sample.Length; c++)
            ws.Cell(2, c + 1).Value = sample[c];

        // ── Data validations (dropdowns) ──
        // Quality (col E)
        AddDropdown(ws, "E2:E1000", "Cold,Warm,Hot");
        // Source Channel (col F)
        AddDropdown(ws, "F2:F1000", "website,whatsapp,call,instagram,facebook,walkin,bulk_import");
        // Property Category (col H)
        AddDropdown(ws, "H2:H1000", "residential,commercial");
        // BHK Configuration (col I)
        AddDropdown(ws, "I2:I1000", "2bhk,3bhk,4bhk");
        // Floor Preference (col J)
        AddDropdown(ws, "J2:J1000", "ground,1st,2nd,3rd,4th,5th,6th,any");
        // Facing Preference (col K)
        AddDropdown(ws, "K2:K1000", "north,south,east,west,any");
        // Required Tower (col L)
        AddDropdown(ws, "L2:L1000", "A,B,C,D,E,any");
        // Parking Required (col M)
        AddDropdown(ws, "M2:M1000", "none,1slot,2slot,3slot,custom");
        // Occupation Type (col N)
        AddDropdown(ws, "N2:N1000", "working_professional,business,other");
        // Expected Move-In (col O)
        AddDropdown(ws, "O2:O1000", "immediate,within_1month,1_3months,3plus_months");

        // ── Column widths ──
        ws.Columns().AdjustToContents();
        ws.Range(1, 1, 1, headers.Length).Style.Font.Bold = true;

        using var stream = new MemoryStream();
        wb.SaveAs(stream);
        var bytes = stream.ToArray();
        return File(bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "lead_import_template.xlsx");
    }

    private static void AddDropdown(IXLWorksheet ws, string rangeStr, string csvValues)
    {
        var dv = ws.Range(rangeStr).CreateDataValidation();
        dv.IgnoreBlanks = true;
        dv.InCellDropdown = true;
        dv.List($"\"{csvValues}\"");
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
        // Step 2 CRS wizard fields
        [CsvHelper.Configuration.Attributes.Name("Property Category")]
        public string PropertyCategory { get; set; } = string.Empty;
        [CsvHelper.Configuration.Attributes.Name("BHK Configuration")]
        public string BhkConfiguration { get; set; } = string.Empty;
        [CsvHelper.Configuration.Attributes.Name("Floor Preference")]
        public string FloorPreference { get; set; } = string.Empty;
        [CsvHelper.Configuration.Attributes.Name("Facing Preference")]
        public string FacingPreference { get; set; } = string.Empty;
        [CsvHelper.Configuration.Attributes.Name("Required Tower")]
        public string RequiredTower { get; set; } = string.Empty;
        [CsvHelper.Configuration.Attributes.Name("Parking Required")]
        public string ParkingRequired { get; set; } = string.Empty;
        [CsvHelper.Configuration.Attributes.Name("Occupation Type")]
        public string OccupationType { get; set; } = string.Empty;
        [CsvHelper.Configuration.Attributes.Name("Expected Move-In")]
        public string ExpectedMoveInDate { get; set; } = string.Empty;
        public string Remarks { get; set; } = string.Empty;
    }

    [HttpPost("import")]
    [DisableRequestSizeLimit]
    public async Task<ActionResult<LeadImportPreviewResponse>> PreviewImport(
        [FromForm] IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
            return BadRequest("No file uploaded.");

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        var excelExts = new[] { ".xlsx", ".xlsm", ".xlsb" };
        var textExts = new[] { ".csv", ".tsv", ".txt" };

        List<CsvRow> rows;
        try
        {
            if (excelExts.Contains(ext))
                rows = ParseExcel(file);
            else if (textExts.Contains(ext))
                rows = await ParseCsvAsync(file, ct);
            else
                return BadRequest("Supported formats: CSV, TSV, TXT, XLSX, XLSM, XLSB");
        }
        catch (Exception ex)
        {
            return BadRequest($"Failed to parse file: {ex.Message}");
        }

        if (rows.Count == 0)
            return BadRequest("File contains no data rows.");

        // ── Normalize values ──
        foreach (var row in rows)
        {
            row.MobileNumber = NormalizePhone(row.MobileNumber);
            row.BhkConfiguration = NullIfEmpty(NormalizeBhk(row.BhkConfiguration)) ?? string.Empty;
            row.SourceChannel = NullIfEmpty(NormalizeSource(row.SourceChannel)) ?? string.Empty;
        }

        var mobiles = rows
            .Select(r => r.MobileNumber)
            .ToList();

        var existingLeads = await dbContext.Leads
            .Where(l => mobiles.Contains(l.MobileNumber))
            .Select(l => new { l.Id, l.MobileNumber, l.Name })
            .ToListAsync(ct);

        var existingMap = existingLeads
            .GroupBy(l => l.MobileNumber)
            .ToDictionary(g => g.Key, g => g.First());

        // Detect duplicates WITHIN the import file (same phone appears more than once)
        var fileDuplicatePhones = mobiles
            .Where(m => !string.IsNullOrWhiteSpace(m))
            .GroupBy(m => m)
            .Where(g => g.Count() > 1)
            .Select(g => g.Key)
            .ToHashSet();

        var result = new LeadImportPreviewResponse { TotalRows = rows.Count };

        var seenPhonesInFile = new HashSet<string>();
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
                    Notes = NullIfEmpty(row.Notes),
                    PropertyCategory = NullIfEmpty(row.PropertyCategory),
                    BhkConfiguration = NullIfEmpty(row.BhkConfiguration),
                    FloorPreference = NullIfEmpty(row.FloorPreference),
                    FacingPreference = NullIfEmpty(row.FacingPreference),
                    RequiredTower = NullIfEmpty(row.RequiredTower),
                    ParkingRequired = NullIfEmpty(row.ParkingRequired),
                    OccupationType = NullIfEmpty(row.OccupationType),
                    ExpectedMoveInDate = NullIfEmpty(row.ExpectedMoveInDate),
                    Remarks = NullIfEmpty(row.Remarks),
                }
            };

            if (string.IsNullOrWhiteSpace(row.Name) || string.IsNullOrWhiteSpace(cleanMobile))
            {
                previewRow.Status = "error";
                previewRow.ErrorMessage = "Name and Mobile Number are required.";
                result.ErrorRows++;
            }
            else if (fileDuplicatePhones.Contains(cleanMobile) && seenPhonesInFile.Contains(cleanMobile))
            {
                // Second+ occurrence of the same phone in this file
                previewRow.Status = "duplicate";
                previewRow.ExistingLeadId = null;
                previewRow.ExistingLeadName = null;
                result.DuplicateRows++;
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

            if (!string.IsNullOrWhiteSpace(cleanMobile))
                seenPhonesInFile.Add(cleanMobile);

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
                    existing.SourceChannel = existing.Status == LeadStatus.Unqualified
                        ? "bulk_import"
                        : NullIfEmpty(decision.Data.SourceChannel) ?? existing.SourceChannel;
                    existing.Notes = NullIfEmpty(decision.Data.Notes);
                    var updatedWizard = BuildWizardData(decision.Data);
                    if (updatedWizard is not null)
                        existing.WizardData = updatedWizard;
                    existing.IsImported = true;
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

            var wizardData = BuildWizardData(decision.Data);

            var lead = new Lead
            {
                LeadNumber = leadNumber,
                Name = decision.Data.Name,
                MobileNumber = decision.Data.MobileNumber,
                Email = NullIfEmpty(decision.Data.Email),
                City = NullIfEmpty(decision.Data.City),
                Quality = ParseNullableEnum<LeadQuality>(decision.Data.Quality),
                SourceChannel = "bulk_import",
                CampaignId = null,
                AdSource = null,
                UtmData = null,
                Notes = NullIfEmpty(decision.Data.Notes),
                WizardData = wizardData,
                AssignedToUserId = null,
                IsImported = true,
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

    private static string? BuildWizardData(LeadImportRow data)
    {
        var hasWizardFields = !string.IsNullOrWhiteSpace(data.PropertyCategory)
            || !string.IsNullOrWhiteSpace(data.BhkConfiguration)
            || !string.IsNullOrWhiteSpace(data.FloorPreference)
            || !string.IsNullOrWhiteSpace(data.FacingPreference)
            || !string.IsNullOrWhiteSpace(data.RequiredTower)
            || !string.IsNullOrWhiteSpace(data.ParkingRequired)
            || !string.IsNullOrWhiteSpace(data.OccupationType)
            || !string.IsNullOrWhiteSpace(data.ExpectedMoveInDate)
            || !string.IsNullOrWhiteSpace(data.Remarks);

        if (!hasWizardFields) return null;

        var dict = new Dictionary<string, object>();
        if (!string.IsNullOrWhiteSpace(data.PropertyCategory)) dict["propertyCategory"] = data.PropertyCategory!;
        if (!string.IsNullOrWhiteSpace(data.BhkConfiguration)) dict["bhkConfiguration"] = data.BhkConfiguration!;
        if (!string.IsNullOrWhiteSpace(data.FloorPreference)) dict["floorPreference"] = data.FloorPreference!;
        if (!string.IsNullOrWhiteSpace(data.FacingPreference)) dict["facingPreference"] = data.FacingPreference!;
        if (!string.IsNullOrWhiteSpace(data.RequiredTower)) dict["requiredTower"] = data.RequiredTower!;
        if (!string.IsNullOrWhiteSpace(data.ParkingRequired)) dict["parkingRequired"] = data.ParkingRequired!;
        if (!string.IsNullOrWhiteSpace(data.OccupationType)) dict["occupationType"] = data.OccupationType!;
        if (!string.IsNullOrWhiteSpace(data.ExpectedMoveInDate)) dict["expectedMoveInDate"] = data.ExpectedMoveInDate!;
        if (!string.IsNullOrWhiteSpace(data.Remarks)) dict["remarks"] = data.Remarks!;

        return System.Text.Json.JsonSerializer.Serialize(dict, new System.Text.Json.JsonSerializerOptions
        {
            PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase
        });
    }

    private static async Task<List<CsvRow>> ParseCsvAsync(IFormFile file, CancellationToken ct)
    {
        using var streamReader = new StreamReader(file.OpenReadStream());

        // Sniff delimiter from first line
        var firstLine = await streamReader.ReadLineAsync(ct) ?? "";
        streamReader.BaseStream.Position = 0;
        streamReader.DiscardBufferedData();

        var delimiter = SniffDelimiter(firstLine);

        using var csv = new CsvReader(streamReader, new CsvConfiguration(CultureInfo.InvariantCulture)
        {
            HeaderValidated = null,
            MissingFieldFound = null,
            TrimOptions = TrimOptions.Trim,
            Delimiter = delimiter
        });
        return await csv.GetRecordsAsync<CsvRow>(ct).ToListAsync(ct);
    }

    private static string SniffDelimiter(string headerLine)
    {
        int tabs = headerLine.Count(c => c == '\t');
        int semicolons = headerLine.Count(c => c == ';');
        int pipes = headerLine.Count(c => c == '|');
        if (tabs > 0 && tabs >= semicolons && tabs >= pipes) return "\t";
        if (semicolons > 0 && semicolons >= pipes) return ";";
        if (pipes > 0) return "|";
        return ",";
    }

    private static List<CsvRow> ParseExcel(IFormFile file)
    {
        using var stream = file.OpenReadStream();
        using var workbook = new XLWorkbook(stream);
        var sheet = workbook.Worksheet(1);
        var rows = new List<CsvRow>();

        // ── Read headers from row 1 and build column map ──
        var headerRow = sheet.Row(1);
        var colMap = new Dictionary<int, string>(); // column index → CsvRow property name
        var lastCol = sheet.LastColumnUsed()?.ColumnNumber() ?? 1;

        for (int c = 1; c <= lastCol; c++)
        {
            var header = headerRow.Cell(c).GetString().Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(header)) continue;

            // Direct CsvRow property name match
            var propName = typeof(CsvRow).GetProperty(
                header.Replace(" ", ""),
                System.Reflection.BindingFlags.IgnoreCase | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance
            );
            if (propName != null)
            {
                colMap[c] = propName.Name;
                continue;
            }

            // Alias match
            if (HeaderAliasMap.TryGetValue(header, out var alias))
                colMap[c] = alias;
        }

        // ── Read data rows using column map ──
        var lastRow = sheet.LastRowUsed()?.RowNumber() ?? 1;
        for (int r = 2; r <= lastRow; r++)
        {
            var row = sheet.Row(r);
            if (row.CellsUsed().All(c => string.IsNullOrWhiteSpace(c.GetString())))
                continue;

            rows.Add(new CsvRow
            {
                Name = GetCellByHeader(row, colMap, "Name"),
                MobileNumber = GetCellByHeader(row, colMap, "MobileNumber"),
                Email = GetCellByHeader(row, colMap, "Email"),
                City = GetCellByHeader(row, colMap, "City"),
                Quality = GetCellByHeader(row, colMap, "Quality"),
                SourceChannel = GetCellByHeader(row, colMap, "SourceChannel"),
                Notes = GetCellByHeader(row, colMap, "Notes"),
                PropertyCategory = GetCellByHeader(row, colMap, "PropertyCategory"),
                BhkConfiguration = GetCellByHeader(row, colMap, "BhkConfiguration"),
                FloorPreference = GetCellByHeader(row, colMap, "FloorPreference"),
                FacingPreference = GetCellByHeader(row, colMap, "FacingPreference"),
                RequiredTower = GetCellByHeader(row, colMap, "RequiredTower"),
                ParkingRequired = GetCellByHeader(row, colMap, "ParkingRequired"),
                OccupationType = GetCellByHeader(row, colMap, "OccupationType"),
                ExpectedMoveInDate = GetCellByHeader(row, colMap, "ExpectedMoveInDate"),
                Remarks = GetCellByHeader(row, colMap, "Remarks")
            });
        }
        return rows;
    }

    // Header alias map: normalized header text → CsvRow property name
    private static readonly Dictionary<string, string> HeaderAliasMap = new(StringComparer.OrdinalIgnoreCase)
    {
        ["name"] = "Name", ["lead name"] = "Name", ["full name"] = "Name", ["contact name"] = "Name",
        ["phone"] = "MobileNumber", ["mobile"] = "MobileNumber", ["mobile number"] = "MobileNumber",
        ["phone number"] = "MobileNumber", ["contact"] = "MobileNumber", ["contact number"] = "MobileNumber",
        ["email"] = "Email", ["email address"] = "Email", ["mail"] = "Email", ["e-mail"] = "Email",
        ["city"] = "City", ["location"] = "City", ["area"] = "City",
        ["quality"] = "Quality", ["lead quality"] = "Quality",
        ["source"] = "SourceChannel", ["source channel"] = "SourceChannel", ["source list"] = "SourceChannel",
        ["enquiry channel"] = "SourceChannel", ["enquiry source"] = "SourceChannel", ["channel"] = "SourceChannel",
        ["notes"] = "Notes", ["remark"] = "Notes", ["remarks"] = "Notes", ["comment"] = "Notes",
        ["property category"] = "PropertyCategory", ["category"] = "PropertyCategory", ["property type"] = "PropertyCategory",
        ["configuration"] = "BhkConfiguration", ["bhk"] = "BhkConfiguration", ["bhk configuration"] = "BhkConfiguration",
        ["requirement"] = "BhkConfiguration", ["config"] = "BhkConfiguration", ["bedrooms"] = "BhkConfiguration",
        ["floor preference"] = "FloorPreference", ["floor"] = "FloorPreference", ["floor req"] = "FloorPreference",
        ["facing preference"] = "FacingPreference", ["facing"] = "FacingPreference",
        ["required tower"] = "RequiredTower", ["tower"] = "RequiredTower", ["tower preference"] = "RequiredTower",
        ["parking required"] = "ParkingRequired", ["parking"] = "ParkingRequired",
        ["occupation type"] = "OccupationType", ["occupation"] = "OccupationType", ["occupationCategory"] = "OccupationType",
        ["expected move-in"] = "ExpectedMoveInDate", ["move in"] = "ExpectedMoveInDate",
        ["move-in date"] = "ExpectedMoveInDate", ["movein"] = "ExpectedMoveInDate", ["timeline"] = "ExpectedMoveInDate",
    };

    // Source aliases: common non-standard source names → valid values
    private static readonly Dictionary<string, string> SourceAliasMap = new(StringComparer.OrdinalIgnoreCase)
    {
        ["register"] = "walkin", ["registration"] = "walkin", ["walk in"] = "walkin", ["walk-in"] = "walkin",
        ["walkin"] = "walkin", ["direct"] = "walkin",
        ["fb"] = "facebook", ["facebook"] = "facebook",
        ["ig"] = "instagram", ["insta"] = "instagram", ["instagram"] = "instagram",
        ["wa"] = "whatsapp", ["whatsapp"] = "whatsapp",
        ["ph"] = "call", ["phone"] = "call", ["call"] = "call", ["telecall"] = "call",
        ["web"] = "website", ["website"] = "website", ["online"] = "website",
        ["referral"] = "walkin", ["reference"] = "walkin",
        ["hoarding"] = "walkin", ["site" ] = "walkin", ["site visit"] = "walkin",
    };

    private static string NormalizeBhk(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var v = raw.Trim().ToLowerInvariant().Replace(" ", "");
        // "2/3bhk", "2or3bhk", "2-3bhk" → take first number
        var firstDigit = v.FirstOrDefault(char.IsDigit);
        if (firstDigit != '\0')
            return $"{firstDigit}bhk";
        return v;
    }

    private static string NormalizeSource(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var v = raw.Trim();
        return SourceAliasMap.TryGetValue(v, out var mapped) ? mapped : v.ToLowerInvariant();
    }

    private static string NormalizePhone(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var digits = new string(raw.Where(char.IsDigit).ToArray());
        // Strip leading 91 if 12 digits
        if (digits.Length == 12 && digits.StartsWith("91"))
            digits = digits[2..];
        return digits;
    }

    private static string GetCell(IXLRow row, int col)
        => row.Cell(col).GetString().Trim();

    private static string GetCellByHeader(IXLRow row, Dictionary<int, string> colMap, string fieldName)
    {
        foreach (var kvp in colMap)
        {
            if (kvp.Value == fieldName)
                return row.Cell(kvp.Key).GetString().Trim();
        }
        return string.Empty;
    }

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

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MyMane.API.Data;
using MyMane.API.Helpers;
using MyMane.API.Models;
using MyMane.API.Services.Public;

namespace MyMane.API.Controllers;

[Authorize]

public class SendWhatsAppMessageDto
{
    public string Phone_Number { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
}

public class SendDocumentToLeadDto
{
    public int LeadId { get; set; }
    public string Type { get; set; } = string.Empty;
}

public class BulkTemplateSendDto
{
    public List<int> LeadIds { get; set; } = new();
    public string TemplateName { get; set; } = string.Empty;
    public Dictionary<string, string> Params { get; set; } = new();
}

[ApiController]
[Route("api/whatsapp/send")]
public class WhatsAppSendController : ControllerBase
{
    private readonly WhatsAppApiService _whatsAppApiService;
    private readonly WhatsAppService _whatsAppService;
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public WhatsAppSendController(
        WhatsAppApiService whatsAppApiService,
        WhatsAppService whatsAppService,
        AppDbContext db,
        IConfiguration config)
    {
        _whatsAppApiService = whatsAppApiService;
        _whatsAppService = whatsAppService;
        _db = db;
        _config = config;
    }

    [HttpPost]
    public async Task<IActionResult> SendMessage(
        [FromBody] SendWhatsAppMessageDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Phone_Number) ||
            string.IsNullOrWhiteSpace(dto.Message))
        {
            return BadRequest("Phone number and message are required.");
        }

        var waMessageId = await _whatsAppApiService.SendTextMessageAsync(
            dto.Phone_Number,
            dto.Message
        );
        var phone = PhoneNormalizer.Normalize(dto.Phone_Number);
        var localPhone = phone.Substring(2);
        var user = _db.Users.FirstOrDefault(u => u.MobileNumber == localPhone);

        var chat = new WhatsAppMessage
        {
            PhoneNumber = phone,
            Direction = "OUT",
            MessageType = "text",
            MessageBody = dto.Message,
            WaMessageId = waMessageId,
            CreatedAt = DateTime.UtcNow,
            UserId = user?.Id
        };

        _db.WhatsAppMessages.Add(chat);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            waMessageId
        });
    }

    [HttpPost("send-to-lead")]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<IActionResult> SendDocumentToLead([FromBody] SendDocumentToLeadDto dto)
    {
        var lead = _db.Leads.FirstOrDefault(l => l.Id == dto.LeadId);
        if (lead is null)
            return BadRequest("Lead not found.");

        var phone = PhoneNormalizer.Normalize(lead.MobileNumber);
        var type = dto.Type.ToLowerInvariant();

        string waMessageId;

        try
        {
            var templateName = type switch
            {
                "brochure" => "send_brochure",
                "rera" => "send_rera1",
                "site_location" => "send_location",
                _ => (string?)null
            };

            if (string.IsNullOrWhiteSpace(templateName))
                return BadRequest($"Invalid document type: {dto.Type}");

            waMessageId = type switch
            {
                "brochure" => await _whatsAppService.SendTemplateMessageAsync(
                    phone, templateName, "en",
                    lead.Name,
                    _config["LeadDocuments:BrochureUrl"],
                    "SF_Towers_Brochure.pdf"),

                "rera" => await _whatsAppService.SendTemplateMessageAsync(
                    phone, templateName, "en",
                    lead.Name,
                    _config["LeadDocuments:ReraDocumentUrl"],
                    "RERA_Document.pdf"),

                "site_location" => await _whatsAppService.SendTemplateMessageAsync(
                    phone, templateName, "en",
                    lead.Name),

                _ => throw new InvalidOperationException($"Unknown type: {type}")
            };
        }
        catch (Exception ex)
        {
            return StatusCode(502, new
            {
                success = false,
                message = $"Failed to send '{type}' via WhatsApp: {ex.Message}"
            });
        }

        var chat = new WhatsAppMessage
        {
            PhoneNumber = phone,
            Direction = "OUT",
            MessageType = "template",
            MessageBody = $"Sent {type} template to {lead.Name}",
            WaMessageId = waMessageId,
            CreatedAt = DateTime.UtcNow
        };

        _db.WhatsAppMessages.Add(chat);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = $"Document '{type}' sent to {lead.Name}",
            waMessageId
        });
    }

    [HttpPost("bulk-template")]
    public async Task<IActionResult> BulkSendTemplate([FromBody] BulkTemplateSendDto dto)
    {
        if (dto.LeadIds.Count == 0)
            return BadRequest("No leads selected.");

        if (string.IsNullOrWhiteSpace(dto.TemplateName))
            return BadRequest("Template name is required.");

        var leads = _db.Leads
            .Where(l => dto.LeadIds.Contains(l.Id))
            .ToList();

        var results = new List<object>();
        var sent = 0;
        var failed = 0;

        foreach (var lead in leads)
        {
            var phone = PhoneNormalizer.Normalize(lead.MobileNumber);

            var bodyParams = dto.Params
                .Select(p => (p.Key, p.Value == "{{lead_name}}" ? lead.Name : p.Value))
                .ToList();

            try
            {
                string waMessageId;

                var isDocumentTemplate = dto.TemplateName is "send_brochure" or "send_rera1";

                if (isDocumentTemplate)
                {
                    var docUrl = dto.TemplateName switch
                    {
                        "send_brochure" => _config["LeadDocuments:BrochureUrl"],
                        "send_rera1" => _config["LeadDocuments:ReraDocumentUrl"],
                        _ => null
                    };
                    var docName = dto.TemplateName switch
                    {
                        "send_brochure" => "SF_Towers_Brochure.pdf",
                        "send_rera1" => "RERA_Document.pdf",
                        _ => "Document.pdf"
                    };
                    waMessageId = await _whatsAppService.SendTemplateMessageAsync(
                        phone, dto.TemplateName, "en",
                        lead.Name, docUrl, docName);
                }
                else
                {
                    waMessageId = await _whatsAppService.SendTemplateWithTextParamsAsync(
                        phone, dto.TemplateName, "en", bodyParams);
                }

                _db.WhatsAppMessages.Add(new WhatsAppMessage
                {
                    PhoneNumber = phone,
                    Direction = "OUT",
                    MessageType = "template",
                    MessageBody = $"Bulk: {dto.TemplateName} to {lead.Name}",
                    WaMessageId = waMessageId,
                    CreatedAt = DateTime.UtcNow
                });

                sent++;
                results.Add(new { leadId = lead.Id, leadName = lead.Name, status = "sent" });

                // Throttle: 1s delay between sends
                await Task.Delay(1000);
            }
            catch (Exception ex)
            {
                failed++;
                results.Add(new { leadId = lead.Id, leadName = lead.Name, status = "failed", error = ex.Message });
            }
        }

        await _db.SaveChangesAsync();

        return Ok(new
        {
            sent,
            failed,
            total = leads.Count,
            results
        });
    }
}

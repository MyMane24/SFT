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

        if (type == "site_location")
        {
            var locationUrl = _config["LeadDocuments:SiteLocationUrl"];
            if (string.IsNullOrWhiteSpace(locationUrl))
                return BadRequest("Site location URL not configured.");

            var message = $"📍 Site Location - S F Towers\n\nView on Google Maps:\n{locationUrl}";
            waMessageId = await _whatsAppService.SendTextMessageAsync(phone, message);
        }
        else
        {
            var documentUrl = type switch
            {
                "brochure" => _config["LeadDocuments:BrochureUrl"],
                "rera" => _config["LeadDocuments:ReraDocumentUrl"],
                _ => null
            };

            if (string.IsNullOrWhiteSpace(documentUrl))
                return BadRequest($"Invalid document type: {dto.Type}");

            var fileName = type switch
            {
                "brochure" => "MyMane_Brochure.pdf",
                "rera" => "RERA_Details.pdf",
                _ => "document.pdf"
            };

            waMessageId = await _whatsAppService.SendDocumentAsync(phone, documentUrl, fileName);
        }

        var chat = new WhatsAppMessage
        {
            PhoneNumber = phone,
            Direction = "OUT",
            MessageType = type == "site_location" ? "text" : "document",
            MessageBody = $"Sent {type} to lead {lead.Name}",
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
}

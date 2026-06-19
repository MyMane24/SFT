using Microsoft.AspNetCore.Mvc;
using MyMane.API.Data;
using MyMane.API.Helpers;
using MyMane.API.Models;
using MyMane.API.Services.Public;

namespace MyMane.API.Controllers;

public class SendWhatsAppMessageDto
{
    public string Phone_Number { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
}

[ApiController]
[Route("api/whatsapp/send")]
public class WhatsAppSendController : ControllerBase
{
    private readonly WhatsAppApiService _whatsAppApiService;
    private readonly AppDbContext _db;

    public WhatsAppSendController(
        WhatsAppApiService whatsAppApiService,
        AppDbContext db)
    {
        _whatsAppApiService = whatsAppApiService;
        _db = db;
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
}

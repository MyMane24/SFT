using Microsoft.AspNetCore.Mvc;
using MyMane_API.Helpers;
using MyMane_API.Models;
using MyMane_API.Models.Data;
using MyMane_API.Services;
using System;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/whatsapp/send")]
    public class WhatsAppSendController : ControllerBase
    {
        private readonly WhatsAppApiService _whatsAppApiService;
        private readonly MyManeDbContext _db;

        public WhatsAppSendController(
            WhatsAppApiService whatsAppApiService,
            MyManeDbContext db)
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

            // Send message ONCE and capture wa_message_id
            var waMessageId = await _whatsAppApiService.SendTextMessageAsync(
                dto.Phone_Number,
                dto.Message
            );
            var phone = PhoneNormalizer.Normalize(dto.Phone_Number);
            var localPhone = phone.Substring(2);
            var user = _db.Users.FirstOrDefault(u => u.Phone == localPhone);

            var chat = new WhatsAppMessage
            {
                Phone_Number = phone,
                Direction = "OUT",
                Message_Type = "text",
                Message_Body = dto.Message,
                Wa_Message_Id = waMessageId,
                Created_At = DateTime.UtcNow,
                User_Id = user?.Id        // ✅ FIX
            };


            _db.WhatsApp_Messages.Add(chat);
            await _db.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                waMessageId
            });
        }

    }
}

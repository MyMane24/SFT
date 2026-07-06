using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Hubs;
using MyMane_API.Models;
using MyMane_API.Models.Data;
using System.Linq;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/whatsapp")]
    public class WhatsAppChatController : ControllerBase
    {
        private readonly MyManeDbContext _db;
        private readonly IHubContext<WhatsAppHub> _hub;

        public WhatsAppChatController(MyManeDbContext db, IHubContext<WhatsAppHub> hub)
        {
            _db = db;
            _hub = hub;
        }

        /// <summary>
        /// Get all unique conversations (one row per phone number)
        /// </summary>
        [HttpGet("conversations")]
        public IActionResult GetConversations()
        {
            var conversations =
                _db.WhatsApp_Messages
                  .Select(m => new
                  {
                      m.Phone_Number,
                      m.Direction,
                      m.Created_At,
                      m.Message_Body,
                      m.Is_Read
                  })
                  .AsEnumerable() // ✅ stop EF here (prevents translation issues)
                  .GroupBy(m => m.Phone_Number)
                  .Select(g =>
                  {
                      var phone = g.Key;
                      var localPhone = phone.StartsWith("91")
                          ? phone.Substring(2)
                          : phone;

                      var user = _db.Users.FirstOrDefault(u => u.Phone == localPhone);
                      var last = g.OrderByDescending(x => x.Created_At).FirstOrDefault();

                      return new
                      {
                          phone = phone,
                          userId = user?.Id,
                          name = user != null ? $"{user.Firstname} {user.Lastname}" : null,
                          role = user?.Role.ToString(),
                          isVerified = user?.Is_Verified ?? false,

                          lastMessage = last?.Message_Body ?? "",
                          lastMessageTime = last?.Created_At,

                          // ✅ ONLY unread incoming messages
                          unreadCount = g.Count(x =>
                              x.Direction == "IN" &&
                              x.Is_Read == false
                          )
                      };
                  })
                  .OrderByDescending(x => x.lastMessageTime)
                  .ToList();

            return Ok(conversations);
        }

        /// <summary>
        /// Get all messages for a conversation AND mark them as read
        /// </summary>
        [HttpGet("chat/{phone}")]
        public async Task<IActionResult> GetChat(string phone)
        {
            if (string.IsNullOrWhiteSpace(phone))
                return BadRequest("Phone number is required");

            // ✅ MARK AS READ — ONLY HERE
            var updatedMessages = await _db.WhatsApp_Messages
                .Where(m =>
                    m.Phone_Number == phone &&
                    m.Direction == "IN" &&
                    m.Is_Read == false
                )
                .ExecuteUpdateAsync(s =>
                    s.SetProperty(m => m.Is_Read, true)
                );

            var updatedActivities = await _db.Activity_Logs
                .Where(a =>
                    a.Type == "WhatsApp" &&
                    a.Phone_Number == phone &&
                    a.Is_Read == false
                )
                .ExecuteUpdateAsync(s =>
                    s.SetProperty(a => a.Is_Read, true)
                );

            if (updatedMessages > 0 || updatedActivities > 0)
            {
                await _hub.Clients.All.SendAsync("MessagesRead", new { phone });
            }

            var messages = await _db.WhatsApp_Messages
                .Where(m => m.Phone_Number == phone)
                .OrderBy(m => m.Created_At)
                .Select(m => new
                {
                    id = m.Id,
                    phone = m.Phone_Number,
                    message = m.Message_Body,
                    direction = m.Direction,
                    type = m.Message_Type,
                    timestamp = m.Created_At,
                    userId = m.User_Id,
                    propertyId = m.Property_Id
                })
                .ToListAsync();

            if (!messages.Any())
                return NotFound(new { message = "No messages found" });

            return Ok(messages);
        }

        /// <summary>
        /// Global unread message count (for header badge)
        /// </summary>
        [HttpGet("unread-count")]
        public IActionResult GetUnreadCount()
        {
            var count = _db.WhatsApp_Messages
                .Count(m =>
                    m.Direction == "IN" &&
                    m.Is_Read == false
                );

            return Ok(new { count });
        }
    }
}

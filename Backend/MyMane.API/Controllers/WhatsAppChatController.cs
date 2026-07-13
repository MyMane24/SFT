using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Hubs;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[ApiController]
[Route("api/whatsapp")]
public class WhatsAppChatController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IHubContext<WhatsAppHub> _hub;

    public WhatsAppChatController(AppDbContext db, IHubContext<WhatsAppHub> hub)
    {
        _db = db;
        _hub = hub;
    }

    [HttpGet("conversations")]
    public IActionResult GetConversations()
    {
        var conversations =
            _db.WhatsAppMessages
              .Select(m => new
              {
                  m.PhoneNumber,
                  m.Direction,
                  m.CreatedAt,
                  m.MessageBody,
                  m.IsRead
              })
              .AsEnumerable()
              .GroupBy(m => m.PhoneNumber)
              .Select(g =>
              {
                  var phone = g.Key;
                  var localPhone = phone.StartsWith("91")
                      ? phone.Substring(2)
                      : phone;

                  var user = _db.Users.FirstOrDefault(u => u.MobileNumber == localPhone);
                  var last = g.OrderByDescending(x => x.CreatedAt).FirstOrDefault();

                  return new
                  {
                      phone = phone,
                      userId = user?.Id,
                      name = user?.FullName,
                      role = user?.Role?.Name,
                      isVerified = user?.IsVerified ?? false,
                      lastMessage = last?.MessageBody ?? "",
                      lastMessageTime = last?.CreatedAt,
                      unreadCount = g.Count(x =>
                          x.Direction == "IN" &&
                          x.IsRead == false
                      )
                  };
              })
              .OrderByDescending(x => x.lastMessageTime)
              .ToList();

        return Ok(conversations);
    }

    [HttpGet("chat/{phone}")]
    public async Task<IActionResult> GetChat(string phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
            return BadRequest("Phone number is required");

        var updatedMessages = await _db.WhatsAppMessages
            .Where(m =>
                m.PhoneNumber == phone &&
                m.Direction == "IN" &&
                m.IsRead == false
            )
            .ExecuteUpdateAsync(s =>
                s.SetProperty(m => m.IsRead, true)
            );

        var updatedActivities = await _db.LegacyActivityLogs
            .Where(a =>
                a.Type == "WhatsApp" &&
                a.PhoneNumber == phone &&
                a.IsRead == false
            )
            .ExecuteUpdateAsync(s =>
                s.SetProperty(a => a.IsRead, true)
            );

        if (updatedMessages > 0 || updatedActivities > 0)
        {
            await _hub.Clients.All.SendAsync("MessagesRead", new { phone });
        }

        var messages = await _db.WhatsAppMessages
            .Where(m => m.PhoneNumber == phone)
            .OrderBy(m => m.CreatedAt)
            .Select(m => new
            {
                id = m.Id,
                phone = m.PhoneNumber,
                message = m.MessageBody,
                direction = m.Direction,
                type = m.MessageType,
                timestamp = m.CreatedAt,
                userId = m.UserId,
                propertyId = m.PropertyId
            })
            .ToListAsync();

        if (!messages.Any())
            return NotFound(new { message = "No messages found" });

        return Ok(messages);
    }

    [HttpGet("unread-count")]
    public IActionResult GetUnreadCount()
    {
        var count = _db.WhatsAppMessages
            .Count(m =>
                m.Direction == "IN" &&
                m.IsRead == false
            );

        return Ok(new { count });
    }

    [HttpGet("pending-leads")]
    public IActionResult GetPendingLeads()
    {
        var conversations =
            _db.WhatsAppMessages
              .Select(m => new
              {
                  m.PhoneNumber,
                  m.Direction,
                  m.CreatedAt,
                  m.MessageBody,
                  m.IsRead
              })
              .AsEnumerable()
              .GroupBy(m => m.PhoneNumber)
              .Select(g =>
              {
                  var phone = g.Key;
                  var localPhone = phone.StartsWith("91")
                      ? phone.Substring(2)
                      : phone;

                  var user = _db.Users.FirstOrDefault(u => u.MobileNumber == localPhone);
                  var last = g.OrderByDescending(x => x.CreatedAt).FirstOrDefault();
                  var firstInbound = g.Where(x => x.Direction == "IN").OrderBy(x => x.CreatedAt).FirstOrDefault();
                  var state = _db.WhatsAppConversationStates.FirstOrDefault(s => s.Phone == phone);

                  return new
                  {
                      phone = phone,
                      name = user?.FullName ?? ExtractNameFromMessages(g),
                      userId = user?.Id,
                      lastMessage = last?.MessageBody ?? "",
                      lastMessageTime = last?.CreatedAt,
                      firstMessageTime = firstInbound?.CreatedAt,
                      unreadCount = g.Count(x => x.Direction == "IN" && x.IsRead == false),
                      totalMessages = g.Count(),
                      botStep = state?.Step ?? "idle",
                      collectedPropertyType = state?.CollectedPropertyType,
                      collectedListingType = state?.CollectedListingType,
                      collectedLocation = state?.CollectedLocation,
                      collectedBudget = state?.CollectedBudget
                  };
              })
              .Where(c => c.botStep != "idle" || c.unreadCount > 0)
              .OrderByDescending(x => x.lastMessageTime)
              .ToList();

        return Ok(conversations);
    }

    private static string ExtractNameFromMessages(IGrouping<string, dynamic> group)
    {
        var inbound = group.Where(m => m.Direction == "IN")
                           .OrderBy(m => m.CreatedAt)
                           .Select(m => (string)m.MessageBody)
                           .FirstOrDefault();
        if (string.IsNullOrWhiteSpace(inbound)) return "WhatsApp User";
        var words = inbound.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return words.Length >= 2
            ? string.Join(" ", words.Take(2))
            : words.FirstOrDefault() ?? "WhatsApp User";
    }
}

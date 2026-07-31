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
    public async Task<IActionResult> GetConversations()
    {
        var messages = _db.WhatsAppMessages.AsQueryable();

        var phoneGroups = await messages
            .GroupBy(m => m.PhoneNumber)
            .Select(g => new
            {
                phone = g.Key,
                lastMessageBody = g.OrderByDescending(x => x.CreatedAt).Select(x => x.MessageBody).FirstOrDefault(),
                lastMessageTime = g.Max(x => x.CreatedAt),
                unreadCount = g.Count(x => x.Direction == "IN" && x.IsRead == false)
            })
            .OrderByDescending(x => x.lastMessageTime)
            .ToListAsync();

        var result = new List<object>();
        foreach (var g in phoneGroups)
        {
            var localPhone = g.phone.StartsWith("91") ? g.phone[2..] : g.phone;
            var user = await _db.Users.FirstOrDefaultAsync(u => u.MobileNumber == localPhone);

            result.Add(new
            {
                phone = g.phone,
                userId = user?.Id,
                name = user?.FullName,
                role = user?.Role?.Name,
                isVerified = user?.IsVerified ?? false,
                lastMessage = g.lastMessageBody ?? "",
                lastMessageTime = g.lastMessageTime,
                unreadCount = g.unreadCount
            });
        }

        return Ok(result);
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
    public async Task<IActionResult> GetPendingLeads()
    {
        var phoneGroups = await _db.WhatsAppMessages
            .GroupBy(m => m.PhoneNumber)
            .Select(g => new
            {
                phone = g.Key,
                lastMessageBody = g.OrderByDescending(x => x.CreatedAt).Select(x => x.MessageBody).FirstOrDefault(),
                lastMessageTime = g.Max(x => x.CreatedAt),
                firstInboundTime = g.Where(x => x.Direction == "IN").Min(x => (DateTime?)x.CreatedAt),
                unreadCount = g.Count(x => x.Direction == "IN" && x.IsRead == false),
                totalMessages = g.Count()
            })
            .ToListAsync();

        var result = new List<object>();
        foreach (var g in phoneGroups)
        {
            var localPhone = g.phone.StartsWith("91") ? g.phone[2..] : g.phone;
            var user = await _db.Users.FirstOrDefaultAsync(u => u.MobileNumber == localPhone);
            var state = await _db.WhatsAppConversationStates.FirstOrDefaultAsync(s => s.Phone == g.phone);

            if (g.unreadCount == 0 && (state == null || state.Step == "idle" || state.Step == "completed"))
                continue;

            result.Add(new
            {
                phone = g.phone,
                name = user?.FullName ?? "WhatsApp User",
                userId = user?.Id,
                lastMessage = g.lastMessageBody ?? "",
                lastMessageTime = g.lastMessageTime,
                firstMessageTime = g.firstInboundTime,
                unreadCount = g.unreadCount,
                totalMessages = g.totalMessages,
                botStep = state?.Step ?? "idle",
                collectedPropertyType = state?.CollectedPropertyType,
                collectedListingType = state?.CollectedListingType,
                collectedLocation = state?.CollectedLocation,
                collectedBudget = state?.CollectedBudget
            });
        }

        return Ok(result.OrderByDescending(x => ((dynamic)x).lastMessageTime).ToList());
    }

    [HttpPost("complete-conversation")]
    public async Task<IActionResult> CompleteConversation([FromBody] CompleteConversationDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Phone))
            return BadRequest("Phone number is required");

        var state = await _db.WhatsAppConversationStates
            .FirstOrDefaultAsync(s => s.Phone == dto.Phone);

        if (state != null)
        {
            state.Step = "completed";
            state.CollectedPropertyType = null;
            state.CollectedListingType = null;
            state.CollectedLocation = null;
            state.CollectedBudget = null;
            state.UpdatedAt = DateTime.UtcNow;
        }

        var unreadMessages = await _db.WhatsAppMessages
            .Where(m => m.PhoneNumber == dto.Phone && m.Direction == "IN" && m.IsRead == false)
            .ToListAsync();

        foreach (var msg in unreadMessages)
        {
            msg.IsRead = true;
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true });
    }
}

public class CompleteConversationDto
{
    public string Phone { get; set; } = string.Empty;
}

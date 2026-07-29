using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Helpers;
using MyMane.API.Hubs;
using MyMane.API.Models;
using MyMane.API.Services;
using MyMane.API.Services.Public;

namespace MyMane.API.Controllers;

[ApiController]
[Route("api/whatsapp/webhook")]
[Route("webhook/chakra-whatsapp-inbound")]
public class WhatsAppWebhookController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly IHubContext<WhatsAppHub> _hub;
    private readonly IActivityLogger _activityLogger;
    private readonly WhatsAppService _whatsAppService;
    private readonly ILogger<WhatsAppWebhookController> _logger;

    public WhatsAppWebhookController(
        AppDbContext db,
        IConfiguration config,
        IHubContext<WhatsAppHub> hub,
        IActivityLogger activityLogger,
        WhatsAppService whatsAppService,
        ILogger<WhatsAppWebhookController> logger)
    {
        _db = db;
        _config = config;
        _hub = hub;
        _activityLogger = activityLogger;
        _whatsAppService = whatsAppService;
        _logger = logger;
    }

    [HttpGet]
    public IActionResult VerifyWebhook(
        [FromQuery(Name = "hub.mode")] string mode,
        [FromQuery(Name = "hub.verify_token")] string token,
        [FromQuery(Name = "hub.challenge")] string challenge)
    {
        var verifyToken = _config["WhatsApp:VerifyToken"];

        if (mode == "subscribe" && token == verifyToken)
            return Content(challenge, "text/plain");

        return Unauthorized();
    }

    [HttpPost]
    public async Task<IActionResult> ReceiveMessage()
    {
        try
        {
            Request.EnableBuffering();
            var rawBody = await new StreamReader(Request.Body).ReadToEndAsync();
            Request.Body.Position = 0;

            using var doc = JsonDocument.Parse(rawBody);
            var root = doc.RootElement;

            var signature = Request.Headers["x-hub-signature-256"].FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(signature))
            {
                var appSecret = _config["WhatsApp:AppSecret"];
                if (string.IsNullOrWhiteSpace(appSecret))
                {
                    _logger.LogWarning("WhatsApp AppSecret not configured, skipping signature validation");
                }
                else
                {
                    var validator = new WhatsAppSignatureValidator(_config);
                    if (!validator.IsValid(signature, rawBody))
                        return Unauthorized();
                }
            }

            if (!root.TryGetProperty("entry", out var entries))
                return Ok();

            foreach (var entry in entries.EnumerateArray())
            {
                if (!entry.TryGetProperty("changes", out var changes))
                    continue;

                foreach (var change in changes.EnumerateArray())
                {
                    if (!change.TryGetProperty("value", out var value))
                        continue;

                    if (!value.TryGetProperty("messages", out var messages))
                        continue;

                    foreach (var msg in messages.EnumerateArray())
                    {
                        var waMessageId = msg.GetProperty("id").GetString();

                        if (_db.WhatsAppMessages.Any(m => m.WaMessageId == waMessageId))
                            continue;

                        var rawPhone = msg.GetProperty("from").GetString();
                        var phone = PhoneNormalizer.Normalize(rawPhone);
                        var localPhone = phone.StartsWith("91") ? phone[2..] : phone;

                        var type = msg.GetProperty("type").GetString();
                        var timestampUnix = msg.GetProperty("timestamp").GetString();
                        var createdAt = UnixTimeHelper.FromUnix(timestampUnix);

                        string body = ExtractMessageBody(type, msg);

                        var user = _db.Users.FirstOrDefault(u => u.MobileNumber == localPhone);

                        var chat = new WhatsAppMessage
                        {
                            PhoneNumber = phone,
                            Direction = "IN",
                            MessageType = type,
                            MessageBody = body,
                            WaMessageId = waMessageId,
                            CreatedAt = createdAt,
                            UserId = user?.Id,
                            IsRead = false
                        };

                        _db.WhatsAppMessages.Add(chat);
                        await _db.SaveChangesAsync();

                        var userName = BuildDisplayName(user, localPhone);
                        var preview = Truncate(body, 80);

                        await _activityLogger.LogAsync(
                            "WhatsApp",
                            $"WhatsApp message from {userName}: {preview}",
                            user?.Id,
                            null,
                            phone);

                        await _hub.Clients.All.SendAsync("NewMessage", new
                        {
                            phone = phone,
                            message = body,
                            timestamp = createdAt,
                            type = type,
                            id = chat.Id,
                            userName = userName != localPhone ? userName : null,
                            role = user?.Role?.Name,
                            isVerified = user?.IsVerified ?? false,
                            userId = user?.Id
                        });

                        await ProcessBotAutomation(phone, type, msg, user);
                    }
                }
            }

            return Ok();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "WhatsApp webhook error");
            return Ok();
        }
    }

    private async Task ProcessBotAutomation(
        string phone,
        string type,
        JsonElement msg,
        AppUser? user)
    {
        try
        {
            var state = await _db.WhatsAppConversationStates
                .FirstOrDefaultAsync(s => s.Phone == phone);

            if (state == null)
            {
                state = new WhatsAppConversationState { Phone = phone };
                _db.WhatsAppConversationStates.Add(state);
            }

            string? replyId = null;
            if (type == "interactive" && msg.TryGetProperty("interactive", out var interactive))
            {
                var interactiveType = interactive.GetProperty("type").GetString();

                if (interactiveType == "button_reply" &&
                    interactive.TryGetProperty("button_reply", out var br))
                    replyId = br.GetProperty("id").GetString();

                else if (interactiveType == "list_reply" &&
                         interactive.TryGetProperty("list_reply", out var lr))
                    replyId = lr.GetProperty("id").GetString();
            }

            string? userText = null;
            if (type == "text" && msg.TryGetProperty("text", out var txt))
                userText = txt.GetProperty("body").GetString()?.Trim();

            switch (state.Step)
            {
                case "idle":
                default:
                    await SendBotMessage(phone, user,
                        () => _whatsAppService.SendWelcomeMenu(phone), "interactive");
                    state.Step = "awaiting_intent";
                    break;

                case "awaiting_intent":
                    if (replyId == "post_requirement" || replyId == "browse_properties")
                    {
                        await SendBotMessage(phone, user,
                            () => _whatsAppService.SendInteractiveListAsync(
                                phone,
                                "What property are you looking for?",
                                "Choose",
                                "Property Types",
                                new[]
                                {
                                    ("house", "Independent House", (string?)null),
                                    ("flat",  "Flat / Apartment",  (string?)null),
                                    ("pg",    "PG / Hostel",       (string?)null),
                                    ("shop",  "Shop / Office",     (string?)null),
                                    ("plot",  "Plot / Site",       (string?)null),
                                    ("land",  "Commercial Land",   (string?)null)
                                }), "interactive");
                        state.Step = "awaiting_property_type";
                    }
                    else if (replyId == "get_property_details")
                    {
                        await SendBotMessage(phone, user,
                            () => _whatsAppService.SendTextMessageAsync(
                                phone,
                                "Please enter the property code.\nExample: *P101*, *P205*"),
                            "text");
                        state.Step = "awaiting_property_code";
                    }
                    else
                    {
                        await SendBotMessage(phone, user,
                            () => _whatsAppService.SendWelcomeMenu(phone), "interactive");
                        state.Step = "awaiting_intent";
                    }
                    break;

                case "awaiting_property_type":
                    if (!string.IsNullOrEmpty(replyId))
                    {
                        state.CollectedPropertyType = replyId;

                        await SendBotMessage(phone, user,
                            () => _whatsAppService.SendInteractiveButtonsAsync(
                                phone,
                                "How do you want the property?",
                                new[]
                                {
                                    ("rent",  "Rent"),
                                    ("buy",   "Buy"),
                                    ("lease", "Lease")
                                }), "interactive");
                        state.Step = "awaiting_listing_type";
                    }
                    break;

                case "awaiting_listing_type":
                    if (!string.IsNullOrEmpty(replyId))
                    {
                        state.CollectedListingType = replyId;

                        await SendBotMessage(phone, user,
                            () => _whatsAppService.SendTextMessageAsync(
                                phone,
                                "Which area are you looking in?\n" +
                                "Example: Bhatkal, Mangalore\n\n" +
                                "(Reply with your location, or type *cancel* to stop)"),
                            "text");
                        state.Step = "awaiting_location";
                    }
                    break;

                case "awaiting_location":
                    if (!string.IsNullOrEmpty(userText))
                    {
                        if (userText.Equals("cancel", StringComparison.OrdinalIgnoreCase))
                        {
                            await SendBotMessage(phone, user,
                                () => _whatsAppService.SendTextMessageAsync(phone,
                                    "No problem! Feel free to message us anytime."),
                                "text");
                            ResetState(state);
                            break;
                        }

                        state.CollectedLocation = userText;
                        var budgetRows = BuildBudgetRows(state.CollectedListingType);

                        await SendBotMessage(phone, user,
                            () => _whatsAppService.SendInteractiveListAsync(
                                phone,
                                "Select your budget",
                                "Select",
                                "Budget Range",
                                budgetRows), "interactive");
                        state.Step = "awaiting_budget";
                    }
                    break;

                case "awaiting_budget":
                    if (!string.IsNullOrEmpty(replyId))
                    {
                        state.CollectedBudget = replyId;

                        await SendBotMessage(phone, user,
                            () => _whatsAppService.SendTextMessageAsync(
                                phone,
                                "Any additional requirements? (Optional)\n" +
                                "Example:\n  2BHK\n  Near school\n  Parking needed\n\n" +
                                "Reply *skip* to skip."),
                            "text");
                        state.Step = "awaiting_extras";
                    }
                    break;

                case "awaiting_extras":
                    if (!string.IsNullOrEmpty(userText))
                    {
                        var description = userText.Equals("skip",
                            StringComparison.OrdinalIgnoreCase)
                            ? null
                            : userText;

                        var propType = MapPropertyType(state.CollectedPropertyType);
                        var listingType = MapListingType(state.CollectedListingType);
                        (var minB, var maxB) = ParseBudget(state.CollectedBudget);

                        var localPhone = phone.StartsWith("91") ? phone[2..] : phone;

                        var requirement = new PropertyRequirement
                        {
                            UserId = user?.Id,
                            GuestPhone = localPhone,
                            PropertyType = propType,
                            ListingType = listingType,
                            Location = state.CollectedLocation ?? "Not specified",
                            MinBudget = minB,
                            MaxBudget = maxB,
                            Description = description,
                            CreatedAt = DateTime.UtcNow
                        };

                        _db.PropertyRequirements.Add(requirement);

                        var summary =
                            $"✅ *Property Requirement Submitted*\n\n" +
                            $"Property: {FormatPropertyType(state.CollectedPropertyType)}\n" +
                            $"Listing: {FormatListingType(state.CollectedListingType)}\n" +
                            $"Location: {state.CollectedLocation}\n" +
                            $"Budget: {FormatBudget(state.CollectedBudget)}\n\n" +
                            "Our agents will contact you shortly.";

                        await SendBotMessage(phone, user,
                            () => _whatsAppService.SendTextMessageAsync(phone, summary),
                            "text");

                        ResetState(state);
                    }
                    break;

                case "awaiting_property_code":
                    if (!string.IsNullOrEmpty(userText))
                    {
                        var inputCode = userText.Trim().ToUpperInvariant();

                        Media? pdfMedia = null;
                        Property? property = null;

                        pdfMedia = _db.Media.FirstOrDefault(
                            m => m.WhatsAppCode == inputCode &&
                                 m.MediaType == MediaType.Pdf);

                        if (pdfMedia != null)
                        {
                            property = _db.Properties.FirstOrDefault(
                                p => p.Id == pdfMedia.PropertyId &&
                                     p.Status == PropertyStatus.Verified);
                        }
                        else if (inputCode.StartsWith("P") &&
                                 int.TryParse(inputCode[1..], out var parsedId))
                        {
                            property = _db.Properties.FirstOrDefault(
                                p => p.Id == parsedId &&
                                     p.Status == PropertyStatus.Verified);

                            if (property != null)
                                pdfMedia = _db.Media.FirstOrDefault(
                                    m => m.PropertyId == parsedId &&
                                         m.MediaType == MediaType.Pdf);
                        }

                        if (property == null)
                        {
                            await SendBotMessage(phone, user,
                                () => _whatsAppService.SendTextMessageAsync(phone,
                                    $"❌ No active listing found for *{inputCode}*.\n" +
                                    "Please check the code and try again."),
                                "text");
                            ResetState(state);
                            break;
                        }

                        if (pdfMedia == null)
                        {
                            await SendBotMessage(phone, user,
                                () => _whatsAppService.SendTextMessageAsync(phone,
                                    $"ℹ️ Property details for *{inputCode}* are not available yet.\n" +
                                    "Please contact us for more information."),
                                "text");
                            ResetState(state);
                            break;
                        }

                        await SendBotMessage(phone, user,
                            () => _whatsAppService.SendDocumentAsync(
                                phone,
                                pdfMedia.Url,
                                $"MyMane-{inputCode}.pdf"),
                            "document");

                        ResetState(state);
                    }
                    break;
            }

            state.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Bot automation error for {phone}: {ex}");
        }
    }

    private async Task SendBotMessage(
        string phone,
        AppUser? user,
        Func<Task<string>> sendAction,
        string messageType)
    {
        var waMessageId = await sendAction();

        var outMsg = new WhatsAppMessage
        {
            PhoneNumber = phone,
            Direction = "OUT",
            MessageType = messageType,
            MessageBody = $"[Bot] {messageType}",
            WaMessageId = waMessageId,
            CreatedAt = DateTime.UtcNow,
            UserId = user?.Id,
            IsRead = true
        };

        _db.WhatsAppMessages.Add(outMsg);
    }

    private static string ExtractMessageBody(string? type, JsonElement msg)
    {
        if (type == "text" && msg.TryGetProperty("text", out var txt))
            return txt.GetProperty("body").GetString() ?? "[text]";

        if (type == "interactive" && msg.TryGetProperty("interactive", out var inter))
        {
            var iType = inter.GetProperty("type").GetString();
            if (iType == "button_reply" && inter.TryGetProperty("button_reply", out var br))
                return br.GetProperty("title").GetString() ?? "[button]";
            if (iType == "list_reply" && inter.TryGetProperty("list_reply", out var lr))
                return lr.GetProperty("title").GetString() ?? "[list]";
        }

        return $"[{type} message]";
    }

    private static string BuildDisplayName(AppUser? user, string localPhone)
    {
        if (user == null) return localPhone;
        var name = user.FullName?.Trim();
        return string.IsNullOrWhiteSpace(name) ? localPhone : name;
    }

    private static string Truncate(string? text, int max)
    {
        if (string.IsNullOrEmpty(text)) return string.Empty;
        return text.Length > max ? text[..max] + "..." : text;
    }

    private static void ResetState(WhatsAppConversationState state)
    {
        state.Step = "idle";
        state.CollectedPropertyType = null;
        state.CollectedListingType = null;
        state.CollectedLocation = null;
        state.CollectedBudget = null;
    }

    private static IReadOnlyList<(string Id, string Title, string? Description)>
        BuildBudgetRows(string? listingType)
    {
        if (listingType == "buy")
        {
            return new[]
            {
                ("under_10l",   "Under ₹10 Lakh",      (string?)null),
                ("10l_30l",     "₹10L – ₹30L",         (string?)null),
                ("30l_60l",     "₹30L – ₹60L",         (string?)null),
                ("above_60l",   "Above ₹60 Lakh",      (string?)null)
            };
        }

        return new[]
        {
            ("under_5k",    "Under ₹5K",   (string?)null),
            ("5k_10k",      "₹5K – ₹10K",  (string?)null),
            ("10k_20k",     "₹10K – ₹20K", (string?)null),
            ("above_20k",   "Above ₹20K",  (string?)null)
        };
    }

    private static PropertyTypeName MapPropertyType(string? raw) => raw switch
    {
        "house" => PropertyTypeName.House,
        "flat"  => PropertyTypeName.Flat,
        "pg"    => PropertyTypeName.PG,
        "shop"  => PropertyTypeName.Shop,
        "plot"  => PropertyTypeName.Plot,
        "land"  => PropertyTypeName.Land,
        _       => PropertyTypeName.House
    };

    private static ListingTypeName MapListingType(string? raw) => raw switch
    {
        "buy"   => ListingTypeName.Buy,
        "lease" => ListingTypeName.Lease,
        _       => ListingTypeName.Rent
    };

    private static (decimal Min, decimal Max) ParseBudget(string? budgetId) => budgetId switch
    {
        "under_5k"   => (0,        5_000),
        "5k_10k"     => (5_000,    10_000),
        "10k_20k"    => (10_000,   20_000),
        "above_20k"  => (20_000,   10_000_000),
        "under_10l"  => (0,        1_000_000),
        "10l_30l"    => (1_000_000, 3_000_000),
        "30l_60l"    => (3_000_000, 6_000_000),
        "above_60l"  => (6_000_000, 100_000_000),
        _            => (0, 0)
    };

    private static string FormatPropertyType(string? raw) => raw switch
    {
        "house" => "Independent House",
        "flat"  => "Flat / Apartment",
        "pg"    => "PG / Hostel",
        "shop"  => "Shop / Office",
        "plot"  => "Plot / Site",
        "land"  => "Commercial Land",
        _       => "House"
    };

    private static string FormatListingType(string? raw) => raw switch
    {
        "buy"   => "Buy",
        "lease" => "Lease",
        _       => "Rent"
    };

    private static string FormatBudget(string? raw) => raw switch
    {
        "under_5k"  => "Under ₹5K",
        "5k_10k"    => "₹5K – ₹10K",
        "10k_20k"   => "₹10K – ₹20K",
        "above_20k" => "Above ₹20K",
        "under_10l" => "Under ₹10 Lakh",
        "10l_30l"   => "₹10L – ₹30L",
        "30l_60l"   => "₹30L – ₹60L",
        "above_60l" => "Above ₹60 Lakh",
        _           => "Not specified"
    };
}

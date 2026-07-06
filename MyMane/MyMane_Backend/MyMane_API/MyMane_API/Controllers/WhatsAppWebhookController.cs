using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Helpers;
using MyMane_API.Hubs;
using MyMane_API.Models;
using MyMane_API.Services;
using System.Text.Json;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/whatsapp/webhook")]
    public class WhatsAppWebhookController : ControllerBase
    {
        private readonly MyManeDbContext _db;
        private readonly IConfiguration _config;
        private readonly IHubContext<WhatsAppHub> _hub;
        private readonly IActivityLogger _activityLogger;
        private readonly WhatsAppService _whatsAppService;

        public WhatsAppWebhookController(
            MyManeDbContext db,
            IConfiguration config,
            IHubContext<WhatsAppHub> hub,
            IActivityLogger activityLogger,
            WhatsAppService whatsAppService)
        {
            _db = db;
            _config = config;
            _hub = hub;
            _activityLogger = activityLogger;
            _whatsAppService = whatsAppService;
        }

        // =====================================================================
        // 1️⃣  WEBHOOK VERIFICATION (GET)
        // =====================================================================
        [HttpGet]
        public IActionResult VerifyWebhook(
            [FromQuery(Name = "hub.mode")] string mode,
            [FromQuery(Name = "hub.verify_token")] string token,
            [FromQuery(Name = "hub.challenge")] string challenge)
        {
            var verifyToken = _config["WhatsApp:VerifyToken"];

            if (mode == "subscribe" && token == verifyToken)
                return Content(challenge, "text/plain"); // ← plain text, NOT Ok(challenge) which adds JSON quotes

            return Unauthorized();
        }

        // =====================================================================
        // 2️⃣  RECEIVE INCOMING MESSAGES (POST)
        // =====================================================================
        [HttpPost]
        public async Task<IActionResult> ReceiveMessage([FromBody] JsonElement payload)
        {
            try
            {
                if (!payload.TryGetProperty("entry", out var entries))
                    return Ok();

                foreach (var entry in entries.EnumerateArray())
                {
                    if (!entry.TryGetProperty("changes", out var changes))
                        continue;

                    foreach (var change in changes.EnumerateArray())
                    {
                        if (!change.TryGetProperty("value", out var value))
                            continue;

                        // Ignore delivery / read status updates
                        if (!value.TryGetProperty("messages", out var messages))
                            continue;

                        foreach (var msg in messages.EnumerateArray())
                        {
                            var waMessageId = msg.GetProperty("id").GetString() ?? string.Empty;

                            // 🔁 Prevent duplicate processing
                            if (_db.WhatsApp_Messages.Any(m => m.Wa_Message_Id == waMessageId))
                                continue;

                            var rawPhone      = msg.GetProperty("from").GetString() ?? string.Empty;
                            var phone         = PhoneNormalizer.Normalize(rawPhone);   // 91XXXXXXXXXX
                            var localPhone    = phone.StartsWith("91") ? phone[2..] : phone;

                            var type          = msg.GetProperty("type").GetString() ?? string.Empty;
                            var timestampUnix = msg.GetProperty("timestamp").GetString() ?? string.Empty;
                            var createdAt     = UnixTimeHelper.FromUnix(timestampUnix);

                            // ── Extract readable body for storage ──────────────
                            string body = ExtractMessageBody(type, msg) ?? string.Empty;

                            var user = _db.Users.FirstOrDefault(u => u.Phone == localPhone);

                            // ── Save incoming message ──────────────────────────
                            var chat = new WhatsAppMessage
                            {
                                Phone_Number  = phone,
                                Direction     = "IN",
                                Message_Type  = type,
                                Message_Body  = body,
                                Wa_Message_Id = waMessageId,
                                Created_At    = createdAt,
                                User_Id       = user?.Id,
                                Is_Read       = false
                            };

                            _db.WhatsApp_Messages.Add(chat);
                            await _db.SaveChangesAsync();

                            // ── Activity log ───────────────────────────────────
                            var userName    = BuildDisplayName(user, localPhone);
                            var preview     = Truncate(body, 80);

                            await _activityLogger.LogAsync(
                                "WhatsApp",
                                $"WhatsApp message from {userName}: {preview}",
                                user?.Id,
                                null,
                                phone);

                            // ── SignalR real-time push to admin panel ──────────
                            await _hub.Clients.All.SendAsync("NewMessage", new
                            {
                                phone      = phone,
                                message    = body,
                                timestamp  = createdAt,
                                type       = type,
                                id         = chat.Id,
                                userName   = userName != localPhone ? userName : null,
                                role       = user?.Role.ToString(),
                                isVerified = user?.Is_Verified ?? false,
                                userId     = user?.Id
                            });

                            // ── 🤖 Bot automation ─────────────────────────────
                            await ProcessBotAutomation(phone, type, msg, user);
                        }
                    }
                }

                return Ok(); // WhatsApp requires 200 always
            }
            catch (Exception ex)
            {
                Console.WriteLine("WhatsApp webhook error:");
                Console.WriteLine(ex);

                // ⚠️ NEVER return error to WhatsApp — it will retry indefinitely
                return Ok();
            }
        }

        // =====================================================================
        // 🤖  BOT STATE MACHINE
        // =====================================================================

        /// <summary>
        /// Loads (or creates) the conversation state for <paramref name="phone"/>,
        /// routes the incoming message to the correct handler, sends the bot reply,
        /// and persists the updated state.
        /// </summary>
        private async Task ProcessBotAutomation(
            string phone,
            string type,
            JsonElement msg,
            Users? user)
        {
            try
            {
                // ── Load or create state ───────────────────────────────────
                var state = await _db.WhatsApp_Conversation_States
                    .FirstOrDefaultAsync(s => s.Phone == phone);

                if (state == null)
                {
                    state = new WhatsAppConversationState { Phone = phone };
                    _db.WhatsApp_Conversation_States.Add(state);
                }

                // ── Parse interactive reply id (button or list) ────────────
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

                // ── Parse free-text body ───────────────────────────────────
                string? userText = null;
                if (type == "text" && msg.TryGetProperty("text", out var txt))
                    userText = txt.GetProperty("body").GetString()?.Trim();

                // ── Route based on current step ────────────────────────────
                switch (state.Step)
                {
                    // ── IDLE / NEW USER → send welcome menu ─────────────────
                    case "idle":
                    default:
                        await SendBotMessage(phone, user,
                            () => _whatsAppService.SendWelcomeMenu(phone), "interactive");
                        state.Step = "awaiting_intent";
                        break;

                    // ── AWAITING INTENT → handle button choice ───────────────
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
                                        ("house",            "Independent House", (string?)null),
                                        ("flat",             "Flat / Apartment",  (string?)null),
                                        ("pg",               "PG / Hostel",       (string?)null),
                                        ("shop",             "Shop / Office",     (string?)null),
                                        ("plot",             "Plot / Site",       (string?)null),
                                        ("land",             "Commercial Land",   (string?)null)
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
                            // Re-send welcome if they sent something unexpected
                            await SendBotMessage(phone, user,
                                () => _whatsAppService.SendWelcomeMenu(phone), "interactive");
                            state.Step = "awaiting_intent";
                        }
                        break;

                    // ── AWAITING PROPERTY TYPE → save & ask listing type ─────
                    case "awaiting_property_type":
                        if (!string.IsNullOrEmpty(replyId))
                        {
                            state.CollectedPropertyType = replyId; // e.g. "house"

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

                    // ── AWAITING LISTING TYPE → save & ask location ──────────
                    case "awaiting_listing_type":
                        if (!string.IsNullOrEmpty(replyId))
                        {
                            state.CollectedListingType = replyId; // "rent" | "buy" | "lease"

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

                    // ── AWAITING LOCATION → save & ask budget ────────────────
                    case "awaiting_location":
                        if (!string.IsNullOrEmpty(userText))
                        {
                            if (userText.Equals("cancel", StringComparison.OrdinalIgnoreCase))
                            {
                                await SendBotMessage(phone, user,
                                    () => _whatsAppService.SendTextMessageAsync(phone,
                                        "No problem! Feel free to message us anytime. 😊"),
                                    "text");
                                ResetState(state);
                                break;
                            }

                            state.CollectedLocation = userText;

                            // Build budget list depending on listing type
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

                    // ── AWAITING BUDGET → save & ask extras ─────────────────
                    case "awaiting_budget":
                        if (!string.IsNullOrEmpty(replyId))
                        {
                            state.CollectedBudget = replyId; // e.g. "under_5k"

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

                    // ── AWAITING EXTRAS → save requirement to DB ─────────────
                    case "awaiting_extras":
                        if (!string.IsNullOrEmpty(userText))
                        {
                            var description = userText.Equals("skip",
                                StringComparison.OrdinalIgnoreCase)
                                ? null
                                : userText;

                            // Map collected strings to enums
                            var propType    = MapPropertyType(state.CollectedPropertyType);
                            var listingType = MapListingType(state.CollectedListingType);
                            (var minB, var maxB) = ParseBudget(state.CollectedBudget);

                            var localPhone = phone.StartsWith("91") ? phone[2..] : phone;

                            var requirement = new PropertyRequirement
                            {
                                User_Id       = user?.Id,
                                Guest_Phone   = localPhone,
                                Property_Type = propType,
                                Listing_Type  = listingType,
                                Location      = state.CollectedLocation ?? "Not specified",
                                Min_Budget    = minB,
                                Max_Budget    = maxB,
                                Description   = description,
                                Created_At    = DateTime.UtcNow
                            };

                            _db.Property_Requirements.Add(requirement);

                            // Build human-readable summary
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

                    // ── AWAITING PROPERTY CODE → fetch PDF & send ────────────
                    case "awaiting_property_code":
                        if (!string.IsNullOrEmpty(userText))
                        {
                            var inputCode = userText.Trim().ToUpperInvariant();

                            // Look up PDF by WhatsApp_Code first (custom codes like "VILLA-01")
                            // then fall back to P{id} pattern
                            Media? pdfMedia = null;
                            Property? property = null;

                            pdfMedia = _db.Media.FirstOrDefault(
                                m => m.WhatsApp_Code == inputCode &&
                                     m.Media_Type == MediaType.pdf);

                            if (pdfMedia != null)
                            {
                                property = _db.Properties.FirstOrDefault(
                                    p => p.Id == pdfMedia.Property_Id &&
                                         p.Status == PropertyStatus.Approved);
                            }
                            else if (inputCode.StartsWith("P") &&
                                     int.TryParse(inputCode[1..], out var parsedId))
                            {
                                // Fallback: P{id} pattern
                                property = _db.Properties.FirstOrDefault(
                                    p => p.Id == parsedId &&
                                         p.Status == PropertyStatus.Approved);

                                if (property != null)
                                    pdfMedia = _db.Media.FirstOrDefault(
                                        m => m.Property_Id == parsedId &&
                                             m.Media_Type == MediaType.pdf);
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
                // Don't rethrow — must not disrupt the 200 OK to WhatsApp
            }
        }

        // =====================================================================
        // HELPERS
        // =====================================================================

        /// <summary>
        /// Sends a bot reply, saves the outgoing message to the DB,
        /// and emits a SignalR event so the admin panel shows it in real-time.
        /// </summary>
        private async Task SendBotMessage(
            string phone,
            Users? user,
            Func<Task<string>> sendAction,
            string messageType)
        {
            var waMessageId = await sendAction();

            var outMsg = new WhatsAppMessage
            {
                Phone_Number  = phone,
                Direction     = "OUT",
                Message_Type  = messageType,
                Message_Body  = "[Bot reply]",
                Wa_Message_Id = waMessageId,
                Created_At    = DateTime.UtcNow,
                User_Id       = user?.Id,
                Is_Read       = true
            };

            _db.WhatsApp_Messages.Add(outMsg);
            // Note: SaveChangesAsync is called once at the end of ProcessBotAutomation
        }

        private static string? ExtractMessageBody(string? type, JsonElement msg)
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

        private static string BuildDisplayName(Users? user, string localPhone)
        {
            if (user == null) return localPhone;
            var name = $"{user.Firstname} {user.Lastname}".Trim();
            return string.IsNullOrWhiteSpace(name) ? localPhone : name;
        }

        private static string Truncate(string? text, int max)
        {
            if (string.IsNullOrEmpty(text)) return string.Empty;
            return text.Length > max ? text[..max] + "..." : text;
        }

        private static void ResetState(WhatsAppConversationState state)
        {
            state.Step                  = "idle";
            state.CollectedPropertyType = null;
            state.CollectedListingType  = null;
            state.CollectedLocation     = null;
            state.CollectedBudget       = null;
        }

        // ── Budget rows (differ by listing type) ──────────────────────────────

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

            // Rent / Lease
            return new[]
            {
                ("under_5k",    "Under ₹5K",   (string?)null),
                ("5k_10k",      "₹5K – ₹10K",  (string?)null),
                ("10k_20k",     "₹10K – ₹20K", (string?)null),
                ("above_20k",   "Above ₹20K",  (string?)null)
            };
        }

        // ── Enum mappers ──────────────────────────────────────────────────────

        private static PropertyTypeEnum MapPropertyType(string? raw) => raw switch
        {
            "house" => PropertyTypeEnum.house,
            "flat"  => PropertyTypeEnum.flat,
            "pg"    => PropertyTypeEnum.pg,
            "shop"  => PropertyTypeEnum.shop,
            "plot"  => PropertyTypeEnum.plot,
            "land"  => PropertyTypeEnum.land,
            _       => PropertyTypeEnum.house
        };

        private static ListingTypeEnum MapListingType(string? raw) => raw switch
        {
            "buy"   => ListingTypeEnum.buy,
            "lease" => ListingTypeEnum.lease,
            _       => ListingTypeEnum.rent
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

        // ── Human-readable formatters (for confirmation summary) ───────────────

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
}

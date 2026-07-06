using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace MyMane_API.Services
{
    /// <summary>
    /// Sends WhatsApp messages using the Meta Business Cloud API.
    /// Handles text, interactive buttons, interactive lists, and document messages.
    /// </summary>
    public class WhatsAppService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _config;

        public WhatsAppService(HttpClient httpClient, IConfiguration config)
        {
            _httpClient = httpClient;
            _config = config;
        }

        // ─────────────────────────────────────────────────────────────────────
        // WELCOME MENU
        // ─────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Sends the initial welcome interactive button menu.
        /// Buttons: Post Requirement | Get Property Details
        /// </summary>
        public async Task<string> SendWelcomeMenu(string phone)
        {
            var payload = new
            {
                messaging_product = "whatsapp",
                to = phone,
                type = "interactive",
                interactive = new
                {
                    type = "button",
                    body = new
                    {
                        text = "Welcome to MyMane 🏠\nFind your perfect property easily."
                    },
                    action = new
                    {
                        buttons = new[]
                        {
                            new { type = "reply", reply = new { id = "post_requirement",     title = "Post Requirement"     } },
                            new { type = "reply", reply = new { id = "get_property_details", title = "Get Property Details" } }
                        }
                    }
                }
            };

            return await PostAndGetMessageIdAsync(phone, payload);
        }

        // ─────────────────────────────────────────────────────────────────────
        // TEXT MESSAGE
        // ─────────────────────────────────────────────────────────────────────

        /// <summary>Sends a plain text message.</summary>
        public async Task<string> SendTextMessageAsync(string phoneNumber, string message)
        {
            var payload = new
            {
                messaging_product = "whatsapp",
                to = phoneNumber,
                type = "text",
                text = new { body = message }
            };

            return await PostAndGetMessageIdAsync(phoneNumber, payload);
        }

        // ─────────────────────────────────────────────────────────────────────
        // INTERACTIVE BUTTONS (max 3)
        // ─────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Sends an interactive button message.
        /// WhatsApp allows 1–3 buttons maximum.
        /// </summary>
        public async Task<string> SendInteractiveButtonsAsync(
            string phoneNumber,
            string bodyText,
            IReadOnlyList<(string Id, string Title)> buttons)
        {
            if (buttons.Count is < 1 or > 3)
                throw new ArgumentException("WhatsApp allows 1 to 3 buttons only.");

            var payload = new
            {
                messaging_product = "whatsapp",
                to = phoneNumber,
                type = "interactive",
                interactive = new
                {
                    type = "button",
                    body = new { text = bodyText },
                    action = new
                    {
                        buttons = buttons.Select(b => new
                        {
                            type = "reply",
                            reply = new { id = b.Id, title = b.Title }
                        }).ToArray()
                    }
                }
            };

            return await PostAndGetMessageIdAsync(phoneNumber, payload);
        }

        // ─────────────────────────────────────────────────────────────────────
        // INTERACTIVE LIST (scrollable picker)
        // ─────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Sends an interactive list message with a scrollable item picker.
        /// Used for property types, budget ranges, etc.
        /// </summary>
        public async Task<string> SendInteractiveListAsync(
            string phoneNumber,
            string bodyText,
            string buttonText,
            string sectionTitle,
            IReadOnlyList<(string Id, string Title, string? Description)> rows)
        {
            if (rows.Count < 1)
                throw new ArgumentException("WhatsApp list must have at least one row.");

            var payload = new
            {
                messaging_product = "whatsapp",
                to = phoneNumber,
                type = "interactive",
                interactive = new
                {
                    type = "list",
                    body = new { text = bodyText },
                    action = new
                    {
                        button = buttonText,
                        sections = new[]
                        {
                            new
                            {
                                title = sectionTitle,
                                rows = rows.Select(r => new
                                {
                                    id = r.Id,
                                    title = r.Title,
                                    description = r.Description
                                }).ToArray()
                            }
                        }
                    }
                }
            };

            return await PostAndGetMessageIdAsync(phoneNumber, payload);
        }

        // ─────────────────────────────────────────────────────────────────────
        // DOCUMENT (PDF) MESSAGE
        // ─────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Sends a document message. Meta downloads the PDF from <paramref name="documentUrl"/>
        /// (must be a publicly accessible URL) and delivers it to the user.
        /// </summary>
        public async Task<string> SendDocumentAsync(
            string phoneNumber,
            string documentUrl,
            string fileName)
        {
            var payload = new
            {
                messaging_product = "whatsapp",
                to = phoneNumber,
                type = "document",
                document = new
                {
                    link = documentUrl,
                    filename = fileName
                }
            };

            return await PostAndGetMessageIdAsync(phoneNumber, payload);
        }

        // ─────────────────────────────────────────────────────────────────────
        // PRIVATE HELPER
        // ─────────────────────────────────────────────────────────────────────

        /// <summary>
        /// Serializes <paramref name="payload"/>, posts it to the Meta Cloud API,
        /// and returns the WhatsApp message ID from the response.
        /// Throws on non-2xx status, including the error body in the exception message.
        /// </summary>
        private async Task<string> PostAndGetMessageIdAsync(string phoneNumber, object payload)
        {
            var token = _config["WhatsApp:AccessToken"]
                ?? throw new InvalidOperationException("WhatsApp:AccessToken is not configured.");
            var phoneNumberId = _config["WhatsApp:PhoneNumberId"]
                ?? throw new InvalidOperationException("WhatsApp:PhoneNumberId is not configured.");

            var url = $"https://graph.facebook.com/v19.0/{phoneNumberId}/messages";

            var request = new HttpRequestMessage(HttpMethod.Post, url);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            request.Content = new StringContent(
                JsonSerializer.Serialize(payload),
                Encoding.UTF8,
                "application/json");

            var response = await _httpClient.SendAsync(request);
            var json = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
                throw new Exception($"WhatsApp API error [{response.StatusCode}]: {json}");

            using var doc = JsonDocument.Parse(json);
            return doc.RootElement
                .GetProperty("messages")[0]
                .GetProperty("id")
                .GetString() ?? string.Empty;
        }
    }
}
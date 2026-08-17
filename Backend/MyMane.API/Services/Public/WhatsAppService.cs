using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace MyMane.API.Services.Public
{
    public class WhatsAppService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _config;

        public WhatsAppService(HttpClient httpClient, IConfiguration config)
        {
            _httpClient = httpClient;
            _config = config;
        }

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

        public async Task<string> SendTemplateMessageAsync(
            string phoneNumber,
            string templateName,
            string languageCode,
            string? customerName = null,
            string? headerDocumentUrl = null,
            string? headerDocumentName = null)
        {
            var payload = new JsonObject
            {
                ["messaging_product"] = "whatsapp",
                ["recipient_type"] = "individual",
                ["to"] = phoneNumber,
                ["type"] = "template",
                ["template"] = new JsonObject
                {
                    ["name"] = templateName,
                    ["language"] = new JsonObject
                    {
                        ["policy"] = "deterministic",
                        ["code"] = languageCode
                    }
                }
            };

            var components = new JsonArray();

            if (!string.IsNullOrWhiteSpace(headerDocumentUrl))
            {
                components.Add(new JsonObject
                {
                    ["type"] = "header",
                    ["parameters"] = new JsonArray
                    {
                        new JsonObject
                        {
                            ["type"] = "document",
                            ["document"] = new JsonObject
                            {
                                ["link"] = headerDocumentUrl,
                                ["filename"] = headerDocumentName ?? "Document.pdf"
                            }
                        }
                    }
                });
            }

            if (!string.IsNullOrWhiteSpace(customerName))
            {
                components.Add(new JsonObject
                {
                    ["type"] = "body",
                    ["parameters"] = new JsonArray
                    {
                        new JsonObject
                        {
                            ["type"] = "text",
                            ["parameter_name"] = "customer_name",
                            ["text"] = customerName
                        }
                    }
                });
            }

            if (components.Count > 0)
            {
                payload["template"]!["components"] = components;
            }

            var json = payload.ToJsonString();
            return await PostWithJsonAsync(phoneNumber, json);
        }

        public async Task<string> SendTemplateWithTextParamsAsync(
            string phoneNumber,
            string templateName,
            string languageCode,
            IReadOnlyList<(string Name, string Value)> bodyParameters)
        {
            var payload = new JsonObject
            {
                ["messaging_product"] = "whatsapp",
                ["recipient_type"] = "individual",
                ["to"] = phoneNumber,
                ["type"] = "template",
                ["template"] = new JsonObject
                {
                    ["name"] = templateName,
                    ["language"] = new JsonObject
                    {
                        ["policy"] = "deterministic",
                        ["code"] = languageCode
                    }
                }
            };

            if (bodyParameters is { Count: > 0 })
            {
                var parameters = new JsonArray();
                foreach (var (name, value) in bodyParameters)
                {
                    parameters.Add(new JsonObject
                    {
                        ["type"] = "text",
                        ["parameter_name"] = name,
                        ["text"] = value
                    });
                }

                payload["template"]!["components"] = new JsonArray
                {
                    new JsonObject
                    {
                        ["type"] = "body",
                        ["parameters"] = parameters
                    }
                };
            }

            var json = payload.ToJsonString();
            return await PostWithJsonAsync(phoneNumber, json);
        }

        private async Task<string> PostWithJsonAsync(string phoneNumber, string bodyJson)
        {
            var token = _config["WhatsApp:AccessToken"]
                ?? throw new InvalidOperationException("WhatsApp:AccessToken is not configured.");
            var phoneNumberId = _config["WhatsApp:PhoneNumberId"]
                ?? throw new InvalidOperationException("WhatsApp:PhoneNumberId is not configured.");
            var pluginId = _config["WhatsApp:PluginId"]
                ?? throw new InvalidOperationException("WhatsApp:PluginId is not configured.");

            var url = $"https://api.chakrahq.com/v1/ext/plugin/whatsapp/{pluginId}/api/v22.0/{phoneNumberId}/messages";
            var request = new HttpRequestMessage(HttpMethod.Post, url);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            request.Content = new StringContent(bodyJson, Encoding.UTF8, "application/json");

            var response = await _httpClient.SendAsync(request);
            var json = await response.Content.ReadAsStringAsync();

            Console.WriteLine($"[WhatsApp] Response [{response.StatusCode}]: {json}");

            if (!response.IsSuccessStatusCode)
                throw new Exception($"WhatsApp API error [{response.StatusCode}]: {json}");

            return ParseMessageId(json);
        }

        private async Task<string> PostAndGetMessageIdAsync(string phoneNumber, object payload)
        {
            var token = _config["WhatsApp:AccessToken"]
                ?? throw new InvalidOperationException("WhatsApp:AccessToken is not configured.");
            var phoneNumberId = _config["WhatsApp:PhoneNumberId"]
                ?? throw new InvalidOperationException("WhatsApp:PhoneNumberId is not configured.");
            var pluginId = _config["WhatsApp:PluginId"]
                ?? throw new InvalidOperationException("WhatsApp:PluginId is not configured.");

            var url = $"https://api.chakrahq.com/v1/ext/plugin/whatsapp/{pluginId}/api/v22.0/{phoneNumberId}/messages";

            var bodyJson = JsonSerializer.Serialize(payload);
            Console.WriteLine($"[WhatsApp] URL: {url}");
            Console.WriteLine($"[WhatsApp] Payload: {bodyJson}");

            var request = new HttpRequestMessage(HttpMethod.Post, url);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            request.Content = new StringContent(bodyJson, Encoding.UTF8, "application/json");

            var response = await _httpClient.SendAsync(request);
            var json = await response.Content.ReadAsStringAsync();

            Console.WriteLine($"[WhatsApp] Response [{response.StatusCode}]: {json}");

            if (!response.IsSuccessStatusCode)
                throw new Exception($"WhatsApp API error [{response.StatusCode}]: {json}");

            return ParseMessageId(json);
        }

        private static string ParseMessageId(string json)
        {
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;

            if (root.TryGetProperty("_data", out var data) && data.TryGetProperty("whatsappMessageId", out var waMsgId))
                return waMsgId.GetString() ?? string.Empty;

            if (root.TryGetProperty("messages", out var messages) && messages.GetArrayLength() > 0)
                return messages[0].GetProperty("id").GetString() ?? string.Empty;

            return string.Empty;
        }
    }
}

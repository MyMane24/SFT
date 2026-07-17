using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Options;
using MyMane.API.Models;
using Newtonsoft.Json.Linq;
using Razorpay.Api;

namespace MyMane.API.Services;

public sealed class RazorpayService
{
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        WriteIndented = true,
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    private readonly RazorpayClient client;

    public RazorpayService(IOptions<RazorpaySettings> settings)
    {
        var s = settings.Value;
        client = new RazorpayClient(s.KeyId, s.KeySecret);
    }

    public async Task<RazorpayPaymentLinkResult> CreatePaymentLinkAsync(int amountPaise, string description, string customerName, string? customerMobile, string? customerEmail, int expireByDays = 7, string? callbackUrl = null, CancellationToken ct = default)
    {
        var customer = new Dictionary<string, object>
        {
            { "name", customerName }
        };

        var contact = FormatContactForRazorpay(customerMobile);
        if (contact is not null)
        {
            customer["contact"] = contact;
        }

        if (!string.IsNullOrWhiteSpace(customerEmail) && customerEmail.Contains('@'))
        {
            customer["email"] = customerEmail;
        }

        var expireBy = DateTimeOffset.UtcNow.AddDays(expireByDays).ToUnixTimeSeconds();

        var options = new Dictionary<string, object>
        {
            { "amount", amountPaise },
            { "currency", "INR" },
            { "description", description },
            { "customer", customer },
            { "expire_by", expireBy },
            { "notify", new Dictionary<string, object>
                {
                    { "sms", true },
                    { "email", true }
                }
            },
            { "reminder_enable", true }
        };

        if (!string.IsNullOrWhiteSpace(callbackUrl))
        {
            options["callback_url"] = callbackUrl;
            options["callback_method"] = "get";
        }

        var payloadJson = JsonSerializer.Serialize(options, JsonOpts);
        Console.WriteLine($"[RazorpayService] >>> PAYMENT LINK REQUEST PAYLOAD <<<\n{payloadJson}");

        PaymentLink paymentLink;
        try
        {
            paymentLink = await Task.Run(() => client.PaymentLink.Create(options), ct);
        }
        catch (Razorpay.Api.Errors.BaseError ex)
        {
            Console.WriteLine($"[RazorpayService] === RAZORPAY API ERROR ===");
            Console.WriteLine($"  HTTP Status:  {ex.HttpStatusCode}");
            Console.WriteLine($"  Error Code:   {ex.ErrorCode}");
            Console.WriteLine($"  Description:  {ex.Message}");
            Console.WriteLine($"  Full Exception:\n{ex}");
            throw;
        }

        Console.WriteLine($"[RazorpayService] <<< RAZORPAY API RESPONSE >>>");
        Console.WriteLine($"  paymentLink type:     {paymentLink?.GetType().FullName ?? "NULL"}");
        Console.WriteLine($"  paymentLink is null:  {paymentLink is null}");
        Console.WriteLine($"  Attributes type:      {paymentLink?.Attributes?.GetType().FullName ?? "NULL"}");
        Console.WriteLine($"  Attributes is null:   {paymentLink?.Attributes is null}");

        if (paymentLink?.Attributes is JObject jObj)
        {
            Console.WriteLine($"  Attributes count: {jObj.Count}");
            Console.WriteLine($"  Attributes JSON:\n{jObj}");
            foreach (var prop in jObj.Properties())
            {
                Console.WriteLine($"  {prop.Name}: {prop.Value}");
            }
        }

        var result = new RazorpayPaymentLinkResult
        {
            Id = paymentLink["id"].ToString(),
            Url = paymentLink["short_url"].ToString(),
            Amount = Convert.ToInt32(paymentLink["amount"]),
            Status = paymentLink["status"].ToString()
        };

        if (paymentLink["qr_code"] != null)
        {
            result.QrCodeUrl = paymentLink["qr_code"].ToString();
        }

        return result;
    }

    public async Task<RazorpayPaymentLinkResult> FetchPaymentLinkAsync(string paymentLinkId, CancellationToken ct = default)
    {
        var paymentLink = await Task.Run(() => client.PaymentLink.Fetch(paymentLinkId), ct);

        if (paymentLink?["id"] is null)
        {
            throw new InvalidOperationException($"Razorpay returned null or invalid response for Payment Link {paymentLinkId}");
        }

        var result = new RazorpayPaymentLinkResult
        {
            Id = paymentLink["id"].ToString(),
            Url = paymentLink["short_url"].ToString(),
            Amount = Convert.ToInt32(paymentLink["amount"]),
            Status = paymentLink["status"].ToString()
        };

        if (paymentLink["qr_code"] != null)
        {
            result.QrCodeUrl = paymentLink["qr_code"].ToString();
        }

        if (paymentLink.Attributes is JObject jObj && jObj["payments"] is JArray paymentsArr && paymentsArr.Count > 0)
        {
            var firstPayment = paymentsArr[0];
            var paymentId = firstPayment["id"]?.ToString();
            if (!string.IsNullOrEmpty(paymentId))
            {
                result.RazorpayPaymentId = paymentId;
            }

            // Razorpay race condition: top-level status may still be "created"
            // immediately after redirect, but payments[] is populated once captured.
            if (!result.Status.Equals("paid", StringComparison.OrdinalIgnoreCase))
            {
                Console.WriteLine($"[RazorpayService] FetchPaymentLink: status was '{result.Status}' but {paymentsArr.Count} payment(s) exist — overriding to 'paid'");
                result.Status = "paid";
            }

            Console.WriteLine($"[RazorpayService] FetchPaymentLink: status={result.Status}, payments count={paymentsArr.Count}, paymentId={paymentId}");
        }
        else
        {
            Console.WriteLine($"[RazorpayService] FetchPaymentLink: status={result.Status}, no payments array");
        }

        return result;
    }

    private static string? FormatContactForRazorpay(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return null;

        var digits = Regex.Replace(raw, @"\D", "");

        if (digits.Length == 12 && digits.StartsWith("91"))
            digits = digits[2..];
        else if (digits.Length == 13 && digits.StartsWith("91"))
            digits = digits[3..];

        if (digits.Length != 10)
            return null;

        return $"+91{digits}";
    }
}

public sealed class RazorpayPaymentLinkResult
{
    public string Id { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string? QrCodeUrl { get; set; }
    public int Amount { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? RazorpayPaymentId { get; set; }
}

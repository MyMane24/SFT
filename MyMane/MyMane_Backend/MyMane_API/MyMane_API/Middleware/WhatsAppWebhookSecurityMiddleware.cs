using MyMane_API.Services;
using System.Text;

namespace MyMane_API.Middleware
{
    public class WhatsAppWebhookSecurityMiddleware
    {
        private readonly RequestDelegate _next;

        public WhatsAppWebhookSecurityMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        public async Task InvokeAsync(
            HttpContext context,
            WhatsAppSignatureValidator validator)
        {
            if (context.Request.Path.StartsWithSegments("/api/whatsapp/webhook")
                && context.Request.Method == HttpMethods.Post)
            {
                context.Request.EnableBuffering();

                using var reader = new StreamReader(
                    context.Request.Body,
                    Encoding.UTF8,
                    leaveOpen: true);

                var body = await reader.ReadToEndAsync();
                context.Request.Body.Position = 0;

                var signature = context.Request.Headers["X-Hub-Signature-256"];

                // if (!validator.IsValid(signature, body))
                // {
                //     context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                //     await context.Response.WriteAsync("Invalid WhatsApp signature");
                //     return;
                // }
                // var signature = context.Request.Headers["X-Hub-Signature-256"];

                // if (!string.IsNullOrEmpty(signature))
                // {
                //     if (!validator.IsValid(signature, body))
                //     {
                //         context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                //         return;
                //     }
                // }
            }


            await _next(context);
        }
    }
}

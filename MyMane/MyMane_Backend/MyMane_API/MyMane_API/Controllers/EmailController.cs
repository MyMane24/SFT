using Microsoft.AspNetCore.Mvc;
using MyMane_API.Models.Request;
using MyMane_API.Services;

namespace MyMane_API.Controllers
{
    [Route("api/email")]
    [ApiController]
    public class EmailController : ControllerBase
    {
        private readonly EmailService _emailService;

        public EmailController(EmailService emailService)
        {
            _emailService = emailService;
        }

        [HttpPost("send")]
        public IActionResult SendEmail([FromBody] EmailRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.To))
            {
                return BadRequest(new { error = "Invalid email request!" });
            }

            string errorMessage;
            bool isSent = _emailService.SendEmail(request, out errorMessage);

            if (isSent)
                return Ok(new { message = "Email sent successfully!" });
            else
                return BadRequest(new { error = errorMessage });
        }
    }
}

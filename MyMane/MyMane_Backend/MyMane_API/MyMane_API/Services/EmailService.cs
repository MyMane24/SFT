using System.Net.Mail;
using System.Net;
using Google.Cloud.Storage.V1;
using Google.Apis.Auth.OAuth2;
using Microsoft.Extensions.Options;
using MyMane_API.Models.Request;
using MyMane_API.Models.Data;

namespace MyMane_API.Services
{
    public class EmailService
    {
        private readonly string _smtpServer = "smtp.gmail.com";
        private readonly int _smtpPort = 587;
        private readonly string _senderEmail;
        private readonly string _appPassword; // Use app password

        public EmailService(IOptions<EmailSettings> config)
        {
            var settings = config.Value;
            _senderEmail = settings.SenderEmail;
            _appPassword = settings.AppPassword;
        }

        public bool SendEmail(EmailRequest request, out string errorMessage)
        {
            try
            {
                SmtpClient smtp = new SmtpClient(_smtpServer, _smtpPort)
                {
                    Credentials = new NetworkCredential(_senderEmail, _appPassword),
                    EnableSsl = true
                };

                MailMessage mail = new MailMessage(_senderEmail, request.To)
                {
                    Subject = request.Subject,
                    Body = request.Message
                };

                smtp.Send(mail);
                errorMessage = string.Empty;
                return true;
            }
            catch (Exception ex)
            {
                errorMessage = ex.Message;
                return false;
            }
        }
    }
}

namespace MyMane.API.Models;

public class WhatsAppOTPSettings
{
    public string PhoneNumberId { get; set; } = string.Empty;
    public string AccessToken { get; set; } = string.Empty;
    public string TemplateName { get; set; } = string.Empty;
    public string ApiUrl { get; set; } = string.Empty;
    public string BusinessNumber { get; set; } = string.Empty;
}

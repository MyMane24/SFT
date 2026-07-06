namespace MyMane_API.Models
{
    public class WhatsAppMessage
    {
        public int Id { get; set; }
        public string Phone_Number { get; set; } = string.Empty;
        public int? User_Id { get; set; }
        public int? Property_Id { get; set; }
        public string Direction { get; set; } = string.Empty;
        public string Message_Type { get; set; } = string.Empty;
        public string Message_Body { get; set; } = string.Empty;
        public string Wa_Message_Id { get; set; } = string.Empty;
        public bool Is_Read { get; set; }
        public DateTime Created_At { get; set; }
    }

}

namespace MyMane_API.Models.Data
{
    public class NotificationDTO
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Message { get; set; }
        public string Type { get; set; } = string.Empty;
        public int? Reference_Id { get; set; }
        public bool Is_Read { get; set; }
        public DateTime Created_At { get; set; }
        public string TimeAgo { get; set; } = string.Empty;
    }
}

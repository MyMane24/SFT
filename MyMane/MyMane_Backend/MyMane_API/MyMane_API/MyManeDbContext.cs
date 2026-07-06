using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using MyMane_API.Models;

namespace MyMane_API
{
    public class MyManeDbContext : DbContext
    {
        public MyManeDbContext(DbContextOptions<MyManeDbContext> options) : base(options) { }

        public DbSet<Users> Users { get; set; }
        public DbSet<PropertyType> Property_Types { get; set; }
        public DbSet<ListingType> Listing_Types { get; set; }
        public DbSet<Property> Properties { get; set; }
        public DbSet<PropertyDraft> Property_Drafts { get; set; }

        public DbSet<Locations> Locations { get; set; }

        public DbSet<HouseFlatDetail> House_Flat_Details { get; set; }
        public DbSet<ShopDetail> Shop_Details { get; set; }
        public DbSet<CommercialLandDetail> Commercial_Land_Details { get; set; }
        public DbSet<PgDetail> Pg_Details { get; set; }

        public DbSet<PropertyPricing> Property_Pricing { get; set; }
        public DbSet<Amenity> Amenities { get; set; }
        public DbSet<PropertyAmenity> Property_Amenities { get; set; }

        public DbSet<Preference> Preferences { get; set; }
        public DbSet<PropertyPreference> Property_Preferences { get; set; }

        public DbSet<Blog> Blogs { get; set; }
        public DbSet<BlogImage> Blog_Images { get; set; }
        public DbSet<Project> Projects { get; set; }
        public DbSet<ProjectDetail> Project_Details { get; set; }
        public DbSet<ProjectAmenity> Project_Amenities { get; set; }

        public DbSet<Media> Media { get; set; }
        public DbSet<Review> Reviews { get; set; }
        public DbSet<SavedItem> Saved_Items { get; set; }

        public DbSet<GMaps> GMaps { get; set; }

        public DbSet<WhatsAppMessage> WhatsApp_Messages { get; set; }

        public DbSet<Notification> Notifications { get; set; }

        public DbSet<UserRefreshToken> UserRefreshTokens { get; set; }
        public DbSet<ActivityLog> Activity_Logs { get; set; }

        public DbSet<PropertyRequirement> Property_Requirements { get; set; }

        public DbSet<WhatsAppConversationState> WhatsApp_Conversation_States { get; set; }
        public DbSet<Visit> Visits { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<Users>()
           .Property(u => u.Role)
           .HasConversion(new ValueConverter<UserRole, string>(
               v => v.ToString(),
               v => ParseUserRole(v)
           ));

            base.OnModelCreating(modelBuilder);
            modelBuilder.Entity<PropertyType>()
                .Property(p => p.Name)
                .HasConversion<string>();

            modelBuilder.Entity<ListingType>()
                .Property(p => p.Name)
                .HasConversion<string>();

            modelBuilder.Entity<Media>()
                .Property(p => p.Media_Type)
                .HasConversion<string>();

            modelBuilder.Entity<Notification>()
                .Property(n => n.Type)
                .HasConversion<string>();

            modelBuilder.Entity<PropertyAmenity>()
                .HasKey(pa => new { pa.Property_Id, pa.Amenity_Id });

            modelBuilder.Entity<PropertyAmenity>()
                .HasOne(pa => pa.Property)
                .WithMany(p => p.PropertyAmenities)
                .HasForeignKey(pa => pa.Property_Id);

            modelBuilder.Entity<PropertyAmenity>()
                .HasOne(pa => pa.Amenity)
                .WithMany(a => a.PropertyAmenities)
                .HasForeignKey(pa => pa.Amenity_Id);

            modelBuilder.Entity<PgDetail>()
                .Property(p => p.Type)
                 .HasConversion<string>()
                  .HasMaxLength(20);

            modelBuilder.Entity<Preference>()
                .Property(p => p.Category)
                .HasConversion<string>();

            modelBuilder.Entity<PropertyPreference>()
                .HasKey(pp => new { pp.Property_Id, pp.PreferenceId });

            modelBuilder.Entity<PropertyPreference>()
                .HasOne(pp => pp.Property)
                .WithMany(p => p.PropertyPreferences)
                .HasForeignKey(pp => pp.Property_Id);

            modelBuilder.Entity<PropertyPreference>()
                .HasOne(pp => pp.Preference)
                .WithMany(p => p.PropertyPreferences)
                .HasForeignKey(pp => pp.PreferenceId);

            modelBuilder.Entity<ProjectAmenity>()
                .HasKey(pa => new { pa.Project_Id, pa.Amenity_Id });

            modelBuilder.Entity<SavedItem>()
                .HasKey(si => si.Id);
            modelBuilder.Entity<SavedItem>()
                .HasIndex(si => new { si.User_Id, si.Property_Id })
                .IsUnique();

            modelBuilder.Entity<PropertyPricing>()
                .HasOne(p => p.Property)
                .WithOne()
                .HasForeignKey<PropertyPricing>(p => p.Property_Id);

            modelBuilder.Entity<ProjectDetail>()
                .HasOne(p => p.Project)
            .WithOne()
                .HasForeignKey<ProjectDetail>(p => p.Project_Id);

            // Default values
            modelBuilder.Entity<Users>()
                .Property(u => u.Created_At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<Review>()
                .Property(r => r.Created_At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<SavedItem>()
                .Property(r => r.Saved_At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<Media>()
                .Property(m => m.Uploaded_At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<Notification>()
                .Property(n => n.Created_At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<ActivityLog>()
                .ToTable("activity_logs");
            modelBuilder.Entity<ActivityLog>()
                .Property(a => a.Id)
                .HasColumnName("id");
            modelBuilder.Entity<ActivityLog>()
                .Property(a => a.Type)
                .HasColumnName("type");
            modelBuilder.Entity<ActivityLog>()
                .Property(a => a.Message)
                .HasColumnName("message");
            modelBuilder.Entity<ActivityLog>()
                .Property(a => a.User_Id)
                .HasColumnName("user_id");
            modelBuilder.Entity<ActivityLog>()
                .Property(a => a.Property_Id)
                .HasColumnName("property_id");
            modelBuilder.Entity<ActivityLog>()
                .Property(a => a.Phone_Number)
                .HasColumnName("phone_number");
            modelBuilder.Entity<ActivityLog>()
                .Property(a => a.Is_Read)
                .HasColumnName("is_read");
            modelBuilder.Entity<ActivityLog>()
                .Property(a => a.Created_At)
                .HasColumnName("created_at");

            modelBuilder.Entity<ActivityLog>()
                .Property(a => a.Created_At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");
            modelBuilder.Entity<ActivityLog>()
                .Property(a => a.Is_Read)
                .HasDefaultValue(false);

            // WhatsApp conversation state — unique per phone number
            modelBuilder.Entity<WhatsAppConversationState>()
                .HasIndex(s => s.Phone)
                .IsUnique();

            modelBuilder.Entity<Visit>()
                .ToTable("visits");
            modelBuilder.Entity<Visit>()
                .Property(a => a.Id)
                .HasColumnName("id");
            modelBuilder.Entity<Visit>()
                .Property(a => a.Page_Url)
                .HasColumnName("page_url");
            modelBuilder.Entity<Visit>()
                .Property(a => a.Ip_Address)
                .HasColumnName("ip_address");
            modelBuilder.Entity<Visit>()
                .Property(a => a.User_Id)
                .HasColumnName("user_id");
            modelBuilder.Entity<Visit>()
                .Property(a => a.Visited_At)
                .HasColumnName("visited_at");
            modelBuilder.Entity<Visit>()
                .Property(a => a.Visited_At)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            ApplyLowercaseTableNames(modelBuilder);
        }

        private static void ApplyLowercaseTableNames(ModelBuilder modelBuilder)
        {
            foreach (var entityType in modelBuilder.Model.GetEntityTypes())
            {
                var tableName = entityType.GetTableName();
                if (!string.IsNullOrWhiteSpace(tableName))
                {
                    entityType.SetTableName(tableName.ToLowerInvariant());
                }
            }
        }

        private static UserRole ParseUserRole(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return UserRole.user;
            return Enum.TryParse<UserRole>(value, true, out var role)
                ? role
                : UserRole.user;
        }
    }
}

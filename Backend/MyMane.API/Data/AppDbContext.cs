using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using MyMane.API.Models;

namespace MyMane.API.Data;

public sealed class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // ─── CRM entities ────────────────────────────────────────────────
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Lead> Leads => Set<Lead>();
    public DbSet<Property> Properties => Set<Property>();
    public DbSet<SiteVisit> SiteVisits => Set<SiteVisit>();
    public DbSet<SiteVisitProperty> SiteVisitProperties => Set<SiteVisitProperty>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<ActivityLog> ActivityLogs => Set<ActivityLog>();
    public DbSet<PropertyEvaluation> PropertyEvaluations => Set<PropertyEvaluation>();
    public DbSet<DocumentSubmission> DocumentSubmissions => Set<DocumentSubmission>();
    public DbSet<Escalation> Escalations => Set<Escalation>();

    public DbSet<InventoryUnit> InventoryUnits => Set<InventoryUnit>();

    // ─── Legacy / public-site entities ───────────────────────────────
    public DbSet<PublicPropertyType> PublicPropertyTypes => Set<PublicPropertyType>();
    public DbSet<PublicListingType> PublicListingTypes => Set<PublicListingType>();
    public DbSet<Location> Locations => Set<Location>();
    public DbSet<HouseFlatDetail> HouseFlatDetails => Set<HouseFlatDetail>();
    public DbSet<ShopDetail> ShopDetails => Set<ShopDetail>();
    public DbSet<CommercialLandDetail> CommercialLandDetails => Set<CommercialLandDetail>();
    public DbSet<PgDetail> PgDetails => Set<PgDetail>();
    public DbSet<PublicPropertyPricing> PublicPropertyPricings => Set<PublicPropertyPricing>();
    public DbSet<Amenity> Amenities => Set<Amenity>();
    public DbSet<PropertyAmenity> PropertyAmenities => Set<PropertyAmenity>();
    public DbSet<Preference> Preferences => Set<Preference>();
    public DbSet<PropertyPreference> PropertyPreferences => Set<PropertyPreference>();
    public DbSet<Blog> Blogs => Set<Blog>();
    public DbSet<BlogImage> BlogImages => Set<BlogImage>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<ProjectDetail> ProjectDetails => Set<ProjectDetail>();
    public DbSet<ProjectAmenity> ProjectAmenities => Set<ProjectAmenity>();
    public DbSet<Media> Media => Set<Media>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<SavedItem> SavedItems => Set<SavedItem>();
    public DbSet<GMaps> GMaps => Set<GMaps>();
    public DbSet<WhatsAppMessage> WhatsAppMessages => Set<WhatsAppMessage>();
    public DbSet<WhatsAppConversationState> WhatsAppConversationStates => Set<WhatsAppConversationState>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<UserRefreshToken> UserRefreshTokens => Set<UserRefreshToken>();
    public DbSet<LegacyActivityLog> LegacyActivityLogs => Set<LegacyActivityLog>();
    public DbSet<PropertyRequirement> PropertyRequirements => Set<PropertyRequirement>();
    public DbSet<Visit> Visits => Set<Visit>();
    public DbSet<PropertyDraft> PropertyDrafts => Set<PropertyDraft>();
    public DbSet<LeadDraft> LeadDrafts => Set<LeadDraft>();
    public DbSet<FollowUp> FollowUps => Set<FollowUp>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ─── CRM entity configuration ────────────────────────────────
        modelBuilder.Entity<Role>()
            .HasIndex(r => r.Name)
            .IsUnique();

        modelBuilder.Entity<AppUser>()
            .HasIndex(u => u.MobileNumber)
            .IsUnique()
            .HasFilter("\"MobileNumber\" IS NOT NULL");

        modelBuilder.Entity<AppUser>()
            .HasIndex(u => u.Email)
            .IsUnique()
            .HasFilter("\"Email\" IS NOT NULL");

        modelBuilder.Entity<AppUser>()
            .HasOne(u => u.Role)
            .WithMany(r => r.Users)
            .HasForeignKey(u => u.RoleId);

        modelBuilder.Entity<Lead>()
            .HasIndex(l => l.MobileNumber);

        modelBuilder.Entity<Property>()
            .HasIndex(p => p.PropertyCode)
            .IsUnique();

        modelBuilder.Entity<SiteVisit>()
            .HasOne(v => v.Lead)
            .WithMany(l => l.SiteVisits)
            .HasForeignKey(v => v.LeadId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<SiteVisit>()
            .HasOne(v => v.FieldAssociate)
            .WithMany()
            .HasForeignKey(v => v.FieldAssociateId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<SiteVisit>()
            .HasOne(v => v.AssignedBy)
            .WithMany()
            .HasForeignKey(v => v.AssignedById)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<SiteVisitProperty>()
            .HasKey(svp => new { svp.SiteVisitId, svp.PropertyId });

        modelBuilder.Entity<SiteVisitProperty>()
            .HasOne(svp => svp.SiteVisit)
            .WithMany(v => v.SiteVisitProperties)
            .HasForeignKey(svp => svp.SiteVisitId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<SiteVisitProperty>()
            .HasOne(svp => svp.Property)
            .WithMany(p => p.SiteVisitProperties)
            .HasForeignKey(svp => svp.PropertyId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Payment>()
            .HasOne(p => p.Lead)
            .WithMany(l => l.Payments)
            .HasForeignKey(p => p.LeadId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Property>()
            .HasOne(p => p.VerifiedBy)
            .WithMany()
            .HasForeignKey(p => p.VerifiedById)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<PropertyEvaluation>()
            .HasOne(e => e.Property)
            .WithMany(p => p.Evaluations)
            .HasForeignKey(e => e.PropertyId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<PropertyEvaluation>()
            .HasOne(e => e.EvaluatedBy)
            .WithMany()
            .HasForeignKey(e => e.EvaluatedById)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<PropertyEvaluation>()
            .HasOne(e => e.ReviewedBy)
            .WithMany()
            .HasForeignKey(e => e.ReviewedById)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<DocumentSubmission>()
            .HasOne(d => d.Property)
            .WithOne(p => p.DocumentSubmission)
            .HasForeignKey<DocumentSubmission>(d => d.PropertyId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<DocumentSubmission>()
            .HasOne(d => d.CollectedBy)
            .WithMany()
            .HasForeignKey(d => d.CollectedById)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<DocumentSubmission>()
            .HasOne(d => d.VerifiedBy)
            .WithMany()
            .HasForeignKey(d => d.VerifiedById)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<Escalation>()
            .HasOne(e => e.RaisedBy)
            .WithMany()
            .HasForeignKey(e => e.RaisedById)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Escalation>()
            .HasOne(e => e.AssignedTo)
            .WithMany()
            .HasForeignKey(e => e.AssignedToId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<FollowUp>()
            .HasOne(f => f.Lead)
            .WithMany(l => l.FollowUps)
            .HasForeignKey(f => f.LeadId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<FollowUp>()
            .HasOne(f => f.ScheduledByUser)
            .WithMany()
            .HasForeignKey(f => f.ScheduledByUserId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<FollowUp>()
            .HasIndex(f => new { f.LeadId, f.Outcome });

        modelBuilder.Entity<ActivityLog>()
            .HasOne(a => a.User)
            .WithMany()
            .HasForeignKey(a => a.UserId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<ActivityLog>()
            .HasIndex(a => a.LeadId);

        // ─── Legacy / public entity configuration ────────────────────
        modelBuilder.Entity<PublicPropertyType>()
            .Property(p => p.Name)
            .HasConversion<string>();

        modelBuilder.Entity<PublicListingType>()
            .Property(p => p.Name)
            .HasConversion<string>();

        modelBuilder.Entity<PgDetail>()
            .Property(p => p.Category)
            .HasConversion<string>()
            .HasMaxLength(20);

        modelBuilder.Entity<Preference>()
            .Property(p => p.Category)
            .HasConversion<string>();

        modelBuilder.Entity<Project>()
            .Property(p => p.Type)
            .HasConversion<string>();

        modelBuilder.Entity<Media>()
            .Property(m => m.MediaType);

        modelBuilder.Entity<Notification>()
            .Property(n => n.Type)
            .HasConversion<string>();

        modelBuilder.Entity<PropertyAmenity>()
            .HasKey(pa => new { pa.PropertyId, pa.AmenityId });

        modelBuilder.Entity<PropertyAmenity>()
            .HasOne(pa => pa.Property)
            .WithMany(p => p.PropertyAmenities)
            .HasForeignKey(pa => pa.PropertyId);

        modelBuilder.Entity<PropertyAmenity>()
            .HasOne(pa => pa.Amenity)
            .WithMany(a => a.PropertyAmenities)
            .HasForeignKey(pa => pa.AmenityId);

        modelBuilder.Entity<PropertyPreference>()
            .HasKey(pp => new { pp.PropertyId, pp.PreferenceId });

        modelBuilder.Entity<PropertyPreference>()
            .HasOne(pp => pp.Property)
            .WithMany(p => p.PropertyPreferences)
            .HasForeignKey(pp => pp.PropertyId);

        modelBuilder.Entity<PropertyPreference>()
            .HasOne(pp => pp.Preference)
            .WithMany(p => p.PropertyPreferences)
            .HasForeignKey(pp => pp.PreferenceId);

        modelBuilder.Entity<ProjectAmenity>()
            .HasKey(pa => new { pa.ProjectId, pa.AmenityId });

        modelBuilder.Entity<SavedItem>()
            .HasIndex(si => new { si.UserId, si.PropertyId })
            .IsUnique();

        modelBuilder.Entity<PublicPropertyPricing>()
            .HasOne(p => p.Property)
            .WithOne()
            .HasForeignKey<PublicPropertyPricing>(p => p.PropertyId);

        modelBuilder.Entity<ProjectDetail>()
            .HasOne(p => p.Project)
            .WithOne()
            .HasForeignKey<ProjectDetail>(p => p.ProjectId);

        modelBuilder.Entity<WhatsAppConversationState>()
            .HasIndex(s => s.Phone)
            .IsUnique();

        // ─── Global UTC converter for all DateTime properties ─────────
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            foreach (var property in entityType.GetProperties())
            {
                if (property.ClrType == typeof(DateTime))
                {
                    property.SetValueConverter(new ValueConverter<DateTime, DateTime>(
                        v => v.Kind == DateTimeKind.Unspecified
                            ? DateTime.SpecifyKind(v, DateTimeKind.Utc)
                            : v.ToUniversalTime(),
                        v => DateTime.SpecifyKind(v, DateTimeKind.Utc)));
                }

                if (property.ClrType == typeof(DateTime?))
                {
                    property.SetValueConverter(new ValueConverter<DateTime?, DateTime?>(
                        v => v.HasValue
                            ? (v.Value.Kind == DateTimeKind.Unspecified
                                ? DateTime.SpecifyKind(v.Value, DateTimeKind.Utc)
                                : v.Value.ToUniversalTime())
                            : v,
                        v => v.HasValue
                            ? DateTime.SpecifyKind(v.Value, DateTimeKind.Utc)
                            : v));
                }
            }
        }
    }
}

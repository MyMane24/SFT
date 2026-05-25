using Microsoft.EntityFrameworkCore;
using MyMane.API.Models;

namespace MyMane.API.Data;

public sealed class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Role> Roles => Set<Role>();
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Lead> Leads => Set<Lead>();
    public DbSet<Property> Properties => Set<Property>();
    public DbSet<SiteVisit> SiteVisits => Set<SiteVisit>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<ActivityLog> ActivityLogs => Set<ActivityLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Role>()
            .HasIndex(role => role.Name)
            .IsUnique();

        modelBuilder.Entity<AppUser>()
            .HasIndex(user => user.MobileNumber)
            .IsUnique();

        modelBuilder.Entity<Lead>()
            .HasIndex(lead => lead.MobileNumber)
            .IsUnique(false);

        modelBuilder.Entity<Property>()
            .HasIndex(property => property.PropertyCode)
            .IsUnique();

        modelBuilder.Entity<SiteVisit>()
            .HasOne(visit => visit.Property)
            .WithMany(property => property.SiteVisits)
            .HasForeignKey(visit => visit.PropertyId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<SiteVisit>()
            .HasOne(visit => visit.Lead)
            .WithMany(lead => lead.SiteVisits)
            .HasForeignKey(visit => visit.LeadId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<Payment>()
            .HasOne(payment => payment.Lead)
            .WithMany(lead => lead.Payments)
            .HasForeignKey(payment => payment.LeadId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Property>()
            .HasOne(p => p.VerifiedBy)
            .WithMany()
            .HasForeignKey(p => p.VerifiedById)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
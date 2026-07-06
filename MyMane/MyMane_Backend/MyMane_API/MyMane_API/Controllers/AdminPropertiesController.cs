using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Contracts;
using MyMane_API.Models;
using MyMane_API.Models.Admin;
using MyMane_API.Services; // Ensure this namespace is included for INotificationService

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/admin/properties")]
    [Authorize(Roles = "admin")]
    public class AdminPropertiesController : ControllerBase
    {
        public class RejectPropertyRequest
        {
            public string? Reason { get; set; }
        }

        private readonly IRepository<Property> _propertyRepo;
        private readonly IRepository<Users> _userRepo;
        private readonly INotificationService _notifyService; // 1. Add Service Field
        private readonly MyManeDbContext _context;

        // 2. Inject Service in Constructor
        public AdminPropertiesController(
            IRepository<Property> propertyRepo,
            IRepository<Users> userRepo,
            INotificationService notifyService,
            MyManeDbContext context)
        {
            _propertyRepo = propertyRepo;
            _userRepo = userRepo;
            _notifyService = notifyService;
            _context = context;
        }

        // ======================================
        // 1. LIST PROPERTIES (with status filter)
        // ======================================
        [HttpGet]
        public async Task<IActionResult> GetProperties(
            [FromQuery] PropertyStatus? status = null
        )
        {
            var properties = await _propertyRepo.GetAllWithLookupsAsync();

            if (status.HasValue)
            {
                properties = properties
                    .Where(p => p.Status == status.Value)
                    .ToList();
            }

            var result = properties.Select(p => new AdminPropertyList
            {
                Id = p.Id,
                OwnerId = p.Owner_Id,
                PropertyType = p.PropertyType != null ? p.PropertyType.Name.ToString() : "Unknown",
                ListingType = p.ListingType != null ? p.ListingType.Name.ToString() : "Unknown",
                Status = p.Status,
                IsFeatured = p.Is_Featured,
                CreatedAt = p.Created_At
            });

            return Ok(result);
        }

        // ======================================
        // 2. APPROVE PROPERTY
        // ======================================
        [HttpPut("{id}/approve")]
        public async Task<IActionResult> ApproveProperty(int id)
        {
            var property = await _propertyRepo.GetByIdAsync(id);
            if (property == null)
                return NotFound("Property not found");

            if (property.Status == PropertyStatus.Approved)
                return BadRequest("Property is already approved");

            property.Status = PropertyStatus.Approved;
            await _propertyRepo.UpdateAsync(property);

            // Promote user to owner if they're not already
            if (property.Owner_Id.HasValue)
            {
                var owner = await _userRepo.GetByIdAsync(property.Owner_Id.Value);
                if (owner != null && owner.Role == UserRole.user)
                {
                    owner.Role = UserRole.owner;
                    await _userRepo.UpdateAsync(owner);
                }

                // 3. TRIGGER SUCCESS NOTIFICATION
                await _notifyService.AddNotificationAsync(
                    property.Owner_Id.Value,
                    "Property Approved! 🎉",
                    "Your property listing has been approved and is now live for users to see.",
                    NotificationType.Success,
                    property.Id
                );
            }

            return Ok(new { message = "Property approved successfully" });
        }

        // ======================================
        // 3. REJECT PROPERTY
        // ======================================
        [HttpPut("{id}/reject")]
        public async Task<IActionResult> RejectProperty(int id, [FromBody] RejectPropertyRequest? request)
        {
            var property = await _propertyRepo.GetByIdAsync(id);
            if (property == null)
                return NotFound("Property not found");

            if (property.Status == PropertyStatus.Rejected)
                return BadRequest("Property is already rejected");

            var wasApproved = property.Status == PropertyStatus.Approved;
            property.Status = PropertyStatus.Rejected;
            await _propertyRepo.UpdateAsync(property);

            if (wasApproved)
            {
                await RemoveSavedItemsForProperty(id);
            }

            // 4. TRIGGER ALERT NOTIFICATION
            if (property.Owner_Id.HasValue)
            {
                var reason = request?.Reason?.Trim();
                var message = string.IsNullOrWhiteSpace(reason)
                    ? "Your property listing was rejected. Please contact support or check details."
                    : $"Your property listing was rejected. Reason: {reason}";

                await _notifyService.AddNotificationAsync(
                    property.Owner_Id.Value,
                    "Property Rejected ⚠️",
                    message,
                    NotificationType.Alert,
                    property.Id
                );
            }

            return Ok(new { message = "Property rejected successfully" });
        }

        // ======================================
        // 4. MARK PROPERTY AS SOLD
        // ======================================
        // ======================================
        // 5. TOGGLE FEATURED PROPERTY
        // ======================================
        [HttpPut("{id}/featured")]
        public async Task<IActionResult> ToggleFeatured(int id)
        {
            var property = await _propertyRepo.GetByIdAsync(id);
            if (property == null)
                return NotFound("Property not found");

            property.Is_Featured = !property.Is_Featured;
            await _propertyRepo.UpdateAsync(property);

            var status = property.Is_Featured ? "added to" : "removed from";
            return Ok(new { message = $"Property {status} featured listings", isFeatured = property.Is_Featured });
        }

        // ======================================
        // 6. GET FEATURED PROPERTIES (for admin)
        // ======================================
        [HttpGet("featured")]
        public async Task<IActionResult> GetFeaturedProperties()
        {
            var properties = await _propertyRepo.GetAllWithLookupsAsync();
            var featured = properties.Where(p => p.Is_Featured).ToList();

            var result = featured.Select(p => new AdminPropertyList
            {
                Id = p.Id,
                OwnerId = p.Owner_Id,
                PropertyType = p.PropertyType?.Name.ToString() ?? "Unknown",
                ListingType = p.ListingType?.Name.ToString() ?? "Unknown",
                Status = p.Status,
                IsFeatured = p.Is_Featured,
                CreatedAt = p.Created_At
            });

            return Ok(result);
        }

        [HttpPut("{id}/sold")]
        public async Task<IActionResult> MarkPropertySold(int id)
        {
            var property = await _propertyRepo.GetByIdAsync(id);
            if (property == null)
                return NotFound("Property not found");

            if (property.Status == PropertyStatus.Sold)
                return BadRequest("Property is already marked as sold");

            if (property.Status != PropertyStatus.Approved)
                return BadRequest("Only approved properties can be marked as sold");

            property.Status = PropertyStatus.Sold;
            await _propertyRepo.UpdateAsync(property);

            await RemoveSavedItemsForProperty(id);

            if (property.Owner_Id.HasValue)
            {
                await _notifyService.AddNotificationAsync(
                    property.Owner_Id.Value,
                    "Property Marked as Sold ✅",
                    "Your property listing has been marked as sold and removed from public listings.",
                    NotificationType.Info,
                    property.Id
                );
            }

            return Ok(new { message = "Property marked as sold successfully" });
        }

        private async Task RemoveSavedItemsForProperty(int propertyId)
        {
            var items = await _context.Saved_Items
                .Where(si => si.Property_Id == propertyId)
                .ToListAsync();
            if (items.Count == 0)
                return;
            _context.Saved_Items.RemoveRange(items);
            await _context.SaveChangesAsync();
        }
    }
}








using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Models;
using MyMane_API.Models.Data;
using MyMane_API.Services;
using System.Text.Json;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/drafts")]
    public class DraftsController : ControllerBase
    {
        private readonly MyManeDbContext _context;
        private readonly JsonSerializerOptions _jsonOptions =
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
        private readonly IActivityLogger _activityLogger;

        public DraftsController(MyManeDbContext context, IActivityLogger activityLogger)
        {
            _context = context;
            _activityLogger = activityLogger;
        }

        // ==============================
        // 1. CREATE / UPDATE DRAFT
        // ==============================
        [HttpPost("save")]
        public async Task<IActionResult> SaveDraft([FromBody] DraftRequestDto request)
        {
            if (request == null || request.Data == null)
                return BadRequest("Invalid draft payload");

            PropertyDraft draft;
            var isNewDraft = false;

            if (request.DraftId.HasValue && request.DraftId > 0)
            {
                draft = await _context.Property_Drafts.FindAsync(request.DraftId.Value) ?? null!;
                if (draft == null)
                    return NotFound("Draft not found");

                // --- CRITICAL SECURITY FIX: Verify Ownership ---
                // Prevent User B from overwriting User A's draft
                if (draft.Owner_Id != request.OwnerId)
                {
                    return StatusCode(403, "You do not have permission to modify this draft.");
                }
                // -----------------------------------------------
            }
            else
            {
                draft = new PropertyDraft
                {
                    Owner_Id = request.OwnerId
                };
                _context.Property_Drafts.Add(draft);
                isNewDraft = true;
            }

            draft.Current_Step = request.CurrentStep;
            draft.Property_Type_Name = request.Data.PropertyTypeName;   // string
            draft.Listing_Type_Name = request.Data.ListingTypeName;     // string
            draft.Draft_Data = JsonSerializer.Serialize(request.Data);
            draft.Updated_At = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            try
            {
                if (isNewDraft)
                {
                    await _activityLogger.LogAsync("Draft", $"Property draft #{draft.Id} created", draft.Owner_Id, null);
                }
            }
            catch { }

            return Ok(new { draftId = draft.Id });
        }

        // ==============================
        // 2. LOAD DRAFT
        // ==============================
        [HttpGet("{id}")]
        public async Task<IActionResult> GetDraft(int id)
        {
            var draftEntity = await _context.Property_Drafts
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == id);

            if (draftEntity == null)
                return NotFound();

            object? data = null;
            if (!string.IsNullOrEmpty(draftEntity.Draft_Data))
            {
                data = JsonSerializer.Deserialize<object>(
                    draftEntity.Draft_Data,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
                );
            }

            var response = new
            {
                draftId = draftEntity.Id,
                ownerId = draftEntity.Owner_Id,
                currentStep = draftEntity.Current_Step,
                propertyTypeName = draftEntity.Property_Type_Name,
                listingTypeName = draftEntity.Listing_Type_Name,
                data = data
            };

            return Ok(response);
        }

        // ==============================
        // 3. Fetch USER DRAFTS
        // ==============================
        [HttpGet("user/{ownerId}")]
        public async Task<IActionResult> GetUserDrafts(int ownerId)
        {
            var drafts = await _context.Property_Drafts
                .AsNoTracking()
                .Where(x => x.Owner_Id == ownerId)
                .OrderByDescending(x => x.Updated_At)
                .Select(x => new
                {
                    x.Id,
                    PropertyType = x.Property_Type_Name,
                    ListingType = x.Listing_Type_Name,
                    CurrentStep = x.Current_Step,
                    UpdatedAt = x.Updated_At
                })
                .ToListAsync();

            return Ok(drafts);
        }

        // ==============================
        // 4. PUBLISH PROPERTY
        // ==============================
        [HttpPost("publish/{draftId:int}")]
        public async Task<IActionResult> Publish(int draftId)
        {
            var draft = await _context.Property_Drafts.FindAsync(draftId);
            if (draft == null) return NotFound("Draft not found");

            // You might want to add ownership check here too if needed
            // if (draft.Owner_Id != currentUserId) return Forbid(); 
            // (Requires passing userId in body or token)

            var propertyTypeEnum = Enum.Parse<PropertyTypeEnum>(draft.Property_Type_Name!, true);
            var listingTypeEnum = Enum.Parse<ListingTypeEnum>(draft.Listing_Type_Name!, true);

            var propertyType = await _context.Property_Types.FirstOrDefaultAsync(x => x.Name == propertyTypeEnum);
            var listingType = await _context.Listing_Types.FirstOrDefaultAsync(x => x.Name == listingTypeEnum);

            var data = JsonSerializer.Deserialize<PropertyDraftData>(draft.Draft_Data ?? string.Empty, _jsonOptions);
            if (data == null) return BadRequest("Invalid draft data");

            if (propertyType == null || listingType == null)
                return BadRequest("Invalid property/listing type");

            await using var tx = await _context.Database.BeginTransactionAsync();

            try
            {
                // A. Property
                var property = new Property
                {
                    Owner_Id = draft.Owner_Id,
                    Property_Type_Id = propertyType.Id,
                    Listing_Type_Id = listingType.Id,
                    Status = PropertyStatus.Pending,
                    Created_At = DateTime.UtcNow
                };
                _context.Properties.Add(property);
                await _context.SaveChangesAsync();

                // B. Pricing
                _context.Property_Pricing.Add(new PropertyPricing
                {
                    Property_Id = property.Id,
                    Rent = data.Rent,
                    Deposit = data.Deposit,
                    Sale_Price = data.SalePrice,
                    Lease_Amount = data.LeaseAmount,
                    Lease_Duration = data.LeaseDuration,
                    is_negotiable = data.IsNegotiable
                });

                // C. Location
                var location = new Locations
                {
                    Address_Line_1 = data.AddressLine1 ?? string.Empty,
                    Address_Line_2 = data.AddressLine2 ?? string.Empty,
                    City = data.City ?? string.Empty,
                    State = data.State ?? string.Empty,
                    Pin_Code = data.PinCode ?? string.Empty,
                    Country = data.Country ?? "India"
                };
                _context.Locations.Add(location);
                await _context.SaveChangesAsync();

                // D. Property-Specific Details
                switch (propertyTypeEnum)
                {
                    case PropertyTypeEnum.house:
                    case PropertyTypeEnum.flat:
                        _context.House_Flat_Details.Add(new HouseFlatDetail
                        {
                            Property_Id = property.Id,
                            Location_Id = location.Id,
                            Config = data.Config,
                            Bedrooms = data.Bedrooms,
                            Bathrooms = data.Bathrooms,
                            Built_Up_Area = data.Area,
                            Carpet_Area = data.CarpetArea,
                            Facing = data.Facing,
                            Floor = data.Floor,
                            Furnishing = data.Furnishing,
                            Lock_In_Period = data.LockInPeriod,
                            Water_Source = data.WaterSource,
                            Parking = data.Parking,
                            Title = data.Title,
                            Description = data.Description,
                            Available_From = data.AvailableFrom,
                            Year_Built = data.YearBuilt
                        });
                        break;

                    case PropertyTypeEnum.pg:
                        _context.Pg_Details.Add(new PgDetail
                        {
                            Property_Id = property.Id,
                            Location_Id = location.Id,
                            Type = data.PgType ?? default,
                            Rent_For_Type = data.RentForType,
                            Sharing_Types = data.SharingTypes,
                            Washroom_Type = data.WashroomType,
                            Food_Included = data.FoodIncluded,
                            Gate_Closing_Time = TimeSpan.TryParse(data.GateClosingTime, out var t) ? t : null,
                            Title = data.Title,
                            Description = data.Description,
                            Available_From = data.AvailableFrom
                        });
                        break;

                    case PropertyTypeEnum.shop:
                        _context.Shop_Details.Add(new ShopDetail
                        {
                            Property_Id = property.Id,
                            Location_Id = location.Id,
                            Built_Up_Area = data.Area,
                            Carpet_Area = data.CarpetArea,
                            Bathrooms = data.Bathrooms,
                            Facing = data.Facing,
                            Floor = data.Floor,
                            Lock_In_Period = data.LockInPeriod,
                            Parking = data.Parking,
                            Title = data.Title,
                            Description = data.Description,
                            Available_From = data.AvailableFrom,
                            Year_Built = data.YearBuilt
                        });
                        break;

                    case PropertyTypeEnum.land:
                        _context.Commercial_Land_Details.Add(new CommercialLandDetail
                        {
                            Property_Id = property.Id,
                            Location_Id = location.Id,
                            Area = data.Area,
                            Facing = data.Facing,
                            Lock_In_Period = data.LockInPeriod,
                            Water_Source = data.WaterSource,
                            Electricity = data.Electricity,
                            length = data.Length,
                            width = data.Width,
                            Description = data.Description,
                            Available_From = data.AvailableFrom
                        });
                        break;
                }

                // E. Maps
                if (data.Latitude.HasValue && data.Longitude.HasValue)
                {
                    _context.GMaps.Add(new GMaps
                    {
                        LocationId = location.Id,
                        LocationName = data.LocationName ?? "Property Location",
                        Latitude = data.Latitude.Value,
                        Longitude = data.Longitude.Value,
                        FullAddress = data.FullMapAddress
                    });
                }

                // F. Amenities & Preferences
                data.AmenityIds?.ForEach(id =>
                    _context.Property_Amenities.Add(new PropertyAmenity
                    {
                        Property_Id = property.Id,
                        Amenity_Id = id
                    }));

                data.PreferenceIds?.ForEach(id =>
                    _context.Property_Preferences.Add(new PropertyPreference
                    {
                        Property_Id = property.Id,
                        PreferenceId = id
                    }));

                // G. Media
                data.MediaUrls?.ForEach(url =>
                    _context.Media.Add(new Media
                    {
                        Property_Id = property.Id,
                        Url = url,
                        Media_Type = MediaType.image
                    }));

                // H. Cleanup
                _context.Property_Drafts.Remove(draft);

                await _context.SaveChangesAsync();
                await tx.CommitAsync();

                try
                {
                    await _activityLogger.LogAsync("Property", $"Property #{property.Id} uploaded", draft.Owner_Id, property.Id);
                }
                catch { }

                return Ok(new { propertyId = property.Id });
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync();
                return StatusCode(500, ex.Message);
            }
        }

        [HttpGet]
        public async Task<IActionResult> GetAllDrafts()
        {
            var drafts = await _context.Property_Drafts
                .AsNoTracking()
                .OrderByDescending(x => x.Updated_At)
                .Select(x => new
                {
                    x.Id,
                    OwnerId = x.Owner_Id,
                    PropertyType = x.Property_Type_Name,
                    ListingType = x.Listing_Type_Name,
                    CurrentStep = x.Current_Step,
                    UpdatedAt = x.Updated_At
                })
                .ToListAsync();

            return Ok(drafts);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDraft(int id)
        {
            var draft = await _context.Property_Drafts.FindAsync(id);
            if (draft == null) return NotFound();

            _context.Property_Drafts.Remove(draft);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }
}
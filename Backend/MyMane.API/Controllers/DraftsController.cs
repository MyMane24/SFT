using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services;
using System.Text.Json;

namespace MyMane.API.Controllers;

[ApiController]
[Route("api/drafts")]
public class DraftsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly JsonSerializerOptions _jsonOptions =
        new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
    private readonly IActivityLogger _activityLogger;

    public DraftsController(AppDbContext db, IActivityLogger activityLogger)
    {
        _db = db;
        _activityLogger = activityLogger;
    }

    [HttpPost("save")]
    public async Task<IActionResult> SaveDraft([FromBody] DraftRequestDto request)
    {
        if (request == null || request.Data == null)
            return BadRequest("Invalid draft payload");

        PropertyDraft draft;
        var isNewDraft = false;

        if (request.DraftId.HasValue && request.DraftId > 0)
        {
            draft = await _db.PropertyDrafts.FindAsync(request.DraftId.Value);
            if (draft == null)
                return NotFound("Draft not found");

            if (draft.OwnerId != request.OwnerId)
                return StatusCode(403, "You do not have permission to modify this draft.");
        }
        else
        {
            draft = new PropertyDraft
            {
                OwnerId = request.OwnerId
            };
            _db.PropertyDrafts.Add(draft);
            isNewDraft = true;
        }

        draft.CurrentStep = request.CurrentStep;
        draft.PropertyTypeName = request.Data.PropertyTypeName;
        draft.ListingTypeName = request.Data.ListingTypeName;
        draft.DraftData = JsonSerializer.Serialize(request.Data);
        draft.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        try
        {
            if (isNewDraft)
                await _activityLogger.LogAsync("Draft", $"Property draft #{draft.Id} created", draft.OwnerId, null);
        }
        catch { }

        return Ok(new { draftId = draft.Id });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetDraft(int id)
    {
        var draftEntity = await _db.PropertyDrafts
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id);

        if (draftEntity == null)
            return NotFound();

        object? data = null;
        if (!string.IsNullOrEmpty(draftEntity.DraftData))
            data = JsonSerializer.Deserialize<object>(draftEntity.DraftData, _jsonOptions);

        var response = new
        {
            draftId = draftEntity.Id,
            ownerId = draftEntity.OwnerId,
            currentStep = draftEntity.CurrentStep,
            propertyTypeName = draftEntity.PropertyTypeName,
            listingTypeName = draftEntity.ListingTypeName,
            data
        };

        return Ok(response);
    }

    [HttpGet("user/{ownerId}")]
    public async Task<IActionResult> GetUserDrafts(int ownerId)
    {
        var drafts = await _db.PropertyDrafts
            .AsNoTracking()
            .Where(x => x.OwnerId == ownerId)
            .OrderByDescending(x => x.UpdatedAt)
            .Select(x => new
            {
                x.Id,
                PropertyType = x.PropertyTypeName,
                ListingType = x.ListingTypeName,
                CurrentStep = x.CurrentStep,
                UpdatedAt = x.UpdatedAt
            })
            .ToListAsync();

        return Ok(drafts);
    }

    [HttpPost("publish/{draftId:int}")]
    public async Task<IActionResult> Publish(int draftId)
    {
        var draft = await _db.PropertyDrafts.FindAsync(draftId);
        if (draft == null) return NotFound("Draft not found");

        var propertyTypeName = Enum.Parse<PropertyTypeName>(draft.PropertyTypeName!, true);
        var listingTypeName = Enum.Parse<ListingTypeName>(draft.ListingTypeName!, true);

        var propertyType = await _db.PublicPropertyTypes.FirstOrDefaultAsync(x => x.Name == propertyTypeName);
        var listingType = await _db.PublicListingTypes.FirstOrDefaultAsync(x => x.Name == listingTypeName);

        var data = JsonSerializer.Deserialize<PropertyDraftData>(draft.DraftData, _jsonOptions);
        if (data == null) return BadRequest("Invalid draft data");

        if (propertyType == null || listingType == null)
            return BadRequest("Invalid property/listing type");

        await using var tx = await _db.Database.BeginTransactionAsync();

        try
        {
            var property = new Property
            {
                PropertyCode = $"P-{DateTime.UtcNow:yyyyMMddHHmmssfff}",
                OwnerId = draft.OwnerId,
                PropertyTypeId = propertyType.Id,
                ListingTypeId = listingType.Id,
                OwnerName = string.Empty,
                OwnerMobile = string.Empty,
                Type = propertyTypeName.ToString(),
                Locality = data.City ?? string.Empty,
                Price = data.SalePrice ?? data.Rent ?? 0,
                Description = data.Description,
                Status = PropertyStatus.Draft,
                IsPublished = false,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            _db.Properties.Add(property);
            await _db.SaveChangesAsync();

            _db.PublicPropertyPricings.Add(new PublicPropertyPricing
            {
                PropertyId = property.Id,
                Rent = data.Rent,
                Deposit = data.Deposit,
                SalePrice = data.SalePrice,
                LeaseAmount = data.LeaseAmount,
                LeaseDuration = data.LeaseDuration,
                IsNegotiable = data.IsNegotiable
            });

            var location = new Location
            {
                AddressLine1 = data.AddressLine1 ?? string.Empty,
                AddressLine2 = data.AddressLine2,
                City = data.City ?? string.Empty,
                State = data.State ?? string.Empty,
                PinCode = data.PinCode,
                Country = data.Country ?? "India"
            };
            _db.Locations.Add(location);
            await _db.SaveChangesAsync();

            switch (propertyTypeName)
            {
                case PropertyTypeName.House:
                case PropertyTypeName.Flat:
                    _db.HouseFlatDetails.Add(new HouseFlatDetail
                    {
                        PropertyId = property.Id,
                        LocationId = location.Id,
                        Config = data.Config,
                        Bedrooms = data.Bedrooms,
                        Bathrooms = data.Bathrooms,
                        BuiltUpArea = data.Area,
                        CarpetArea = data.CarpetArea,
                        Facing = data.Facing,
                        Floor = data.Floor,
                        Furnishing = data.Furnishing,
                        LockInPeriod = data.LockInPeriod,
                        WaterSource = data.WaterSource,
                        Parking = data.Parking,
                        Title = data.Title,
                        Description = data.Description,
                        AvailableFrom = data.AvailableFrom,
                        YearBuilt = data.YearBuilt
                    });
                    break;

                case PropertyTypeName.PG:
                    _db.PgDetails.Add(new PgDetail
                    {
                        PropertyId = property.Id,
                        LocationId = location.Id,
                        Category = (PgCategory)data.PgType!,
                        RentForType = data.RentForType,
                        SharingTypes = data.SharingTypes,
                        WashroomType = data.WashroomType,
                        FoodIncluded = data.FoodIncluded,
                        GateClosingTime = TimeSpan.TryParse(data.GateClosingTime, out var t) ? t : null,
                        Title = data.Title,
                        Description = data.Description,
                        AvailableFrom = data.AvailableFrom
                    });
                    break;

                case PropertyTypeName.Shop:
                    _db.ShopDetails.Add(new ShopDetail
                    {
                        PropertyId = property.Id,
                        LocationId = location.Id,
                        BuiltUpArea = data.Area,
                        CarpetArea = data.CarpetArea,
                        Bathrooms = data.Bathrooms,
                        Facing = data.Facing,
                        Floor = data.Floor,
                        LockInPeriod = data.LockInPeriod,
                        Parking = data.Parking,
                        Title = data.Title,
                        Description = data.Description,
                        AvailableFrom = data.AvailableFrom,
                        YearBuilt = data.YearBuilt
                    });
                    break;

                case PropertyTypeName.Land:
                case PropertyTypeName.Plot:
                    _db.CommercialLandDetails.Add(new CommercialLandDetail
                    {
                        PropertyId = property.Id,
                        LocationId = location.Id,
                        Area = data.Area,
                        Facing = data.Facing,
                        LockInPeriod = data.LockInPeriod,
                        WaterSource = data.WaterSource,
                        Electricity = data.Electricity,
                        Length = data.Length,
                        Width = data.Width,
                        Description = data.Description,
                        AvailableFrom = data.AvailableFrom
                    });
                    break;
            }

            if (data.Latitude.HasValue && data.Longitude.HasValue)
            {
                _db.GMaps.Add(new GMaps
                {
                    LocationId = location.Id,
                    LocationName = data.LocationName ?? "Property Location",
                    Latitude = data.Latitude.Value,
                    Longitude = data.Longitude.Value,
                    FullAddress = data.FullMapAddress
                });
            }

            data.AmenityIds?.ForEach(id =>
                _db.PropertyAmenities.Add(new PropertyAmenity
                {
                    PropertyId = property.Id,
                    AmenityId = id
                }));

            data.PreferenceIds?.ForEach(id =>
                _db.PropertyPreferences.Add(new PropertyPreference
                {
                    PropertyId = property.Id,
                    PreferenceId = id
                }));

            data.MediaUrls?.ForEach(url =>
                _db.Media.Add(new Media
                {
                    PropertyId = property.Id,
                    Url = url,
                    MediaType = MediaType.Image
                }));

            _db.PropertyDrafts.Remove(draft);

            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            try
            {
                await _activityLogger.LogAsync("Property", $"Property #{property.Id} uploaded", draft.OwnerId, property.Id);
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
        var drafts = await _db.PropertyDrafts
            .AsNoTracking()
            .OrderByDescending(x => x.UpdatedAt)
            .Select(x => new
            {
                x.Id,
                OwnerId = x.OwnerId,
                PropertyType = x.PropertyTypeName,
                ListingType = x.ListingTypeName,
                CurrentStep = x.CurrentStep,
                UpdatedAt = x.UpdatedAt
            })
            .ToListAsync();

        return Ok(drafts);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteDraft(int id)
    {
        var draft = await _db.PropertyDrafts.FindAsync(id);
        if (draft == null) return NotFound();

        _db.PropertyDrafts.Remove(draft);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// DTOs
// ─────────────────────────────────────────────────────────────────────────────

public class DraftRequestDto
{
    public int? DraftId { get; set; }
    public int OwnerId { get; set; }
    public string? CurrentStep { get; set; }
    public PropertyDraftData Data { get; set; } = null!;
}

public class PropertyDraftData
{
    public string PropertyTypeName { get; set; } = null!;
    public string ListingTypeName { get; set; } = null!;
    public decimal? Rent { get; set; }
    public decimal? Deposit { get; set; }
    public decimal? SalePrice { get; set; }
    public decimal? LeaseAmount { get; set; }
    public int? LeaseDuration { get; set; }
    public bool IsNegotiable { get; set; }

    public string? Title { get; set; }
    public string? Description { get; set; }
    public string? Config { get; set; }
    public int? Bedrooms { get; set; }
    public int? Bathrooms { get; set; }
    public int? Floor { get; set; }
    public decimal? Area { get; set; }
    public decimal? CarpetArea { get; set; }
    public decimal? Length { get; set; }
    public decimal? Width { get; set; }
    public string? Facing { get; set; }
    public string? Furnishing { get; set; }
    public string? Parking { get; set; }
    public string? WaterSource { get; set; }
    public int? LockInPeriod { get; set; }
    public DateTime? AvailableFrom { get; set; }
    public DateTime? YearBuilt { get; set; }

    public int? PgType { get; set; }
    public string? SharingTypes { get; set; }
    public string? WashroomType { get; set; }
    public bool? FoodIncluded { get; set; }
    public string? GateClosingTime { get; set; }
    public string? RentForType { get; set; }

    public bool? Electricity { get; set; }

    public string? AddressLine1 { get; set; }
    public string? AddressLine2 { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? PinCode { get; set; }
    public string? Country { get; set; }

    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public string? LocationName { get; set; }
    public string? FullMapAddress { get; set; }

    public List<int> AmenityIds { get; set; } = new();
    public List<int> PreferenceIds { get; set; } = new();
    public List<string> MediaUrls { get; set; } = new();
}

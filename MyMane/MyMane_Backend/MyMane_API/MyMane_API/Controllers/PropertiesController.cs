using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Contracts;
using MyMane_API.Models;
using MyMane_API.Services;
using System.Text.RegularExpressions;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PropertiesController : Controller
    {
        private readonly IRepository<Property> _repo;
        private readonly IRepository<PropertyPricing> _pricerepo;
        private readonly MyManeDbContext _context;
        private readonly IActivityLogger _activityLogger;

        public PropertiesController(IRepository<Property> repo, IRepository<PropertyPricing> pricerepo, MyManeDbContext context, IActivityLogger activityLogger)
        {
            _repo = repo;
            _pricerepo = pricerepo;
            _context = context;
            _activityLogger = activityLogger;
        }

        [HttpPost("withPricing")]
        public async Task<IActionResult> CreatePropertyWithPricing([FromBody] PropertyWithPricingDto dto)
        {
            if (dto == null)
                return BadRequest("Invalid request");

            var property = new Property
            {
                Owner_Id = dto.Owner_Id,
                Property_Type_Id = dto.Property_Type_Id,
                Listing_Type_Id = dto.Listing_Type_Id,
                Created_At = DateTime.UtcNow
            };

            await _repo.AddAsync(property);  // already saves to DB

            var pricing = new PropertyPricing
            {
                Property_Id = property.Id,
                Rent = dto.Rent,
                Deposit = dto.Deposit,
                Lease_Amount = dto.Lease_Amount,
                Lease_Duration = dto.Lease_Duration,
                Sale_Price = dto.Sale_Price,
                is_negotiable = dto.is_negotiable // Add this line
            };

            await _pricerepo.AddAsync(pricing); // already saves to DB

            try
            {
                var ownerId = property.Owner_Id;
                await _activityLogger.LogAsync("Property", $"Property #{property.Id} uploaded", ownerId, property.Id);
            }
            catch { }

            return Ok(new { property, pricing });
        }

        [HttpGet] public async Task<IActionResult> Get() => Ok(await _repo.GetAllAsync());
        [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => await _repo.GetByIdAsync(id) is Property o ? Ok(o) : NotFound();

        [HttpGet("featured")]
        public async Task<IActionResult> GetFeatured()
        {
            var all = await _repo.GetAllWithLookupsAsync();
            var featured = all.Where(p => p.Is_Featured && p.Status == PropertyStatus.Approved).ToList();
            return Ok(featured);
        }

        [HttpGet("search")]
        public async Task<IActionResult> Search([FromQuery] PropertySearchRequestDto request)
        {
            var page = request.Page < 1 ? 1 : request.Page;
            var pageSize = request.PageSize < 1 ? 12 : Math.Min(request.PageSize, 24);

            var summaries = new List<PropertySearchItemDto>();
            summaries.AddRange(await BuildHouseSummaries().ToListAsync());
            summaries.AddRange(await BuildShopSummaries().ToListAsync());
            summaries.AddRange(await BuildCommercialLandSummaries().ToListAsync());
            summaries.AddRange(await BuildPgSummaries().ToListAsync());

            var filtered = ApplySearchFilters(summaries.AsQueryable(), request).ToList();

            var totalCount = filtered.Count;
            var items = filtered
                .OrderByDescending(x => x.Created_At)
                .ThenByDescending(x => x.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToList();

            var locations = filtered
                .Select(x => x.LocationLabel ?? string.Empty)
                .Where(x => !string.IsNullOrWhiteSpace(x))
                .Distinct()
                .OrderBy(x => x)
                .ToList();

            var priceValues = filtered
                .Select(x => x.SortPrice)
                .Where(x => x > 0);

            var priceRange = priceValues.Any()
                ? new PriceRangeDto
                {
                    Min = priceValues.Min(),
                    Max = priceValues.Max(),
                }
                : new PriceRangeDto
                {
                    Min = 0,
                    Max = 10000000,
                };

            return Ok(new PropertySearchResponseDto
            {
                Items = items,
                Page = page,
                PageSize = pageSize,
                TotalCount = totalCount,
                Locations = locations,
                PriceRange = priceRange,
            });
        }
        [HttpGet("byIds")]
        public async Task<IActionResult> GetByIds([FromQuery] string ids)
        {
            var idList = (ids ?? "")
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(s => { int.TryParse(s, out var id); return id; })
                .Where(id => id > 0)
                .ToHashSet();

            if (idList.Count == 0) return Ok(Array.Empty<PropertySearchItemDto>());

            var summaries = new List<PropertySearchItemDto>();
            summaries.AddRange(await BuildHouseSummaries().ToListAsync());
            summaries.AddRange(await BuildShopSummaries().ToListAsync());
            summaries.AddRange(await BuildCommercialLandSummaries().ToListAsync());
            summaries.AddRange(await BuildPgSummaries().ToListAsync());

            return Ok(summaries.Where(s => idList.Contains(s.Id)).ToList());
        }

        [HttpPost]
        public async Task<IActionResult> Post(Property obj)
        {
            var created = await _repo.AddAsync(obj);
            try
            {
                await _activityLogger.LogAsync("Property", $"Property #{created.Id} uploaded", created.Owner_Id, created.Id);
            }
            catch { }

            return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
        }
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Put(int id, [FromBody] PropertyUpdateDto dto)
        {
            if (dto == null) return BadRequest("Invalid request");

            var existing = await _repo.GetByIdAsync(id);
            if (existing == null) return NotFound();

            if (dto.Owner_Id.HasValue) existing.Owner_Id = dto.Owner_Id;
            if (dto.Property_Type_Id.HasValue) existing.Property_Type_Id = dto.Property_Type_Id;
            if (dto.Listing_Type_Id.HasValue) existing.Listing_Type_Id = dto.Listing_Type_Id;
            var removeSavedItems = false;
            if (dto.Status.HasValue)
            {
                var newStatus = dto.Status.Value;
                if (existing.Status == PropertyStatus.Approved && newStatus != PropertyStatus.Approved)
                    removeSavedItems = true;
                existing.Status = newStatus;
            }
            if (dto.Is_Featured.HasValue) existing.Is_Featured = dto.Is_Featured.Value;
            if (dto.Created_At.HasValue) existing.Created_At = dto.Created_At.Value;

            await _repo.UpdateAsync(existing);
            if (removeSavedItems)
            {
                await RemoveSavedItemsForProperty(id);
            }
            try
            {
                await _activityLogger.LogAsync("Property", $"Property #{id} updated", existing.Owner_Id, id);
            }
            catch { }
            return Ok(existing);
        }

        private IQueryable<PropertySearchItemDto> BuildApprovedSummaries()
        {
            return BuildHouseSummaries()
                .Concat(BuildShopSummaries())
                .Concat(BuildCommercialLandSummaries())
                .Concat(BuildPgSummaries());
        }

        private IQueryable<PropertySearchItemDto> BuildHouseSummaries()
        {
            return
                from p in _context.Properties.AsNoTracking()
                join detail in _context.House_Flat_Details.AsNoTracking() on p.Id equals detail.Property_Id
                join priceGroup in _context.Property_Pricing.AsNoTracking() on p.Id equals priceGroup.Property_Id into priceJoin
                from price in priceJoin.DefaultIfEmpty()
                join locationGroup in _context.Locations.AsNoTracking() on detail.Location_Id equals locationGroup.Id into locationJoin
                from location in locationJoin.DefaultIfEmpty()
                where p.Status == PropertyStatus.Approved && p.Property_Type_Id == 1
                let listingLabel = p.Listing_Type_Id == 2 ? "Lease" : p.Listing_Type_Id == 3 ? "Sale" : "Rent"
                let bhkLabel = detail.Config == null
                    ? null
                    : detail.Config!.ToUpper().Contains("RK")
                        ? "RK"
                        : detail.Config == "1"
                            ? "1 BHK"
                            : detail.Config == "2"
                                ? "2 BHK"
                                : detail.Config == "3"
                                    ? "3 BHK"
                                    : "3+ BHK"
                let title = detail.Title ?? (
                    detail.Config != null
                        ? (bhkLabel == "RK"
                            ? "RK House for " + listingLabel
                            : detail.Config + " BHK House for " + listingLabel)
                        : "House for " + listingLabel)
                let locationLabel = location == null
                    ? null
                    : (location.Address_Line_2 ?? location.City ?? location.State)
                let sortPrice = p.Listing_Type_Id == 2
                    ? (price != null ? price.Lease_Amount ?? 0 : 0)
                    : p.Listing_Type_Id == 3
                        ? (price != null ? price.Sale_Price ?? 0 : 0)
                        : (price != null ? price.Rent ?? 0 : 0)
                let image = (
                    from media in _context.Media.AsNoTracking()
                    where media.Property_Id == p.Id && media.Media_Type == MediaType.image
                    orderby media.Is_Primary descending, media.Id
                    select media.Url
                ).FirstOrDefault()
                select new PropertySearchItemDto
                {
                    Id = p.Id,
                    Property_Type_Id = p.Property_Type_Id,
                    Listing_Type_Id = p.Listing_Type_Id,
                    Title = title,
                    Address_Line_2 = locationLabel,
                    City = location == null ? null : location.City,
                    State = location == null ? null : location.State,
                    LocationLabel = locationLabel,
                    Config = detail.Config,
                    BhkLabel = bhkLabel,
                    Built_Up_Area = detail.Built_Up_Area,
                    Area = null,
                    Rent = price == null ? null : price.Rent,
                    Lease_Amount = price == null ? null : price.Lease_Amount,
                    Sale_Price = price == null ? null : price.Sale_Price,
                    Is_Negotiable = price != null && price.is_negotiable,
                    Image = image,
                    SearchText = (
                        (title ?? "") + " " +
                        "house" + " " +
                        listingLabel + " " +
                        (locationLabel ?? "") + " " +
                        (location == null ? "" : (location.City ?? "")) + " " +
                        (location == null ? "" : (location.State ?? "")) + " " +
                        (detail.Config ?? "") + " " +
                        (bhkLabel ?? "") + " " +
                        (detail.Facing ?? "") + " " +
                        (detail.Furnishing ?? "") + " " +
                        (detail.Parking ?? "")
                    ).ToLower(),
                    SortPrice = sortPrice,
                    Created_At = p.Created_At
                };
        }

        private IQueryable<PropertySearchItemDto> BuildShopSummaries()
        {
            return
                from p in _context.Properties.AsNoTracking()
                join detail in _context.Shop_Details.AsNoTracking() on p.Id equals detail.Property_Id
                join priceGroup in _context.Property_Pricing.AsNoTracking() on p.Id equals priceGroup.Property_Id into priceJoin
                from price in priceJoin.DefaultIfEmpty()
                join locationGroup in _context.Locations.AsNoTracking() on detail.Location_Id equals locationGroup.Id into locationJoin
                from location in locationJoin.DefaultIfEmpty()
                where p.Status == PropertyStatus.Approved && p.Property_Type_Id == 2
                let listingLabel = p.Listing_Type_Id == 2 ? "Lease" : p.Listing_Type_Id == 3 ? "Sale" : "Rent"
                let title = detail.Title ?? (
                    detail.Built_Up_Area.HasValue
                        ? detail.Built_Up_Area!.Value + " sqft Shop for " + listingLabel
                        : "Shop for " + listingLabel)
                let locationLabel = location == null
                    ? null
                    : (location.Address_Line_2 ?? location.City ?? location.State)
                let sortPrice = p.Listing_Type_Id == 2
                    ? (price != null ? price.Lease_Amount ?? 0 : 0)
                    : p.Listing_Type_Id == 3
                        ? (price != null ? price.Sale_Price ?? 0 : 0)
                        : (price != null ? price.Rent ?? 0 : 0)
                let image = (
                    from media in _context.Media.AsNoTracking()
                    where media.Property_Id == p.Id && media.Media_Type == MediaType.image
                    orderby media.Is_Primary descending, media.Id
                    select media.Url
                ).FirstOrDefault()
                select new PropertySearchItemDto
                {
                    Id = p.Id,
                    Property_Type_Id = p.Property_Type_Id,
                    Listing_Type_Id = p.Listing_Type_Id,
                    Title = title,
                    Address_Line_2 = locationLabel,
                    City = location == null ? null : location.City,
                    State = location == null ? null : location.State,
                    LocationLabel = locationLabel,
                    Config = null,
                    BhkLabel = null,
                    Built_Up_Area = detail.Built_Up_Area,
                    Area = null,
                    Rent = price == null ? null : price.Rent,
                    Lease_Amount = price == null ? null : price.Lease_Amount,
                    Sale_Price = price == null ? null : price.Sale_Price,
                    Is_Negotiable = price != null && price.is_negotiable,
                    Image = image,
                    SearchText = (
                        (title ?? "") + " " +
                        "shop" + " " +
                        listingLabel + " " +
                        (locationLabel ?? "") + " " +
                        (location == null ? "" : (location.City ?? "")) + " " +
                        (location == null ? "" : (location.State ?? "")) + " " +
                        (detail.Facing ?? "") + " " +
                        (detail.Parking ?? "")
                    ).ToLower(),
                    SortPrice = sortPrice,
                    Created_At = p.Created_At
                };
        }

        private IQueryable<PropertySearchItemDto> BuildCommercialLandSummaries()
        {
            return
                from p in _context.Properties.AsNoTracking()
                join detail in _context.Commercial_Land_Details.AsNoTracking() on p.Id equals detail.Property_Id
                join priceGroup in _context.Property_Pricing.AsNoTracking() on p.Id equals priceGroup.Property_Id into priceJoin
                from price in priceJoin.DefaultIfEmpty()
                join locationGroup in _context.Locations.AsNoTracking() on detail.Location_Id equals locationGroup.Id into locationJoin
                from location in locationJoin.DefaultIfEmpty()
                where p.Status == PropertyStatus.Approved && p.Property_Type_Id == 3
                let listingLabel = p.Listing_Type_Id == 2 ? "Lease" : p.Listing_Type_Id == 3 ? "Sale" : "Rent"
                let title = detail.Area.HasValue
                    ? detail.Area!.Value + " sqft Commercial Land for " + listingLabel
                    : "Commercial Land for " + listingLabel
                let locationLabel = location == null
                    ? null
                    : (location.Address_Line_2 ?? location.City ?? location.State)
                let sortPrice = p.Listing_Type_Id == 2
                    ? (price != null ? price.Lease_Amount ?? 0 : 0)
                    : p.Listing_Type_Id == 3
                        ? (price != null ? price.Sale_Price ?? 0 : 0)
                        : (price != null ? price.Rent ?? 0 : 0)
                let image = (
                    from media in _context.Media.AsNoTracking()
                    where media.Property_Id == p.Id && media.Media_Type == MediaType.image
                    orderby media.Is_Primary descending, media.Id
                    select media.Url
                ).FirstOrDefault()
                select new PropertySearchItemDto
                {
                    Id = p.Id,
                    Property_Type_Id = p.Property_Type_Id,
                    Listing_Type_Id = p.Listing_Type_Id,
                    Title = title,
                    Address_Line_2 = locationLabel,
                    City = location == null ? null : location.City,
                    State = location == null ? null : location.State,
                    LocationLabel = locationLabel,
                    Config = null,
                    BhkLabel = null,
                    Built_Up_Area = null,
                    Area = detail.Area,
                    Rent = price == null ? null : price.Rent,
                    Lease_Amount = price == null ? null : price.Lease_Amount,
                    Sale_Price = price == null ? null : price.Sale_Price,
                    Is_Negotiable = price != null && price.is_negotiable,
                    Image = image,
                    SearchText = (
                        (title ?? "") + " " +
                        "commercial land" + " " +
                        listingLabel + " " +
                        (locationLabel ?? "") + " " +
                        (location == null ? "" : (location.City ?? "")) + " " +
                        (location == null ? "" : (location.State ?? "")) + " " +
                        (detail.Description ?? "") + " " +
                        (detail.Facing ?? "")
                    ).ToLower(),
                    SortPrice = sortPrice,
                    Created_At = p.Created_At
                };
        }

        private IQueryable<PropertySearchItemDto> BuildPgSummaries()
        {
            return
                from p in _context.Properties.AsNoTracking()
                join detail in _context.Pg_Details.AsNoTracking() on p.Id equals detail.Property_Id
                join priceGroup in _context.Property_Pricing.AsNoTracking() on p.Id equals priceGroup.Property_Id into priceJoin
                from price in priceJoin.DefaultIfEmpty()
                join locationGroup in _context.Locations.AsNoTracking() on detail.Location_Id equals locationGroup.Id into locationJoin
                from location in locationJoin.DefaultIfEmpty()
                where p.Status == PropertyStatus.Approved && p.Property_Type_Id == 4
                let listingLabel = p.Listing_Type_Id == 2 ? "Lease" : p.Listing_Type_Id == 3 ? "Sale" : "Rent"
                let title = detail.Title ?? ("PG for " + listingLabel)
                let locationLabel = location == null
                    ? null
                    : (location.Address_Line_2 ?? location.City ?? location.State)
                let sortPrice = p.Listing_Type_Id == 2
                    ? (price != null ? price.Lease_Amount ?? 0 : 0)
                    : p.Listing_Type_Id == 3
                        ? (price != null ? price.Sale_Price ?? 0 : 0)
                        : (price != null ? price.Rent ?? 0 : 0)
                let image = (
                    from media in _context.Media.AsNoTracking()
                    where media.Property_Id == p.Id && media.Media_Type == MediaType.image
                    orderby media.Is_Primary descending, media.Id
                    select media.Url
                ).FirstOrDefault()
                select new PropertySearchItemDto
                {
                    Id = p.Id,
                    Property_Type_Id = p.Property_Type_Id,
                    Listing_Type_Id = p.Listing_Type_Id,
                    Title = title,
                    Address_Line_2 = locationLabel,
                    City = location == null ? null : location.City,
                    State = location == null ? null : location.State,
                    LocationLabel = locationLabel,
                    Config = null,
                    BhkLabel = null,
                    Built_Up_Area = null,
                    Area = null,
                    Rent = price == null ? null : price.Rent,
                    Lease_Amount = price == null ? null : price.Lease_Amount,
                    Sale_Price = price == null ? null : price.Sale_Price,
                    Is_Negotiable = price != null && price.is_negotiable,
                    Image = image,
                    SearchText = (
                        (title ?? "") + " " +
                        "pg" + " " +
                        listingLabel + " " +
                        (locationLabel ?? "") + " " +
                        (location == null ? "" : (location.City ?? "")) + " " +
                        (location == null ? "" : (location.State ?? "")) + " " +
                        (detail.Type.ToString()) + " " +
                        (detail.Sharing_Types ?? "") + " " +
                        (detail.Washroom_Type ?? "") + " " +
                        (detail.Rent_For_Type ?? "")
                    ).ToLower(),
                    SortPrice = sortPrice,
                    Created_At = p.Created_At
                };
        }

        private static IQueryable<PropertySearchItemDto> ApplySearchFilters(IQueryable<PropertySearchItemDto> query, PropertySearchRequestDto request)
        {
            foreach (var token in GetSearchTokens(request.Q))
            {
                query = query.Where(x => x.SearchText != null && x.SearchText.Contains(token));
            }

            foreach (var location in (request.Locations ?? Array.Empty<string>()).Where(value => !string.IsNullOrWhiteSpace(value)))
            {
                var normalized = NormalizeText(location);
                query = query.Where(x =>
                    (x.LocationLabel != null && x.LocationLabel.ToLower().Contains(normalized)) ||
                    (x.Address_Line_2 != null && x.Address_Line_2.ToLower().Contains(normalized)) ||
                    (x.City != null && x.City.ToLower().Contains(normalized)) ||
                    (x.State != null && x.State.ToLower().Contains(normalized)));
            }

            foreach (var propertyType in request.PropertyTypes ?? Array.Empty<int>())
            {
                query = query.Where(x => x.Property_Type_Id == propertyType);
            }

            foreach (var listingType in request.ListingTypes ?? Array.Empty<int>())
            {
                query = query.Where(x => x.Listing_Type_Id == listingType);
            }

            foreach (var bhkType in (request.BhkTypes ?? Array.Empty<string>()).Where(value => !string.IsNullOrWhiteSpace(value)))
            {
                var normalized = NormalizeText(bhkType);
                query = query.Where(x => x.BhkLabel != null && x.BhkLabel.ToLower().Contains(normalized));
            }

            if (request.NegotiableOnly)
            {
                query = query.Where(x => x.Is_Negotiable);
            }

            if (request.MinPrice.HasValue)
            {
                query = query.Where(x => x.SortPrice >= request.MinPrice.Value);
            }

            if (request.MaxPrice.HasValue)
            {
                query = query.Where(x => x.SortPrice <= request.MaxPrice.Value);
            }

            return query;
        }

        private static IEnumerable<string> GetSearchTokens(string? query)
        {
            var normalized = NormalizeText(query);
            return normalized.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        }

        private static string NormalizeText(string? value)
        {
            return Regex.Replace(
                Regex.Replace((value ?? string.Empty).Trim().ToLowerInvariant(), @"(\d)\s*bhk", "$1 bhk"),
                @"\s+",
                " ");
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
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id) => await _repo.DeleteAsync(id) is Property o ? Ok(o) : NotFound();
    }
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services.Public;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/media")]
public class MediaController : ControllerBase
{
    private readonly GcsService _gcsService;
    private readonly AppDbContext _db;
    private readonly IRepository<Media> _repository;

    public MediaController(AppDbContext db, GcsService gcsService, IRepository<Media> repository)
    {
        _db = db;
        _gcsService = gcsService;
        _repository = repository;
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;

    private bool IsInRole(string role) =>
        User.Claims.Any(c => c.Type == ClaimTypes.Role && c.Value == role);

    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadMedia([FromForm] UploadMediaRequest request)
    {
        Console.WriteLine("[MyMane Backend Log] UploadMedia endpoint reached.");
        
        var user = User.Identity?.IsAuthenticated == true ? User.Identity.Name : "Anonymous";
        var roles = User.Claims.Where(c => c.Type == System.Security.Claims.ClaimTypes.Role).Select(c => c.Value).ToList();
        Console.WriteLine($"[MyMane Backend Log] Authenticated User: {user}, Role(s): {string.Join(", ", roles)}");
        Console.WriteLine($"[MyMane Backend Log] Received PropertyId: {request.PropertyId}");
        Console.WriteLine($"[MyMane Backend Log] Received MediaType: {request.MediaType}");
        
        Console.WriteLine($"[MyMane Backend Log] Is File null: {request.File == null}");
        if (request.File != null)
        {
            Console.WriteLine($"[MyMane Backend Log] Filename: {request.File.FileName}");
            Console.WriteLine($"[MyMane Backend Log] ContentType: {request.File.ContentType}");
            Console.WriteLine($"[MyMane Backend Log] File Length: {request.File.Length} bytes");
        }

        if (!ModelState.IsValid)
        {
            var errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage).ToList();
            Console.WriteLine($"[MyMane Backend Log] ModelState is invalid. Errors: {string.Join("; ", errors)}");
        }
        else
        {
            Console.WriteLine("[MyMane Backend Log] ModelState is valid.");
        }

        if (request.File == null || request.File.Length == 0)
        {
            Console.WriteLine("[MyMane Backend Log] Aborting: File is empty.");
            return BadRequest("File is empty");
        }

        if (IsInRole("FieldAssociate") && request.PropertyId > 0)
        {
            var uid = GetCurrentUserId();
            var propertyBelongsToVisit = await _db.SiteVisitProperties
                .AnyAsync(svp => svp.PropertyId == request.PropertyId &&
                                 svp.SiteVisit.FieldAssociateId == uid, CancellationToken.None);
            if (!propertyBelongsToVisit)
            {
                Console.WriteLine($"[MyMane Backend Log] Forbidden: FieldAssociate {uid} cannot upload to property {request.PropertyId}");
                return Forbid();
            }
        }

        int linkCount = 0;
        if (request.PropertyId > 0) linkCount++;
        if (request.BlogId > 0) linkCount++;
        if (request.ProjectId > 0) linkCount++;

        if (linkCount != 1)
        {
            Console.WriteLine($"[MyMane Backend Log] Aborting: Exactly one link target must be provided. linkCount: {linkCount} (PropertyId: {request.PropertyId}, BlogId: {request.BlogId}, ProjectId: {request.ProjectId})");
            return BadRequest("Exactly one of PropertyId, BlogId, or ProjectId must be provided.");
        }

        var fileName = Guid.NewGuid() + Path.GetExtension(request.File.FileName);
        
        Console.WriteLine($"[MyMane Backend Log] Uploading file to cloud storage with name: {fileName}");
        string url;
        try
        {
            url = await _gcsService.UploadFileAsync(
                request.File.OpenReadStream(),
                fileName,
                request.File.ContentType,
                request.MediaType,
                request.BlogId,
                request.ProjectId,
                request.PropertyId
            );
            Console.WriteLine($"[MyMane Backend Log] Cloud upload successful. Result URL: {url}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[MyMane Backend Log] Cloud upload failed with exception: {ex.Message}");
            throw;
        }

        var media = new Media
        {
            PropertyId = request.PropertyId > 0 ? request.PropertyId : null,
            BlogId = request.BlogId > 0 ? request.BlogId : null,
            ProjectId = request.ProjectId > 0 ? request.ProjectId : null,
            Url = url,
            MediaType = request.MediaType,
            IsPrimary = false
        };

        Console.WriteLine("[MyMane Backend Log] Adding Media entity to database...");
        try
        {
            await _repository.AddAsync(media);
            Console.WriteLine($"[MyMane Backend Log] SaveChangesAsync success. Generated Media ID: {media.Id}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[MyMane Backend Log] Database add failed with exception: {ex.Message}");
            throw;
        }

        return Ok(media);
    }

    [HttpPost("upload-pdf")]
    [ApiExplorerSettings(IgnoreApi = true)]
    public async Task<IActionResult> UploadPropertyPdf(
        [FromForm] IFormFile file,
        [FromForm] int propertyId,
        [FromForm] string? whatsappCode)
    {
        try
        {
            if (file == null || file.Length == 0)
                return BadRequest(new { error = "No file provided." });

            if (propertyId <= 0)
                return BadRequest(new { error = "A valid propertyId is required." });

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (ext != ".pdf")
                return BadRequest(new { error = "Only PDF files are accepted." });

            var code = string.IsNullOrWhiteSpace(whatsappCode)
                ? $"P{propertyId}"
                : whatsappCode.Trim().ToUpperInvariant();

            var propertyExists = _db.PublicProperties.Any(p => p.Id == propertyId);
            if (!propertyExists)
                return NotFound(new { error = $"Property {propertyId} not found." });

            var codeTaken = _db.Media.Any(
                m => m.WhatsAppCode == code &&
                     m.PropertyId != propertyId &&
                     m.MediaType == MediaType.Pdf);

            if (codeTaken)
                return BadRequest(new { error = $"The code '{code}' is already used by another property." });

            var existing = _db.Media
                .FirstOrDefault(m => m.PropertyId == propertyId && m.MediaType == MediaType.Pdf);

            if (existing != null)
            {
                try
                {
                    var oldFileName = existing.Url.Split('/').LastOrDefault();
                    if (!string.IsNullOrWhiteSpace(oldFileName))
                        await _gcsService.DeleteFileAsync(oldFileName, MediaType.Pdf, null, null, propertyId);
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"GCS old-PDF deletion failed: {ex.Message}");
                }
                _db.Media.Remove(existing);
                await _db.SaveChangesAsync();
            }

            var fileName = $"{Guid.NewGuid()}.pdf";
            var url = await _gcsService.UploadFileAsync(
                file.OpenReadStream(),
                fileName,
                "application/pdf",
                MediaType.Pdf,
                null,
                null,
                propertyId
            );

            var media = new Media
            {
                PropertyId = propertyId,
                Url = url,
                MediaType = MediaType.Pdf,
                WhatsAppCode = code,
                IsPrimary = false
            };

            _db.Media.Add(media);
            await _db.SaveChangesAsync();

            return Ok(new
            {
                message = "PDF uploaded successfully.",
                propertyCode = code,
                url,
                mediaId = media.Id
            });
        }
        catch (Exception ex)
        {
            Console.WriteLine($"PDF upload error: {ex}");
            return StatusCode(500, new { error = "Upload failed. Please try again.", detail = ex.Message });
        }
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Media>>> GetAll()
    {
        return Ok(await _repository.GetAllAsync());
    }

    [HttpGet("property/{propertyId}")]
    public async Task<ActionResult<IEnumerable<Media>>> GetPropertyMedia(int propertyId)
    {
        if (propertyId <= 0) return BadRequest("Invalid propertyId.");
        var media = await _db.Media
            .Where(m => m.PropertyId == propertyId)
            .OrderByDescending(m => m.IsPrimary)
            .ThenByDescending(m => m.UploadedAt)
            .ToListAsync();
        return Ok(media);
    }

    [HttpGet("property/{propertyId}/cover")]
    public async Task<IActionResult> GetPropertyCover(int propertyId)
    {
        if (propertyId <= 0) return BadRequest("Invalid propertyId.");

        var media = await _db.Media
            .Where(m => m.PropertyId == propertyId && m.MediaType == MediaType.Image)
            .OrderByDescending(m => m.IsPrimary)
            .ThenByDescending(m => m.UploadedAt)
            .FirstOrDefaultAsync();

        if (media == null) return NotFound();

        return Ok(media);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Media>> Get(int id)
    {
        var media = await _repository.GetByIdAsync(id);
        if (media == null)
            return NotFound();
        return Ok(media);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, Media media)
    {
        if (id != media.Id)
            return BadRequest();

        var exists = await _repository.GetByIdAsync(id);
        if (exists == null)
            return NotFound();

        await _repository.UpdateAsync(id, media);
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var media = await _repository.GetByIdAsync(id);
        if (media == null)
            return NotFound("Media not found.");

        var fileName = media.Url?.Split('/').LastOrDefault();

        if (!string.IsNullOrWhiteSpace(fileName))
        {
            try
            {
                await _gcsService.DeleteFileAsync(
                    fileName,
                    media.MediaType,
                    media.BlogId,
                    media.ProjectId,
                    media.PropertyId
                );
            }
            catch (Exception ex)
            {
                Console.WriteLine($"GCS deletion failed for file '{fileName}': {ex.Message}");
            }
        }

        await _repository.DeleteAsync(id);
        return Ok(new { message = "Media deleted successfully." });
    }
}

public class UploadMediaRequest
{
    public IFormFile? File { get; set; }
    public int PropertyId { get; set; }
    public int BlogId { get; set; }
    public int ProjectId { get; set; }
    public MediaType MediaType { get; set; }
}

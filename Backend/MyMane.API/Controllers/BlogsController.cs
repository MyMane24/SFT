using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services.Public;
using System.IdentityModel.Tokens.Jwt;
using System.Text.RegularExpressions;

namespace MyMane.API.Controllers;

[Route("api/blogs")]
[ApiController]
public class BlogsController : ControllerBase
{
    private const long MaxUploadImageSizeBytes = 10_000_000;
    private readonly IRepository<Blog> _repository;
    private readonly AppDbContext _db;

    public BlogsController(IRepository<Blog> repository, AppDbContext db)
    {
        _repository = repository;
        _db = db;
    }

    private static object ToBlogResponse(Blog blog, int? blogNo = null)
    {
        var authorName = !string.IsNullOrWhiteSpace(blog.AuthorName)
            ? blog.AuthorName
            : blog.Author == null
                ? null
                : blog.Author.FullName;

        var postDate = blog.PostDate == default ? blog.PublishDate : blog.PostDate;

        return new
        {
            blog.Id,
            blog.Title,
            blog.Content,
            blog.HeroImageUrl,
            blog.AuthorName,
            PostDate = postDate,
            blog.AuthorId,
            Author = authorName,
            PublishDate = postDate,
            BlogNo = blogNo,
            blog.LastUpdated
        };
    }

    private static string? NormalizeText(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }

    private static HashSet<int> ExtractBlogImageIds(params string?[] values)
    {
        var ids = new HashSet<int>();
        var pattern = @"/api/Blogs/images/(\d+)";

        foreach (var value in values)
        {
            if (string.IsNullOrWhiteSpace(value)) continue;

            foreach (Match match in Regex.Matches(value, pattern, RegexOptions.IgnoreCase))
            {
                if (int.TryParse(match.Groups[1].Value, out var id))
                    ids.Add(id);
            }
        }

        return ids;
    }

    private async Task SyncBlogImagesAsync(int blogId, string? content, string? heroImageUrl)
    {
        var referencedImageIds = ExtractBlogImageIds(content, heroImageUrl);

        if (referencedImageIds.Count > 0)
        {
            await _db.BlogImages
                .Where(image => referencedImageIds.Contains(image.Id))
                .ExecuteUpdateAsync(setters => setters.SetProperty(image => image.BlogId, blogId));
        }

        await _db.BlogImages
            .Where(image => image.BlogId == blogId && !referencedImageIds.Contains(image.Id))
            .ExecuteDeleteAsync();

        await _db.BlogImages
            .Where(image => image.BlogId == null && !referencedImageIds.Contains(image.Id))
            .ExecuteDeleteAsync();
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetBlogs()
    {
        var blogs = await _db.Blogs
            .Include(blog => blog.Author)
            .OrderByDescending(blog => blog.PublishDate)
            .ToListAsync();

        return Ok(blogs.Select((blog, index) => ToBlogResponse(blog, index + 1)).ToList());
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<object>> GetBlog(int id)
    {
        var blog = await _db.Blogs
            .Include(item => item.Author)
            .FirstOrDefaultAsync(item => item.Id == id);
        if (blog == null)
            return NotFound();

        return Ok(ToBlogResponse(blog));
    }

    [HttpPost]
    public async Task<ActionResult<Blog>> PostBlog(Blog blog)
    {
        blog.Title = blog.Title?.Trim() ?? "";
        blog.AuthorName = NormalizeText(blog.AuthorName);
        blog.HeroImageUrl = NormalizeText(blog.HeroImageUrl);
        blog.PostDate = blog.PostDate == default ? DateTime.UtcNow : blog.PostDate;
        blog.PublishDate = blog.PostDate;
        blog.LastUpdated = DateTime.UtcNow;

        if (!blog.AuthorId.HasValue)
        {
            var userIdClaim = User.Claims.FirstOrDefault(c => c.Type == JwtRegisteredClaimNames.Sub || c.Type == "id" || c.Type == "Id");
            if (userIdClaim != null && int.TryParse(userIdClaim.Value, out var userId))
                blog.AuthorId = userId;
        }

        var createdBlog = await _repository.AddAsync(blog);

        var resequencedBlog = await _db.Blogs
            .Include(item => item.Author)
            .Where(item => item.Title == createdBlog.Title && item.PostDate == createdBlog.PostDate)
            .OrderByDescending(item => item.Id)
            .FirstOrDefaultAsync();

        await SyncBlogImagesAsync(resequencedBlog?.Id ?? createdBlog.Id, createdBlog.Content, createdBlog.HeroImageUrl);

        return CreatedAtAction(
            nameof(GetBlog),
            new { id = resequencedBlog?.Id ?? createdBlog.Id },
            ToBlogResponse(resequencedBlog ?? createdBlog));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> PutBlog(int id, Blog blog)
    {
        if (id != blog.Id)
            return BadRequest("ID mismatch");

        var existingBlog = await _db.Blogs.FirstOrDefaultAsync(b => b.Id == id);
        if (existingBlog == null)
            return NotFound();

        blog.Title = blog.Title?.Trim() ?? "";
        blog.AuthorName = NormalizeText(blog.AuthorName);

        var normalizedHeroImageUrl = NormalizeText(blog.HeroImageUrl);
        blog.HeroImageUrl = normalizedHeroImageUrl ?? existingBlog.HeroImageUrl;

        blog.PostDate = blog.PostDate == default ? DateTime.UtcNow : blog.PostDate;
        blog.PublishDate = blog.PostDate;
        blog.LastUpdated = DateTime.UtcNow;

        var updatedBlog = await _repository.UpdateAsync(id, blog);
        if (updatedBlog == null)
            return NotFound();

        await SyncBlogImagesAsync(updatedBlog.Id, updatedBlog.Content, updatedBlog.HeroImageUrl);

        return Ok(ToBlogResponse(updatedBlog));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteBlog(int id)
    {
        var deleted = await _repository.DeleteAsync(id);
        if (deleted == null)
            return NotFound();

        await _db.BlogImages
            .Where(image => image.BlogId == id)
            .ExecuteDeleteAsync();

        return NoContent();
    }

    [HttpGet("images/{id}")]
    public async Task<IActionResult> GetImage(int id)
    {
        var image = await _db.BlogImages
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == id);

        if (image == null)
            return NotFound();

        return File(image.Data, image.ContentType);
    }

    [HttpPost("upload-image")]
    [Authorize(Roles = "admin")]
    [ApiExplorerSettings(IgnoreApi = true)]
    [RequestSizeLimit(MaxUploadImageSizeBytes)]
    public async Task<ActionResult<object>> UploadImage(IFormFile image)
    {
        if (image == null || image.Length == 0)
            return BadRequest("Image file is required.");

        if (image.Length > MaxUploadImageSizeBytes)
            return BadRequest($"Image size must be {MaxUploadImageSizeBytes / 1_000_000} MB or less.");

        if (!image.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
            return BadRequest("Only image files are allowed.");

        byte[] imageBytes;
        await using (var stream = new MemoryStream())
        {
            await image.CopyToAsync(stream);
            imageBytes = stream.ToArray();
        }

        var blogImage = new BlogImage
        {
            FileName = Path.GetFileName(image.FileName),
            ContentType = image.ContentType,
            Data = imageBytes,
            UploadedAt = DateTime.UtcNow
        };

        _db.BlogImages.Add(blogImage);
        await _db.SaveChangesAsync();

        return Ok(new { url = $"/api/Blogs/images/{blogImage.Id}" });
    }
}

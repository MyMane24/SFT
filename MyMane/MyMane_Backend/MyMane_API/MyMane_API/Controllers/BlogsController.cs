using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Contracts;
using MyMane_API.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Text.RegularExpressions;

namespace MyMane_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class BlogsController : Controller
    {
        private const long MaxUploadImageSizeBytes = 10_000_000;
        private readonly IRepository<Blog> _repository;
        private readonly MyManeDbContext _context;

        public BlogsController(IRepository<Blog> repository, MyManeDbContext context)
        {
            _repository = repository;
            _context = context;
        }

        private static object ToBlogResponse(Blog blog, int? blogNo = null)
        {
            var authorName = !string.IsNullOrWhiteSpace(blog.Author_Name)
                ? blog.Author_Name
                : blog.Author == null
                    ? null
                    : string.Join(" ", new[] { blog.Author.Firstname, blog.Author.Lastname }
                        .Where(value => !string.IsNullOrWhiteSpace(value)));
            var postDate = blog.Post_Date == default ? blog.Publish_Date : blog.Post_Date;

            return new
            {
                blog.Id,
                blog.Title,
                blog.Content,
                blog.Hero_Image_Url,
                blog.Author_Name,
                Post_Date = postDate,
                blog.Author_Id,
                Author = authorName,
                Publish_Date = postDate,
                Blog_No = blogNo,
                blog.Last_Updated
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
                    {
                        ids.Add(id);
                    }
                }
            }

            return ids;
        }

        private async Task SyncBlogImagesAsync(int blogId, string? content, string? heroImageUrl)
        {
            var referencedImageIds = ExtractBlogImageIds(content, heroImageUrl);

            if (referencedImageIds.Count > 0)
            {
                await _context.Blog_Images
                    .Where(image => referencedImageIds.Contains(image.Id))
                    .ExecuteUpdateAsync(setters => setters.SetProperty(image => image.Blog_Id, blogId));
            }

            await _context.Blog_Images
                .Where(image => image.Blog_Id == blogId && !referencedImageIds.Contains(image.Id))
                .ExecuteDeleteAsync();

            await _context.Blog_Images
                .Where(image => image.Blog_Id == null && !referencedImageIds.Contains(image.Id))
                .ExecuteDeleteAsync();
        }

        private async Task ResequenceBlogIdsAsync()
        {
            var connection = _context.Database.GetDbConnection();
            if (connection.State != System.Data.ConnectionState.Open)
            {
                await connection.OpenAsync();
            }

            await using var transaction = await connection.BeginTransactionAsync();

            async Task ExecuteAsync(string sql)
            {
                await using var command = connection.CreateCommand();
                command.Transaction = transaction;
                command.CommandText = sql;
                await command.ExecuteNonQueryAsync();
            }

            async Task<int> ExecuteIntAsync(string sql)
            {
                await using var command = connection.CreateCommand();
                command.Transaction = transaction;
                command.CommandText = sql;
                var value = await command.ExecuteScalarAsync();
                return Convert.ToInt32(value);
            }

            try
            {
                await ExecuteAsync("DROP TEMPORARY TABLE IF EXISTS blog_id_map");
                await ExecuteAsync(@"
                    CREATE TEMPORARY TABLE blog_id_map (
                        old_id INT NOT NULL PRIMARY KEY,
                        new_id INT NOT NULL UNIQUE
                    )");
                await ExecuteAsync(@"
                    INSERT INTO blog_id_map (old_id, new_id)
                    SELECT id, ROW_NUMBER() OVER (ORDER BY COALESCE(Post_Date, Publish_Date), id)
                    FROM blogs");

                await ExecuteAsync(@"
                    UPDATE blogs b
                    JOIN blog_id_map m ON b.id = m.old_id
                    SET b.id = -b.id
                    WHERE m.old_id <> m.new_id");

                await ExecuteAsync(@"
                    UPDATE media media_item
                    JOIN blog_id_map m ON media_item.Blog_Id = m.old_id
                    SET media_item.Blog_Id = m.new_id");

                await ExecuteAsync(@"
                    UPDATE blog_images blog_image
                    JOIN blog_id_map m ON blog_image.Blog_Id = m.old_id
                    SET blog_image.Blog_Id = m.new_id");

                await ExecuteAsync(@"
                    UPDATE saved_items saved_item
                    JOIN blog_id_map m ON saved_item.Blog_Id = m.old_id
                    SET saved_item.Blog_Id = m.new_id");

                await ExecuteAsync(@"
                    UPDATE blogs b
                    JOIN blog_id_map m ON b.id = -m.old_id
                    SET b.id = m.new_id");

                var nextBlogId = await ExecuteIntAsync("SELECT COALESCE(MAX(id) + 1, 1) FROM blogs");
                await ExecuteAsync($"ALTER TABLE blogs AUTO_INCREMENT = {nextBlogId}");

                await transaction.CommitAsync();
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        // GET: api/Blogs
        [HttpGet]
        public async Task<ActionResult<IEnumerable<object>>> GetBlogs()
        {
            var blogs = await _context.Blogs
                .Include(blog => blog.Author)
                .OrderByDescending(blog => blog.Publish_Date)
                .ToListAsync();

            return Ok(blogs.Select((blog, index) => ToBlogResponse(blog, index + 1)).ToList());
        }

        // GET: api/Blogs/5
        [HttpGet("{id}")]
        public async Task<ActionResult<object>> GetBlog(int id)
        {
            var blog = await _context.Blogs
                .Include(item => item.Author)
                .FirstOrDefaultAsync(item => item.Id == id);
            if (blog == null)
                return NotFound();

            return Ok(ToBlogResponse(blog));
        }

        // POST: api/Blogs
        [HttpPost]
        public async Task<ActionResult<Blog>> PostBlog(Blog blog)
        {
            blog.Title = blog.Title?.Trim() ?? "";
            blog.Author_Name = NormalizeText(blog.Author_Name);
            blog.Hero_Image_Url = NormalizeText(blog.Hero_Image_Url);
            blog.Post_Date = blog.Post_Date == default ? DateTime.UtcNow : blog.Post_Date;
            blog.Publish_Date = blog.Post_Date;
            blog.Last_Updated = DateTime.UtcNow;

            if (!blog.Author_Id.HasValue)
            {
                var userIdClaim = User.Claims.FirstOrDefault(c => c.Type == JwtRegisteredClaimNames.Sub || c.Type == "id" || c.Type == "Id");
                if (userIdClaim != null && int.TryParse(userIdClaim.Value, out var userId))
                {
                    blog.Author_Id = userId;
                }
            }

            var createdBlog = await _repository.AddAsync(blog);
            await ResequenceBlogIdsAsync();

            var resequencedBlog = await _context.Blogs
                .Include(item => item.Author)
                .Where(item => item.Title == createdBlog.Title && item.Post_Date == createdBlog.Post_Date)
                .OrderByDescending(item => item.Id)
                .FirstOrDefaultAsync();
            await SyncBlogImagesAsync(resequencedBlog?.Id ?? createdBlog.Id, createdBlog.Content, createdBlog.Hero_Image_Url);

            return CreatedAtAction(
                nameof(GetBlog),
                new { id = resequencedBlog?.Id ?? createdBlog.Id },
                ToBlogResponse(resequencedBlog ?? createdBlog));
        }

        // PUT: api/Blogs/5
        [HttpPut("{id}")]
        public async Task<IActionResult> PutBlog(int id, Blog blog)
        {
            if (id != blog.Id)
                return BadRequest("ID mismatch");

            // Fetch existing blog to preserve fields not provided in the update
            var existingBlog = await _context.Blogs.FirstOrDefaultAsync(b => b.Id == id);
            if (existingBlog == null)
                return NotFound();

            blog.Title = blog.Title?.Trim() ?? "";
            blog.Author_Name = NormalizeText(blog.Author_Name);

            // Preserve existing hero image URL if no new one is provided
            var normalizedHeroImageUrl = NormalizeText(blog.Hero_Image_Url);
            blog.Hero_Image_Url = normalizedHeroImageUrl ?? existingBlog.Hero_Image_Url;

            blog.Post_Date = blog.Post_Date == default ? DateTime.UtcNow : blog.Post_Date;
            blog.Publish_Date = blog.Post_Date;
            blog.Last_Updated = DateTime.UtcNow;

            var updatedBlog = await _repository.UpdateAsync(id, blog);
            if (updatedBlog == null)
                return NotFound();

            await SyncBlogImagesAsync(updatedBlog.Id, updatedBlog.Content, updatedBlog.Hero_Image_Url);

            return Ok(ToBlogResponse(updatedBlog));
        }

        // DELETE: api/Blogs/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteBlog(int id)
        {
            var deleted = await _repository.DeleteAsync(id);
            if (deleted == null)
                return NotFound();

            await _context.Blog_Images
                .Where(image => image.Blog_Id == id)
                .ExecuteDeleteAsync();
            await ResequenceBlogIdsAsync();

            return NoContent();
        }

        [HttpGet("images/{id}")]
        public async Task<IActionResult> GetImage(int id)
        {
            var image = await _context.Blog_Images
                .AsNoTracking()
                .FirstOrDefaultAsync(item => item.Id == id);

            if (image == null)
                return NotFound();

            return File(image.Data, image.Content_Type);
        }

        [HttpPost("upload-image")]
        [Authorize(Roles = "admin")]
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
                File_Name = Path.GetFileName(image.FileName),
                Content_Type = image.ContentType,
                Data = imageBytes,
                Uploaded_At = DateTime.UtcNow
            };

            _context.Blog_Images.Add(blogImage);
            await _context.SaveChangesAsync();

            return Ok(new { url = $"/api/Blogs/images/{blogImage.Id}" });
        }
    }
}

using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]

    public class ReviewsController : Controller
    {
        private readonly IRepository<Review> _repository;

        public ReviewsController(IRepository<Review> repository)
        {
            _repository = repository;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Review>>> GetAll()
        {
            return Ok(await _repository.GetAllAsync());
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Review>> Get(int id)
        {
            var review = await _repository.GetByIdAsync(id);
            if (review == null)
                return NotFound();
            return Ok(review);
        }

        [HttpPost]
        public async Task<ActionResult<Review>> Create(Review review)
        {
            await _repository.AddAsync(review);
            return CreatedAtAction(nameof(Get), new { id = review.Id }, review);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, Review review)
        {
            if (id != review.Id)
                return BadRequest();

            var exists = await _repository.GetByIdAsync(id);
            if (exists == null)
                return NotFound();

            await _repository.UpdateAsync(id,review);
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var review = await _repository.GetByIdAsync(id);
            if (review == null)
                return NotFound();

            await _repository.DeleteAsync(id);
            return NoContent();
        }
    }
}

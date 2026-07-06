using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PreferencesController : Controller
    {
        private readonly IRepository<Preference> _repository;

        public PreferencesController(IRepository<Preference> repository)
        {
            _repository = repository;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Preference>>> GetAll()
        {
            var preferences = await _repository.GetAllAsync();
            return Ok(preferences);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Preference>> GetById(int id)
        {
            var preference = await _repository.GetByIdAsync(id);
            if (preference == null)
                return NotFound();
            return Ok(preference);
        }

        [HttpPost]
        public async Task<ActionResult<Preference>> Create(Preference preference)
        {
            var created = await _repository.AddAsync(preference);
            return CreatedAtAction(nameof(GetById), new { id = created.PreferenceId }, created);
        }

        [HttpPut("{id}")]
        public async Task<ActionResult<Preference>> Update(int id, Preference preference)
        {
            if (id != preference.PreferenceId)
                return BadRequest("ID mismatch.");

            var updated = await _repository.UpdateAsync(id, preference);
            if (updated == null)
                return NotFound();

            return Ok(updated);
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> Delete(int id)
        {
            var deleted = await _repository.DeleteAsync(id);
            if (deleted == null)
                return NotFound();

            return NoContent();
        }
    }
}

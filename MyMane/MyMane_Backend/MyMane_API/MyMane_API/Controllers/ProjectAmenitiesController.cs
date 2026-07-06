using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProjectAmenitiesController : Controller
    {
        private readonly IRepository<ProjectAmenity> _repository;

        public ProjectAmenitiesController(IRepository<ProjectAmenity> repository)
        {
            _repository = repository;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<ProjectAmenity>>> GetAll()
        {
            return Ok(await _repository.GetAllAsync());
        }

        [HttpGet("{projectId}/{amenityId}")]
        public async Task<ActionResult<ProjectAmenity>> Get(int projectId, int amenityId)
        {
            var all = await _repository.GetAllAsync();
            var item = all.FirstOrDefault(p => p.Project_Id == projectId && p.Amenity_Id == amenityId);
            if (item == null)
                return NotFound();
            return Ok(item);
        }

        [HttpPost]
        public async Task<ActionResult<ProjectAmenity>> Create(ProjectAmenity projectAmenity)
        {
            await _repository.AddAsync(projectAmenity);
            return CreatedAtAction(nameof(Get), new { projectId = projectAmenity.Project_Id, amenityId = projectAmenity.Amenity_Id }, projectAmenity);
        }

        [HttpPut("{projectId}/{amenityId}")]
        public async Task<IActionResult> Update(int projectId, int amenityId, ProjectAmenity updated)
        {
            var all = await _repository.GetAllAsync();
            var existing = all.FirstOrDefault(p => p.Project_Id == projectId && p.Amenity_Id == amenityId);
            if (existing == null)
                return NotFound();
            await _repository.UpdateAsync(0, existing); // ID is unused in this case
            return NoContent();
        }

        [HttpDelete("{projectId}/{amenityId}")]
        public async Task<IActionResult> Delete(int projectId, int amenityId)
        {
            var all = await _repository.GetAllAsync();
            var item = all.FirstOrDefault(p => p.Project_Id == projectId && p.Amenity_Id == amenityId);
            if (item == null)
                return NotFound();

            await _repository.DeleteAsync(0); // Dummy ID, actual deletion uses instance
            return NoContent();
        }


    }
}

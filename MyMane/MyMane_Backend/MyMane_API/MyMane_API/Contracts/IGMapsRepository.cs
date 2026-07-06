using MyMane_API.Models;

namespace MyMane_API.Contracts
{
    public interface IGMapsRepository
    {
        Task<GMaps> AddAsync(GMaps gmaps);
        Task<List<GMaps>> GetAllAsync();
        Task<GMaps?> GetByIdAsync(int id);
        Task<GMaps?> UpdateAsync(int id, GMaps gmaps);
        Task<GMaps?> DeleteAsync(int id);
    }
}

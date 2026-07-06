using Google;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Contracts;
using MyMane_API.Models;
using System.Collections.Concurrent;

namespace MyMane_API.Services
{
    public class GMapsRepository : IGMapsRepository
    {
        private readonly MyManeDbContext _context;

        public GMapsRepository(MyManeDbContext context)
        {
            _context = context;
        }

        public async Task<GMaps> AddAsync(GMaps gmaps)
        {
            _context.GMaps.Add(gmaps);
            await _context.SaveChangesAsync();
            return gmaps;
        }

        public async Task<List<GMaps>> GetAllAsync()
        {
            return await _context.GMaps
                .OrderByDescending(g => g.CreatedAt)
                .ToListAsync();
        }

        public async Task<GMaps?> GetByIdAsync(int id)
        {
            return await _context.GMaps.FindAsync(id);
        }

        public async Task<GMaps?> UpdateAsync(int id, GMaps gmaps)
        {
            var existing = await _context.GMaps.FindAsync(id);
            if (existing == null) return null;

            existing.LocationName = gmaps.LocationName;
            existing.Latitude = gmaps.Latitude;
            existing.Longitude = gmaps.Longitude;
            existing.FullAddress = gmaps.FullAddress;
            existing.LocationId = gmaps.LocationId;

            await _context.SaveChangesAsync();
            return existing;
        }

        public async Task<GMaps?> DeleteAsync(int id)
        {
            var gmaps = await _context.GMaps.FindAsync(id);
            if (gmaps == null) return null;

            _context.GMaps.Remove(gmaps);
            await _context.SaveChangesAsync();
            return gmaps;
        }
    }
}

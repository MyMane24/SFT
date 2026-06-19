using Google.Apis.Auth.OAuth2;
using Google.Cloud.Storage.V1;
using Microsoft.Extensions.Options;
using MyMane.API.Models;

namespace MyMane.API.Services.Public
{
    public class GcsService
    {
        private readonly StorageClient? _storageClient;
        private readonly string _bucketName;
        private readonly bool _isConfigured;

        public GcsService(IOptions<GoogleCloudSettings> config)
        {
            var settings = config.Value;
            _bucketName = settings.BucketName ?? string.Empty;

            try
            {
                if (!string.IsNullOrWhiteSpace(settings.CredentialFilePath) && !string.IsNullOrWhiteSpace(_bucketName))
                {
                    var credential = GoogleCredential.FromFile(settings.CredentialFilePath);
                    _storageClient = StorageClient.Create(credential);
                    _isConfigured = true;
                    return;
                }
            }
            catch
            {
            }

            _storageClient = null;
            _isConfigured = false;
        }

        public async Task<string> UploadFileAsync(Stream fileStream, string fileName, string contentType, MediaType mediaType, int? blogId, int? projectId, int? propertyId)
        {
            if (!_isConfigured || _storageClient == null)
                throw new InvalidOperationException("GCS is not configured. Set GoogleCloud:CredentialFilePath and GoogleCloud:BucketName.");

            string baseFolder = GetBaseFolder(blogId, projectId, propertyId);
            string folder = mediaType.ToString().ToLower();
            string objectName = $"{baseFolder}/{folder}/{fileName}";

            await _storageClient.UploadObjectAsync(
                bucket: _bucketName,
                objectName: objectName,
                contentType: contentType,
                source: fileStream);

            return $"https://storage.googleapis.com/{_bucketName}/{objectName}";
        }

        public async Task DeleteFileAsync(string fileName, MediaType mediaType, int? blogId, int? projectId, int? propertyId)
        {
            if (!_isConfigured || _storageClient == null)
                throw new InvalidOperationException("GCS is not configured. Set GoogleCloud:CredentialFilePath and GoogleCloud:BucketName.");

            string baseFolder = GetBaseFolder(blogId, projectId, propertyId);
            string folder = mediaType.ToString().ToLower();
            string objectName = $"{baseFolder}/{folder}/{fileName}";

            await _storageClient.DeleteObjectAsync(_bucketName, objectName);
        }

        private string GetBaseFolder(int? blogId, int? projectId, int? propertyId)
        {
            if (blogId.HasValue)
                return "Blog";
            if (projectId.HasValue)
                return "Project";
            if (propertyId.HasValue)
                return "Property";

            throw new ArgumentException("One of blogId, projectId, or propertyId must be provided.");
        }
    }
}

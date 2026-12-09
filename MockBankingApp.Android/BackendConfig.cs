using System.Reflection;

namespace MockBankingApp.MockBankingApp.Android;

internal static class BackendConfig
{
    private const string MetadataKey = "BackendBaseUrl";

    public static string GetBaseUrl()
    {
        var configuredUrl = typeof(BackendConfig).Assembly
            .GetCustomAttributes<AssemblyMetadataAttribute>()
            .FirstOrDefault(attr => string.Equals(attr.Key, MetadataKey, StringComparison.Ordinal))
            ?.Value
            ?.Trim();

        if (string.IsNullOrWhiteSpace(configuredUrl) ||
            !Uri.TryCreate(configuredUrl, UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
        {
            throw new InvalidOperationException(
                $"Invalid BackendBaseUrl '{configuredUrl}'. Expected an absolute HTTP or HTTPS URL.");
        }

#if !DEBUG
        if (uri.Scheme != Uri.UriSchemeHttps)
        {
            throw new InvalidOperationException(
                $"Release builds require an HTTPS BackendBaseUrl, but received '{configuredUrl}'.");
        }
#endif

        return uri.AbsoluteUri.TrimEnd('/');
    }
}

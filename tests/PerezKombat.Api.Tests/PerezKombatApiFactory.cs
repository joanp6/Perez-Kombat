using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;

namespace PerezKombat.Api.Tests;

public sealed class PerezKombatApiFactory : WebApplicationFactory<Program>
{
    private readonly string _tempDirectory = Path.Combine(
        Path.GetTempPath(),
        "PerezKombat.Api.Tests",
        Guid.NewGuid().ToString("N"));

    private string DbPath => Path.Combine(_tempDirectory, "perezkombat-tests.db");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        Directory.CreateDirectory(_tempDirectory);

        builder.UseEnvironment("Development");
        builder.ConfigureAppConfiguration((_, configBuilder) =>
        {
            configBuilder.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = $"Data Source={DbPath}"
            });
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);

        if (!disposing)
        {
            return;
        }

        try
        {
            if (Directory.Exists(_tempDirectory))
            {
                Directory.Delete(_tempDirectory, recursive: true);
            }
        }
        catch
        {
            // Best-effort cleanup for temp test databases.
        }
    }
}

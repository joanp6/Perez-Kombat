using System.Security.Cryptography;
using System.Text;

namespace PerezKombat.Api.Services;

public class PasswordService
{
    public string Hash(string input)
    {
        using var sha = SHA256.Create();
        var bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(bytes);
    }

    public bool Verify(string input, string hash) => string.Equals(Hash(input), hash, StringComparison.OrdinalIgnoreCase);
}

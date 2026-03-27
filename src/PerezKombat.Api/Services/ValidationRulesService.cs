using PerezKombat.Api.Models;

namespace PerezKombat.Api.Services;

public class ValidationRulesService
{
    public bool CanValidate(User author, User validator)
    {
        if (author.Id == validator.Id)
        {
            return false;
        }

        return author.RoleKey switch
        {
            RoleKey.Small => validator.RoleKey == RoleKey.Middle,
            RoleKey.Middle => validator.RoleKey == RoleKey.Small,
            RoleKey.Big => validator.RoleKey is RoleKey.Small or RoleKey.Middle,
            _ => false
        };
    }
}

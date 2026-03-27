using Microsoft.EntityFrameworkCore;
using PerezKombat.Api.Models;
using PerezKombat.Api.Services;

namespace PerezKombat.Api.Data;

public static class SeedData
{
    public static async Task InitializeAsync(AppDbContext dbContext, PasswordService passwordService)
    {
        await dbContext.Database.EnsureCreatedAsync();

        if (!await dbContext.Users.AnyAsync())
        {
            var users = new[]
            {
                new User { Username = "Josep", DisplayName = "Titan Josep", RoleKey = RoleKey.Small, PasswordHash = passwordService.Hash("Silver") },
                new User { Username = "Joan", DisplayName = "Titan Joan", RoleKey = RoleKey.Middle, PasswordHash = passwordService.Hash("Sklen") },
                new User { Username = "big", DisplayName = "Titan Kevin", RoleKey = RoleKey.Big, PasswordHash = passwordService.Hash("big123") }
            };

            dbContext.Users.AddRange(users);
            await dbContext.SaveChangesAsync();

            dbContext.Characters.AddRange(
                new Character { UserId = users[0].Id, Name = "Titan Josep", AvatarStage = "novice" },
                new Character { UserId = users[1].Id, Name = "Titan Joan", AvatarStage = "novice" },
                new Character { UserId = users[2].Id, Name = "Titan Kevin", AvatarStage = "novice" });
        }

        if (!await dbContext.Challenges.AnyAsync())
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow.Date);
            var dayOfWeek = today.DayOfWeek == DayOfWeek.Sunday ? 7 : (int)today.DayOfWeek;
            var weekStart = today.AddDays(1 - dayOfWeek);
            var weekEnd = weekStart.AddDays(6);

            dbContext.Challenges.AddRange(
                new Challenge
                {
                    Title = "Cardio semanal",
                    Description = "Completa 120 minutos de cardio aprobado.",
                    Category = "cardio",
                    TargetValue = 120,
                    StartDate = weekStart,
                    EndDate = weekEnd,
                    BonusGeneralXp = 25,
                    BonusStatType = StatType.Endurance,
                    BonusStatXp = 20,
                    IsActive = true
                },
                new Challenge
                {
                    Title = "Estudio constante",
                    Description = "Acumula 90 minutos de estudio o lectura.",
                    Category = "study",
                    TargetValue = 90,
                    StartDate = weekStart,
                    EndDate = weekEnd,
                    BonusGeneralXp = 20,
                    BonusStatType = StatType.Intelligence,
                    BonusStatXp = 18,
                    IsActive = true
                },
                new Challenge
                {
                    Title = "Racha de disciplina",
                    Description = "Aprueba 4 actividades en la semana.",
                    Category = "consistency",
                    TargetValue = 4,
                    StartDate = weekStart,
                    EndDate = weekEnd,
                    BonusGeneralXp = 20,
                    BonusStatType = StatType.Discipline,
                    BonusStatXp = 18,
                    IsActive = true
                });
        }

        await dbContext.SaveChangesAsync();
    }
}

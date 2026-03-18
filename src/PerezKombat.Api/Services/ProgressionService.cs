using Microsoft.EntityFrameworkCore;
using PerezKombat.Api.Data;
using PerezKombat.Api.Models;

namespace PerezKombat.Api.Services;

public class ProgressionService(AppDbContext dbContext)
{
    public async Task ApplyApprovedActivityAsync(Activity activity, CancellationToken cancellationToken = default)
    {
        var character = await dbContext.Characters
            .Include(x => x.CosmeticUnlocks)
            .SingleAsync(x => x.UserId == activity.UserId, cancellationToken);

        character.TotalXp += activity.FinalGeneralXp;
        character.Level = CalculateLevel(character.TotalXp);

        ApplyStatXp(character, StatType.Physical, activity.FinalPhysicalXp);
        ApplyStatXp(character, StatType.Endurance, activity.FinalEnduranceXp);
        ApplyStatXp(character, StatType.Intelligence, activity.FinalIntelligenceXp);
        ApplyStatXp(character, StatType.Discipline, activity.FinalDisciplineXp);

        character.AvatarStage = character.Level switch
        {
            >= 10 => "elite",
            >= 5 => "advanced",
            _ => "novice"
        };

        UnlockCosmetics(character);
        await RefreshChallengesAsync(activity, character, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private static int CalculateLevel(int totalXp) => 1 + (totalXp / 100);

    private static int RequiredStatXp(int currentStat) => 50 + (currentStat * 15);

    private static void ApplyStatXp(Character character, StatType statType, int amount)
    {
        if (amount <= 0)
        {
            return;
        }

        switch (statType)
        {
            case StatType.Physical:
                character.PhysicalProgressXp += amount;
                while (character.PhysicalProgressXp >= RequiredStatXp(character.PhysicalStat))
                {
                    character.PhysicalProgressXp -= RequiredStatXp(character.PhysicalStat);
                    character.PhysicalStat += 1;
                }
                break;
            case StatType.Endurance:
                character.EnduranceProgressXp += amount;
                while (character.EnduranceProgressXp >= RequiredStatXp(character.EnduranceStat))
                {
                    character.EnduranceProgressXp -= RequiredStatXp(character.EnduranceStat);
                    character.EnduranceStat += 1;
                }
                break;
            case StatType.Intelligence:
                character.IntelligenceProgressXp += amount;
                while (character.IntelligenceProgressXp >= RequiredStatXp(character.IntelligenceStat))
                {
                    character.IntelligenceProgressXp -= RequiredStatXp(character.IntelligenceStat);
                    character.IntelligenceStat += 1;
                }
                break;
            case StatType.Discipline:
                character.DisciplineProgressXp += amount;
                while (character.DisciplineProgressXp >= RequiredStatXp(character.DisciplineStat))
                {
                    character.DisciplineProgressXp -= RequiredStatXp(character.DisciplineStat);
                    character.DisciplineStat += 1;
                }
                break;
        }
    }

    private static void UnlockCosmetics(Character character)
    {
        var unlocks = new List<(bool condition, string key, string slot)>
        {
            (character.Level >= 2, "starter-band", "wrist"),
            (character.Level >= 4, "focus-aura", "aura"),
            (character.Level >= 6, "champion-cape", "back")
        };

        foreach (var unlock in unlocks.Where(x => x.condition))
        {
            if (character.CosmeticUnlocks.Any(x => x.CosmeticKey == unlock.key))
            {
                continue;
            }

            character.CosmeticUnlocks.Add(new CosmeticUnlock
            {
                CosmeticKey = unlock.key,
                Slot = unlock.slot,
                IsEquipped = false,
                UnlockedAt = DateTimeOffset.UtcNow
            });
        }
    }

    private async Task RefreshChallengesAsync(Activity activity, Character character, CancellationToken cancellationToken)
    {
        var activeChallenges = await dbContext.Challenges
            .Where(x => x.IsActive)
            .ToListAsync(cancellationToken);

        foreach (var challenge in activeChallenges)
        {
            var progress = await dbContext.UserChallengeProgress
                .SingleOrDefaultAsync(x => x.UserId == activity.UserId && x.ChallengeId == challenge.Id, cancellationToken);

            if (progress is null)
            {
                progress = new UserChallengeProgress
                {
                    UserId = activity.UserId,
                    ChallengeId = challenge.Id,
                    TargetValue = challenge.TargetValue
                };
                dbContext.UserChallengeProgress.Add(progress);
            }

            progress.ProgressValue = await CalculateProgressValue(activity.UserId, challenge, cancellationToken);
            progress.TargetValue = challenge.TargetValue;

            if (progress.ProgressValue >= progress.TargetValue && progress.Status != ChallengeStatus.Completed)
            {
                progress.Status = ChallengeStatus.Completed;
                progress.CompletedAt = DateTimeOffset.UtcNow;
            }

            if (progress.Status == ChallengeStatus.Completed && !progress.RewardApplied)
            {
                character.TotalXp += challenge.BonusGeneralXp;
                ApplyStatXp(character, challenge.BonusStatType, challenge.BonusStatXp);
                progress.RewardApplied = true;
                character.Level = CalculateLevel(character.TotalXp);
                UnlockCosmetics(character);
            }
        }
    }

    private async Task<decimal> CalculateProgressValue(int userId, Challenge challenge, CancellationToken cancellationToken)
    {
        var approvedStatuses = new[] { ActivityStatus.Approved, ActivityStatus.ApprovedWithAdjustment };
        var activities = await dbContext.Activities
            .Where(x => x.UserId == userId && approvedStatuses.Contains(x.Status) && x.ActivityDate >= challenge.StartDate && x.ActivityDate <= challenge.EndDate)
            .ToListAsync(cancellationToken);

        return challenge.Category.ToLowerInvariant() switch
        {
            "cardio" => activities.Where(x => x.Category.Equals("cardio", StringComparison.OrdinalIgnoreCase)).Sum(x => x.AmountValue),
            "study" => activities.Where(x => x.Category.Equals("study", StringComparison.OrdinalIgnoreCase)).Sum(x => x.AmountValue),
            "consistency" => activities.Count,
            _ => activities.Where(x => x.Category.Equals(challenge.Category, StringComparison.OrdinalIgnoreCase)).Sum(x => x.AmountValue)
        };
    }
}

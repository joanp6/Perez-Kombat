using System.ComponentModel.DataAnnotations;

namespace PerezKombat.Api.Models;

public class User
{
    public int Id { get; set; }

    [MaxLength(50)]
    public string Username { get; set; } = string.Empty;

    [MaxLength(256)]
    public string PasswordHash { get; set; } = string.Empty;

    [MaxLength(120)]
    public string DisplayName { get; set; } = string.Empty;

    public RoleKey RoleKey { get; set; }

    public Character Character { get; set; } = null!;

    public List<Activity> Activities { get; set; } = [];
}

public class Character
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public string Name { get; set; } = string.Empty;
    public int Level { get; set; } = 1;
    public int TotalXp { get; set; }
    public int PhysicalStat { get; set; } = 1;
    public int EnduranceStat { get; set; } = 1;
    public int IntelligenceStat { get; set; } = 1;
    public int DisciplineStat { get; set; } = 1;
    public int PhysicalProgressXp { get; set; }
    public int EnduranceProgressXp { get; set; }
    public int IntelligenceProgressXp { get; set; }
    public int DisciplineProgressXp { get; set; }
    public string AvatarStage { get; set; } = "novice";
    public List<CosmeticUnlock> CosmeticUnlocks { get; set; } = [];
}

public class Activity
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public string Category { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public decimal AmountValue { get; set; }
    public string AmountUnit { get; set; } = string.Empty;
    public Intensity Intensity { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateOnly ActivityDate { get; set; }
    public ActivityStatus Status { get; set; } = ActivityStatus.Pending;
    public bool IsFreeActivity { get; set; }
    public int ProposedGeneralXp { get; set; }
    public int FinalGeneralXp { get; set; }
    public int ProposedPhysicalXp { get; set; }
    public int FinalPhysicalXp { get; set; }
    public int ProposedEnduranceXp { get; set; }
    public int FinalEnduranceXp { get; set; }
    public int ProposedIntelligenceXp { get; set; }
    public int FinalIntelligenceXp { get; set; }
    public int ProposedDisciplineXp { get; set; }
    public int FinalDisciplineXp { get; set; }
    public int? ValidatorUserId { get; set; }
    public User? ValidatorUser { get; set; }
    public string? ValidatorComment { get; set; }
    public DateTimeOffset? ValidatedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class Challenge
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public decimal TargetValue { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public int BonusGeneralXp { get; set; }
    public StatType BonusStatType { get; set; }
    public int BonusStatXp { get; set; }
    public bool IsActive { get; set; }
}

public class UserChallengeProgress
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public int ChallengeId { get; set; }
    public Challenge Challenge { get; set; } = null!;
    public decimal ProgressValue { get; set; }
    public decimal TargetValue { get; set; }
    public ChallengeStatus Status { get; set; } = ChallengeStatus.InProgress;
    public DateTimeOffset? CompletedAt { get; set; }
    public bool RewardApplied { get; set; }
}

public class CosmeticUnlock
{
    public int Id { get; set; }
    public int CharacterId { get; set; }
    public Character Character { get; set; } = null!;
    public string CosmeticKey { get; set; } = string.Empty;
    public string Slot { get; set; } = string.Empty;
    public DateTimeOffset UnlockedAt { get; set; } = DateTimeOffset.UtcNow;
    public bool IsEquipped { get; set; }
}

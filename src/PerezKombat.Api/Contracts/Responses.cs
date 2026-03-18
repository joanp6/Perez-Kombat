using PerezKombat.Api.Models;

namespace PerezKombat.Api.Contracts;

public record AuthResponse(string Token, UserSummaryResponse User);

public record UserSummaryResponse(int Id, string Username, string DisplayName, string RoleKey);

public record CharacterResponse(
    int UserId,
    string Name,
    int Level,
    int TotalXp,
    int PhysicalStat,
    int EnduranceStat,
    int IntelligenceStat,
    int DisciplineStat,
    string AvatarStage,
    IReadOnlyCollection<CosmeticResponse> Cosmetics);

public record CosmeticResponse(string CosmeticKey, string Slot, bool IsEquipped);

public record ActivityResponse(
    int Id,
    int UserId,
    string AuthorDisplayName,
    string Category,
    string Type,
    decimal AmountValue,
    string AmountUnit,
    string Intensity,
    string Title,
    string? Description,
    DateOnly ActivityDate,
    string Status,
    bool IsFreeActivity,
    int ProposedGeneralXp,
    int FinalGeneralXp,
    int ProposedPhysicalXp,
    int FinalPhysicalXp,
    int ProposedEnduranceXp,
    int FinalEnduranceXp,
    int ProposedIntelligenceXp,
    int FinalIntelligenceXp,
    int ProposedDisciplineXp,
    int FinalDisciplineXp,
    int? ValidatorUserId,
    string? ValidatorDisplayName,
    string? ValidatorComment,
    DateTimeOffset? ValidatedAt,
    DateTimeOffset CreatedAt);

public record HistoryItemResponse(
    int ActivityId,
    string Title,
    string Category,
    string Type,
    DateOnly ActivityDate,
    string Status,
    int FinalGeneralXp,
    int FinalPhysicalXp,
    int FinalEnduranceXp,
    int FinalIntelligenceXp,
    int FinalDisciplineXp,
    string? ValidatorComment);

public record RankingItemResponse(
    int UserId,
    string DisplayName,
    string CharacterName,
    int Level,
    int TotalXp,
    int SumStats,
    int PhysicalStat,
    int EnduranceStat,
    int IntelligenceStat,
    int DisciplineStat);

public record ChallengeResponse(
    int Id,
    string Title,
    string Description,
    string Category,
    decimal TargetValue,
    string StartDate,
    string EndDate,
    int BonusGeneralXp,
    string BonusStatType,
    int BonusStatXp,
    bool IsActive);

public record ChallengeProgressResponse(
    int ChallengeId,
    string Title,
    decimal ProgressValue,
    decimal TargetValue,
    string Status,
    bool RewardApplied);

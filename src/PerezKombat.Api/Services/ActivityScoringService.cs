using PerezKombat.Api.Models;

namespace PerezKombat.Api.Services;

public record ScoreProposal(
    bool IsFreeActivity,
    int GeneralXp,
    int PhysicalXp,
    int EnduranceXp,
    int IntelligenceXp,
    int DisciplineXp,
    string Title);

public class ActivityScoringService
{
    private static readonly Dictionary<string, (StatType primary, StatType secondary, decimal rate)> StructuredTable =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["cardio:bici"] = (StatType.Endurance, StatType.Discipline, 0.35m),
            ["cardio:correr"] = (StatType.Endurance, StatType.Physical, 0.40m),
            ["strength:gym"] = (StatType.Physical, StatType.Discipline, 0.45m),
            ["study:estudio"] = (StatType.Intelligence, StatType.Discipline, 0.30m),
            ["study:lectura"] = (StatType.Intelligence, StatType.Discipline, 0.25m),
            ["habit:rutina"] = (StatType.Discipline, StatType.Endurance, 0.20m)
        };

    public ScoreProposal Calculate(string category, string type, decimal amountValue, Intensity intensity, string? title)
    {
        var key = $"{category}:{type}";
        var normalizedTitle = string.IsNullOrWhiteSpace(title)
            ? $"{Capitalize(type)} {amountValue:0.##} {InferUnitSuffix(amountValue)}".Trim()
            : title.Trim();

        if (!StructuredTable.TryGetValue(key, out var rule))
        {
            return new ScoreProposal(true, 0, 0, 0, 0, 0, normalizedTitle);
        }

        var multiplier = intensity switch
        {
            Intensity.Low => 0.8m,
            Intensity.Medium => 1.0m,
            Intensity.High => 1.25m,
            _ => 1.0m
        };

        var total = Math.Max(5, (int)Math.Round(amountValue * rule.rate * multiplier, MidpointRounding.AwayFromZero));
        var primary = (int)Math.Round(total * 0.65m, MidpointRounding.AwayFromZero);
        var secondary = total - primary;

        return rule.primary switch
        {
            StatType.Physical => Build(false, total, primary, rule.secondary == StatType.Endurance ? secondary : 0, rule.secondary == StatType.Intelligence ? secondary : 0, rule.secondary == StatType.Discipline ? secondary : 0, normalizedTitle),
            StatType.Endurance => Build(false, total, rule.secondary == StatType.Physical ? secondary : 0, primary, rule.secondary == StatType.Intelligence ? secondary : 0, rule.secondary == StatType.Discipline ? secondary : 0, normalizedTitle),
            StatType.Intelligence => Build(false, total, rule.secondary == StatType.Physical ? secondary : 0, rule.secondary == StatType.Endurance ? secondary : 0, primary, rule.secondary == StatType.Discipline ? secondary : 0, normalizedTitle),
            StatType.Discipline => Build(false, total, rule.secondary == StatType.Physical ? secondary : 0, rule.secondary == StatType.Endurance ? secondary : 0, rule.secondary == StatType.Intelligence ? secondary : 0, primary, normalizedTitle),
            _ => Build(true, 0, 0, 0, 0, 0, normalizedTitle)
        };
    }

    private static ScoreProposal Build(bool isFree, int general, int physical, int endurance, int intelligence, int discipline, string title)
        => new(isFree, general, physical, endurance, intelligence, discipline, title);

    private static string Capitalize(string value)
        => string.IsNullOrWhiteSpace(value) ? string.Empty : char.ToUpperInvariant(value[0]) + value[1..];

    private static string InferUnitSuffix(decimal amountValue) => amountValue == 1 ? "unidad" : "unidades";
}

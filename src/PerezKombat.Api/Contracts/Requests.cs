using System.ComponentModel.DataAnnotations;
using PerezKombat.Api.Models;

namespace PerezKombat.Api.Contracts;

public class LoginRequest
{
    [Required]
    public string Username { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public class CreateActivityRequest
{
    [Required]
    public string Category { get; set; } = string.Empty;

    [Required]
    public string Type { get; set; } = string.Empty;

    [Range(0.1, 100000)]
    public decimal AmountValue { get; set; }

    [Required]
    public string AmountUnit { get; set; } = string.Empty;

    [Required]
    public Intensity Intensity { get; set; }

    public string? Title { get; set; }
    public string? Description { get; set; }

    [Required]
    public DateOnly ActivityDate { get; set; }
}

public class AdjustActivityRequest
{
    [Range(0, 100000)]
    public int FinalGeneralXp { get; set; }

    [Range(0, 100000)]
    public int FinalPhysicalXp { get; set; }

    [Range(0, 100000)]
    public int FinalEnduranceXp { get; set; }

    [Range(0, 100000)]
    public int FinalIntelligenceXp { get; set; }

    [Range(0, 100000)]
    public int FinalDisciplineXp { get; set; }

    public string? Comment { get; set; }
}

public class RejectActivityRequest
{
    [Required]
    public string Comment { get; set; } = string.Empty;
}

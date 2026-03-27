namespace PerezKombat.Api.Models;

public enum RoleKey
{
    Small = 1,
    Middle = 2,
    Big = 3
}

public enum ActivityStatus
{
    Pending = 1,
    Approved = 2,
    ApprovedWithAdjustment = 3,
    Rejected = 4
}

public enum Intensity
{
    Low = 1,
    Medium = 2,
    High = 3
}

public enum StatType
{
    Physical = 1,
    Endurance = 2,
    Intelligence = 3,
    Discipline = 4
}

public enum ChallengeStatus
{
    InProgress = 1,
    Completed = 2
}

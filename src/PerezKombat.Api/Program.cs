using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PerezKombat.Api.Contracts;
using PerezKombat.Api.Data;
using PerezKombat.Api.Models;
using PerezKombat.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection("Jwt"));
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddEndpointsApiExplorer();
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
});
builder.Services.AddSwaggerGen();
builder.Services.AddScoped<PasswordService>();
builder.Services.AddScoped<TokenService>();
builder.Services.AddScoped<ActivityScoringService>();
builder.Services.AddScoped<ValidationRulesService>();
builder.Services.AddScoped<ProgressionService>();

var jwt = builder.Configuration.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key));

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwt.Issuer,
            ValidAudience = jwt.Audience,
            IssuerSigningKey = signingKey
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddCors(options =>
{
    options.AddPolicy("frontend", policy =>
        policy.AllowAnyHeader().AllowAnyMethod().AllowAnyOrigin());
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var passwordService = scope.ServiceProvider.GetRequiredService<PasswordService>();
    await SeedData.InitializeAsync(db, passwordService);
}

app.UseSwagger();
app.UseSwaggerUI();
app.UseCors("frontend");
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

app.MapPost("/api/auth/login", async (LoginRequest request, AppDbContext db, PasswordService passwordService, TokenService tokenService) =>
{
    var normalizedUsername = request.Username.Trim().ToLowerInvariant();
    var user = await db.Users.SingleOrDefaultAsync(x => x.Username.ToLower() == normalizedUsername);
    if (user is null || !passwordService.Verify(request.Password, user.PasswordHash))
    {
        return Results.Unauthorized();
    }

    var token = tokenService.CreateToken(user);
    return Results.Ok(new AuthResponse(token, user.ToSummary()));
});

app.MapGet("/api/users", async (AppDbContext db) =>
{
    var users = await db.Users
        .OrderBy(x => x.Id)
        .Select(x => new UserSummaryResponse(x.Id, x.Username, x.DisplayName, x.RoleKey.ToString().ToLowerInvariant()))
        .ToListAsync();

    return Results.Ok(users);
}).RequireAuthorization();

app.MapGet("/api/users/me", async (ClaimsPrincipal principal, AppDbContext db) =>
{
    var user = await db.Users.FindAsync(principal.GetUserId());
    return user is null ? Results.NotFound() : Results.Ok(user.ToSummary());
}).RequireAuthorization();

app.MapGet("/api/characters/me", async (ClaimsPrincipal principal, AppDbContext db) =>
{
    var character = await db.Characters
        .Include(x => x.CosmeticUnlocks)
        .SingleAsync(x => x.UserId == principal.GetUserId());

    return Results.Ok(character.ToResponse());
}).RequireAuthorization();

app.MapGet("/api/characters/ranking", async (AppDbContext db) =>
{
    var ranking = await db.Characters
        .Include(x => x.User)
        .AsNoTracking()
        .ToListAsync();

    var ordered = ranking
        .Select(x => new RankingItemResponse(
            x.UserId,
            x.User.DisplayName,
            x.Name,
            x.Level,
            x.TotalXp,
            x.PhysicalStat + x.EnduranceStat + x.IntelligenceStat + x.DisciplineStat,
            x.PhysicalStat,
            x.EnduranceStat,
            x.IntelligenceStat,
            x.DisciplineStat))
        .OrderByDescending(x => x.Level)
        .ThenByDescending(x => x.TotalXp)
        .ThenByDescending(x => x.SumStats)
        .ToList();

    return Results.Ok(ordered);
}).RequireAuthorization();

app.MapPost("/api/activities", async (CreateActivityRequest request, ClaimsPrincipal principal, AppDbContext db, ActivityScoringService scoringService) =>
{
    var userId = principal.GetUserId();
    var proposal = scoringService.Calculate(request.Category.Trim().ToLowerInvariant(), request.Type.Trim().ToLowerInvariant(), request.AmountValue, request.Intensity, request.Title);

    var activity = new Activity
    {
        UserId = userId,
        Category = request.Category.Trim().ToLowerInvariant(),
        Type = request.Type.Trim().ToLowerInvariant(),
        AmountValue = request.AmountValue,
        AmountUnit = request.AmountUnit.Trim().ToLowerInvariant(),
        Intensity = request.Intensity,
        Title = proposal.Title,
        Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
        ActivityDate = request.ActivityDate,
        IsFreeActivity = proposal.IsFreeActivity,
        ProposedGeneralXp = proposal.GeneralXp,
        FinalGeneralXp = 0,
        ProposedPhysicalXp = proposal.PhysicalXp,
        FinalPhysicalXp = 0,
        ProposedEnduranceXp = proposal.EnduranceXp,
        FinalEnduranceXp = 0,
        ProposedIntelligenceXp = proposal.IntelligenceXp,
        FinalIntelligenceXp = 0,
        ProposedDisciplineXp = proposal.DisciplineXp,
        FinalDisciplineXp = 0
    };

    db.Activities.Add(activity);
    await db.SaveChangesAsync();

    activity = await db.Activities.Include(x => x.User).SingleAsync(x => x.Id == activity.Id);
    return Results.Created($"/api/activities/{activity.Id}", activity.ToResponse());
}).RequireAuthorization();

app.MapGet("/api/activities/me", async (ClaimsPrincipal principal, AppDbContext db) =>
{
    var items = await db.Activities
        .Include(x => x.User)
        .Include(x => x.ValidatorUser)
        .Where(x => x.UserId == principal.GetUserId())
        .ToListAsync();

    var ordered = items
        .OrderByDescending(x => x.ActivityDate)
        .ThenByDescending(x => x.CreatedAt);

    return Results.Ok(ordered.Select(x => x.ToResponse()));
}).RequireAuthorization();

app.MapGet("/api/activities/pending-validation", async (ClaimsPrincipal principal, AppDbContext db, ValidationRulesService rulesService) =>
{
    var currentUser = await db.Users.SingleAsync(x => x.Id == principal.GetUserId());
    var items = await db.Activities
        .Include(x => x.User)
        .Include(x => x.ValidatorUser)
        .Where(x => x.Status == ActivityStatus.Pending)
        .ToListAsync();

    var filtered = items
        .Where(x => rulesService.CanValidate(x.User, currentUser))
        .OrderByDescending(x => x.CreatedAt)
        .Select(x => x.ToResponse());

    return Results.Ok(filtered);
}).RequireAuthorization();

app.MapGet("/api/activities/{id:int}", async (int id, ClaimsPrincipal principal, AppDbContext db, ValidationRulesService rulesService) =>
{
    var currentUser = await db.Users.SingleAsync(x => x.Id == principal.GetUserId());
    var activity = await db.Activities
        .Include(x => x.User)
        .Include(x => x.ValidatorUser)
        .SingleOrDefaultAsync(x => x.Id == id);

    if (activity is null)
    {
        return Results.NotFound();
    }

    var canAccess = activity.UserId == currentUser.Id || rulesService.CanValidate(activity.User, currentUser) || activity.ValidatorUserId == currentUser.Id;
    return canAccess ? Results.Ok(activity.ToResponse()) : Results.Forbid();
}).RequireAuthorization();

app.MapPost("/api/activities/{id:int}/approve", async (int id, ClaimsPrincipal principal, AppDbContext db, ValidationRulesService rulesService, ProgressionService progressionService) =>
{
    var validator = await db.Users.SingleAsync(x => x.Id == principal.GetUserId());
    var activity = await db.Activities.Include(x => x.User).SingleOrDefaultAsync(x => x.Id == id);
    if (activity is null)
    {
        return Results.NotFound();
    }

    if (activity.Status != ActivityStatus.Pending)
    {
        return Results.BadRequest(new { message = "Solo se pueden validar actividades pendientes." });
    }

    if (!rulesService.CanValidate(activity.User, validator))
    {
        return Results.Json(new { message = "No puedes validar esta actividad." }, statusCode: StatusCodes.Status403Forbidden);
    }

    if (activity.IsFreeActivity)
    {
        return Results.BadRequest(new { message = "Las actividades libres requieren aprobacion con ajuste manual." });
    }

    activity.Status = ActivityStatus.Approved;
    activity.ValidatorUserId = validator.Id;
    activity.ValidatedAt = DateTimeOffset.UtcNow;
    activity.FinalGeneralXp = activity.ProposedGeneralXp;
    activity.FinalPhysicalXp = activity.ProposedPhysicalXp;
    activity.FinalEnduranceXp = activity.ProposedEnduranceXp;
    activity.FinalIntelligenceXp = activity.ProposedIntelligenceXp;
    activity.FinalDisciplineXp = activity.ProposedDisciplineXp;

    await db.SaveChangesAsync();
    await progressionService.ApplyApprovedActivityAsync(activity);

    activity = await db.Activities.Include(x => x.User).Include(x => x.ValidatorUser).SingleAsync(x => x.Id == id);
    return Results.Ok(activity.ToResponse());
}).RequireAuthorization();

app.MapPost("/api/activities/{id:int}/adjust", async (int id, AdjustActivityRequest request, ClaimsPrincipal principal, AppDbContext db, ValidationRulesService rulesService, ProgressionService progressionService) =>
{
    var validator = await db.Users.SingleAsync(x => x.Id == principal.GetUserId());
    var activity = await db.Activities.Include(x => x.User).SingleOrDefaultAsync(x => x.Id == id);
    if (activity is null)
    {
        return Results.NotFound();
    }

    if (activity.Status != ActivityStatus.Pending)
    {
        return Results.BadRequest(new { message = "Solo se pueden validar actividades pendientes." });
    }

    if (!rulesService.CanValidate(activity.User, validator))
    {
        return Results.Json(new { message = "No puedes validar esta actividad." }, statusCode: StatusCodes.Status403Forbidden);
    }

    if (!activity.IsFreeActivity)
    {
        return Results.BadRequest(new { message = "Solo las actividades libres requieren aprobacion con ajuste manual." });
    }

    activity.Status = ActivityStatus.ApprovedWithAdjustment;
    activity.ValidatorUserId = validator.Id;
    activity.ValidatedAt = DateTimeOffset.UtcNow;
    activity.ValidatorComment = string.IsNullOrWhiteSpace(request.Comment) ? null : request.Comment.Trim();
    activity.FinalGeneralXp = request.FinalGeneralXp;
    activity.FinalPhysicalXp = request.FinalPhysicalXp;
    activity.FinalEnduranceXp = request.FinalEnduranceXp;
    activity.FinalIntelligenceXp = request.FinalIntelligenceXp;
    activity.FinalDisciplineXp = request.FinalDisciplineXp;

    await db.SaveChangesAsync();
    await progressionService.ApplyApprovedActivityAsync(activity);

    activity = await db.Activities.Include(x => x.User).Include(x => x.ValidatorUser).SingleAsync(x => x.Id == id);
    return Results.Ok(activity.ToResponse());
}).RequireAuthorization();

app.MapPost("/api/activities/{id:int}/reject", async (int id, RejectActivityRequest request, ClaimsPrincipal principal, AppDbContext db, ValidationRulesService rulesService) =>
{
    var validator = await db.Users.SingleAsync(x => x.Id == principal.GetUserId());
    var activity = await db.Activities.Include(x => x.User).SingleOrDefaultAsync(x => x.Id == id);
    if (activity is null)
    {
        return Results.NotFound();
    }

    if (activity.Status != ActivityStatus.Pending)
    {
        return Results.BadRequest(new { message = "Solo se pueden validar actividades pendientes." });
    }

    if (!rulesService.CanValidate(activity.User, validator))
    {
        return Results.Json(new { message = "No puedes validar esta actividad." }, statusCode: StatusCodes.Status403Forbidden);
    }

    activity.Status = ActivityStatus.Rejected;
    activity.ValidatorUserId = validator.Id;
    activity.ValidatedAt = DateTimeOffset.UtcNow;
    activity.ValidatorComment = request.Comment.Trim();

    await db.SaveChangesAsync();
    activity = await db.Activities.Include(x => x.User).Include(x => x.ValidatorUser).SingleAsync(x => x.Id == id);
    return Results.Ok(activity.ToResponse());
}).RequireAuthorization();

app.MapGet("/api/challenges/active", async (AppDbContext db) =>
{
    var challenges = await db.Challenges
        .Where(x => x.IsActive)
        .OrderBy(x => x.Id)
        .ToListAsync();

    return Results.Ok(challenges.Select(x => x.ToResponse()));
}).RequireAuthorization();

app.MapGet("/api/challenges/progress", async (ClaimsPrincipal principal, AppDbContext db) =>
{
    var userId = principal.GetUserId();
    var activeChallenges = await db.Challenges
        .Where(x => x.IsActive)
        .OrderBy(x => x.Id)
        .ToListAsync();

    var progressByChallengeId = await db.UserChallengeProgress
        .Include(x => x.Challenge)
        .Where(x => x.UserId == userId)
        .ToDictionaryAsync(x => x.ChallengeId);

    var response = activeChallenges.Select(challenge =>
    {
        if (progressByChallengeId.TryGetValue(challenge.Id, out var progress))
        {
            return progress.ToResponse();
        }

        return new ChallengeProgressResponse(
            challenge.Id,
            challenge.Title,
            0,
            challenge.TargetValue,
            "inprogress",
            false);
    });

    return Results.Ok(response);
}).RequireAuthorization();

app.MapGet("/api/history/me", async (ClaimsPrincipal principal, AppDbContext db) =>
{
    var items = await db.Activities
        .Where(x => x.UserId == principal.GetUserId())
        .ToListAsync();

    var ordered = items
        .OrderByDescending(x => x.ActivityDate)
        .ThenByDescending(x => x.CreatedAt);

    return Results.Ok(ordered.Select(x => x.ToHistoryItem()));
}).RequireAuthorization();

app.Run();

static class MappingExtensions
{
    public static int GetUserId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? principal.FindFirstValue(JwtRegisteredClaimNames.Sub);
        return int.TryParse(value, out var id) ? id : 0;
    }

    public static UserSummaryResponse ToSummary(this User user) =>
        new(user.Id, user.Username, user.DisplayName, user.RoleKey.ToString().ToLowerInvariant());

    public static CharacterResponse ToResponse(this Character character) =>
        new(
            character.UserId,
            character.Name,
            character.Level,
            character.TotalXp,
            character.PhysicalStat,
            character.EnduranceStat,
            character.IntelligenceStat,
            character.DisciplineStat,
            character.AvatarStage,
            character.CosmeticUnlocks
                .OrderBy(x => x.CosmeticKey)
                .Select(x => new CosmeticResponse(x.CosmeticKey, x.Slot, x.IsEquipped))
                .ToArray());

    public static ActivityResponse ToResponse(this Activity activity) =>
        new(
            activity.Id,
            activity.UserId,
            activity.User.DisplayName,
            activity.Category,
            activity.Type,
            activity.AmountValue,
            activity.AmountUnit,
            activity.Intensity.ToString().ToLowerInvariant(),
            activity.Title,
            activity.Description,
            activity.ActivityDate,
            activity.Status switch
            {
                ActivityStatus.ApprovedWithAdjustment => "adjusted",
                _ => activity.Status.ToString().ToLowerInvariant()
            },
            activity.IsFreeActivity,
            activity.ProposedGeneralXp,
            activity.FinalGeneralXp,
            activity.ProposedPhysicalXp,
            activity.FinalPhysicalXp,
            activity.ProposedEnduranceXp,
            activity.FinalEnduranceXp,
            activity.ProposedIntelligenceXp,
            activity.FinalIntelligenceXp,
            activity.ProposedDisciplineXp,
            activity.FinalDisciplineXp,
            activity.ValidatorUserId,
            activity.ValidatorUser?.DisplayName,
            activity.ValidatorComment,
            activity.ValidatedAt,
            activity.CreatedAt);

    public static ChallengeResponse ToResponse(this Challenge challenge) =>
        new(
            challenge.Id,
            challenge.Title,
            challenge.Description,
            challenge.Category,
            challenge.TargetValue,
            challenge.StartDate.ToString("yyyy-MM-dd"),
            challenge.EndDate.ToString("yyyy-MM-dd"),
            challenge.BonusGeneralXp,
            challenge.BonusStatType.ToString().ToLowerInvariant(),
            challenge.BonusStatXp,
            challenge.IsActive);

    public static ChallengeProgressResponse ToResponse(this UserChallengeProgress progress) =>
        new(
            progress.ChallengeId,
            progress.Challenge.Title,
            progress.ProgressValue,
            progress.TargetValue,
            progress.Status.ToString().ToLowerInvariant(),
            progress.RewardApplied);

    public static HistoryItemResponse ToHistoryItem(this Activity activity) =>
        new(
            activity.Id,
            activity.Title,
            activity.Category,
            activity.Type,
            activity.ActivityDate,
            activity.Status switch
            {
                ActivityStatus.ApprovedWithAdjustment => "adjusted",
                _ => activity.Status.ToString().ToLowerInvariant()
            },
            activity.FinalGeneralXp,
            activity.FinalPhysicalXp,
            activity.FinalEnduranceXp,
            activity.FinalIntelligenceXp,
            activity.FinalDisciplineXp,
            activity.ValidatorComment);
}

public partial class Program;

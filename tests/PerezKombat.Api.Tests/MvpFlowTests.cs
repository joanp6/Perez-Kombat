using System.Net.Http.Headers;
using System.Net.Http.Json;
using PerezKombat.Api.Contracts;
using Xunit;

namespace PerezKombat.Api.Tests;

public class MvpFlowTests
{
    private static readonly DateOnly TestDate = new(2026, 3, 21);

    [Fact]
    public async Task SmallCanValidateMiddle_AndApproveStructuredActivity_AppliesProgress()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var small = await LoginAsync(client, "small", "small123");
        var middle = await LoginAsync(client, "middle", "middle123");
        var before = await GetAsync<CharacterResponse>(client, "/api/characters/me", middle.Token);

        var activity = await CreateActivityAsync(client, middle.Token, "cardio", "bici", 30, "Middle cardio");
        var pending = await GetListAsync<ActivityResponse>(client, "/api/activities/pending-validation", small.Token);

        Assert.Contains(pending, x => x.Id == activity.Id);

        var approved = await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/approve", null, small.Token);
        var after = await GetAsync<CharacterResponse>(client, "/api/characters/me", middle.Token);

        Assert.Equal("approved", approved.Status);
        Assert.Equal(before.TotalXp + approved.FinalGeneralXp, after.TotalXp);
    }

    [Fact]
    public async Task MiddleCanValidateSmall_AndApproveStructuredActivity_AppliesProgress()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var small = await LoginAsync(client, "small", "small123");
        var middle = await LoginAsync(client, "middle", "middle123");
        var before = await GetAsync<CharacterResponse>(client, "/api/characters/me", small.Token);

        var activity = await CreateActivityAsync(client, small.Token, "study", "estudio", 40, "Small study");
        var pending = await GetListAsync<ActivityResponse>(client, "/api/activities/pending-validation", middle.Token);

        Assert.Contains(pending, x => x.Id == activity.Id);

        var approved = await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/approve", null, middle.Token);
        var after = await GetAsync<CharacterResponse>(client, "/api/characters/me", small.Token);

        Assert.Equal("approved", approved.Status);
        Assert.Equal(before.TotalXp + approved.FinalGeneralXp, after.TotalXp);
    }

    [Theory]
    [InlineData("small", "small123")]
    [InlineData("middle", "middle123")]
    public async Task BigCanBeValidatedByAllowedRoles(string validatorUsername, string validatorPassword)
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var big = await LoginAsync(client, "big", "big123");
        var validator = await LoginAsync(client, validatorUsername, validatorPassword);

        var activity = await CreateActivityAsync(client, big.Token, "strength", "gym", 20, $"Big strength approved by {validatorUsername}");
        var pending = await GetListAsync<ActivityResponse>(client, "/api/activities/pending-validation", validator.Token);

        Assert.Contains(pending, x => x.Id == activity.Id);

        var approved = await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/approve", null, validator.Token);
        Assert.Equal("approved", approved.Status);
    }

    [Fact]
    public async Task AdjustFreeActivity_AppliesProgress()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var big = await LoginAsync(client, "big", "big123");
        var small = await LoginAsync(client, "small", "small123");
        var before = await GetAsync<CharacterResponse>(client, "/api/characters/me", big.Token);

        var activity = await CreateActivityAsync(client, big.Token, "free", "libre", 25, "Big free activity");
        var adjusted = await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/adjust", new
        {
            finalGeneralXp = 14,
            finalPhysicalXp = 6,
            finalEnduranceXp = 4,
            finalIntelligenceXp = 2,
            finalDisciplineXp = 2,
            comment = "Ajuste manual de prueba"
        }, small.Token);
        var after = await GetAsync<CharacterResponse>(client, "/api/characters/me", big.Token);

        Assert.Equal("adjusted", adjusted.Status);
        Assert.Equal("Ajuste manual de prueba", adjusted.ValidatorComment);
        Assert.Equal(before.TotalXp + adjusted.FinalGeneralXp, after.TotalXp);
    }

    [Fact]
    public async Task RejectDoesNotApplyProgress()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var middle = await LoginAsync(client, "middle", "middle123");
        var small = await LoginAsync(client, "small", "small123");
        var activity = await CreateActivityAsync(client, middle.Token, "habit", "rutina", 15, "Rejected activity");
        var before = await GetAsync<CharacterResponse>(client, "/api/characters/me", middle.Token);

        var rejected = await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/reject", new
        {
            comment = "No procede"
        }, small.Token);
        var after = await GetAsync<CharacterResponse>(client, "/api/characters/me", middle.Token);

        Assert.Equal("rejected", rejected.Status);
        Assert.Equal(before.TotalXp, after.TotalXp);
    }

    [Fact]
    public async Task HistoryReturnsFinalStatuses()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var big = await LoginAsync(client, "big", "big123");
        var small = await LoginAsync(client, "small", "small123");

        var approvedActivity = await CreateActivityAsync(client, big.Token, "strength", "gym", 18, "History approved");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{approvedActivity.Id}/approve", null, small.Token);

        var adjustedActivity = await CreateActivityAsync(client, big.Token, "free", "libre", 20, "History adjusted");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{adjustedActivity.Id}/adjust", new
        {
            finalGeneralXp = 12,
            finalPhysicalXp = 0,
            finalEnduranceXp = 0,
            finalIntelligenceXp = 6,
            finalDisciplineXp = 2,
            comment = "Ajustada en history"
        }, small.Token);

        var rejectedActivity = await CreateActivityAsync(client, big.Token, "study", "lectura", 15, "History rejected");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{rejectedActivity.Id}/reject", new
        {
            comment = "Rechazada en history"
        }, small.Token);

        var history = await GetListAsync<HistoryItemResponse>(client, "/api/history/me", big.Token);

        Assert.Contains(history, x => x.ActivityId == approvedActivity.Id && x.Status == "approved");
        Assert.Contains(history, x => x.ActivityId == adjustedActivity.Id && x.Status == "adjusted" && x.ValidatorComment == "Ajustada en history");
        Assert.Contains(history, x => x.ActivityId == rejectedActivity.Id && x.Status == "rejected" && x.ValidatorComment == "Rechazada en history");
    }

    [Fact]
    public async Task RankingReturnsOrderByLevelThenTotalXpThenSumStats()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var small = await LoginAsync(client, "small", "small123");
        var middle = await LoginAsync(client, "middle", "middle123");
        var big = await LoginAsync(client, "big", "big123");

        var smallFree = await CreateActivityAsync(client, small.Token, "free", "libre", 20, "Ranking small");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{smallFree.Id}/adjust", new
        {
            finalGeneralXp = 20,
            finalPhysicalXp = 70,
            finalEnduranceXp = 0,
            finalIntelligenceXp = 0,
            finalDisciplineXp = 0,
            comment = "Ranking small"
        }, middle.Token);

        var middleFree = await CreateActivityAsync(client, middle.Token, "free", "libre", 20, "Ranking middle");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{middleFree.Id}/adjust", new
        {
            finalGeneralXp = 20,
            finalPhysicalXp = 0,
            finalEnduranceXp = 0,
            finalIntelligenceXp = 0,
            finalDisciplineXp = 0,
            comment = "Ranking middle"
        }, small.Token);

        var bigFree = await CreateActivityAsync(client, big.Token, "free", "libre", 10, "Ranking big");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{bigFree.Id}/adjust", new
        {
            finalGeneralXp = 10,
            finalPhysicalXp = 0,
            finalEnduranceXp = 0,
            finalIntelligenceXp = 0,
            finalDisciplineXp = 0,
            comment = "Ranking big"
        }, small.Token);

        var ranking = await GetListAsync<RankingItemResponse>(client, "/api/characters/ranking", small.Token);

        Assert.Equal(3, ranking.Count);
        Assert.Equal("Hermano pequeno", ranking[0].DisplayName);
        Assert.Equal("Hermano mediano", ranking[1].DisplayName);
        Assert.Equal("Hermano mayor", ranking[2].DisplayName);
        Assert.Equal(5, ranking[0].SumStats);
        Assert.Equal(4, ranking[1].SumStats);
    }

    private static async Task<AuthResponse> LoginAsync(HttpClient client, string username, string password)
    {
        using var response = await client.PostAsJsonAsync("/api/auth/login", new
        {
            username,
            password
        });

        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<AuthResponse>())!;
    }

    private static async Task<ActivityResponse> CreateActivityAsync(HttpClient client, string token, string category, string type, decimal amountValue, string title)
    {
        return await PostAsync<ActivityResponse>(client, "/api/activities", new
        {
            category,
            type,
            amountValue,
            amountUnit = "minutes",
            intensity = "medium",
            title,
            description = title,
            activityDate = TestDate
        }, token);
    }

    private static async Task<T> GetAsync<T>(HttpClient client, string path, string token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, path);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        using var response = await client.SendAsync(request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<T>())!;
    }

    private static async Task<List<T>> GetListAsync<T>(HttpClient client, string path, string token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, path);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        using var response = await client.SendAsync(request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<List<T>>()) ?? [];
    }

    private static async Task<T> PostAsync<T>(HttpClient client, string path, object? body, string token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, path);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        if (body is not null)
        {
            request.Content = JsonContent.Create(body);
        }

        using var response = await client.SendAsync(request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<T>())!;
    }
}

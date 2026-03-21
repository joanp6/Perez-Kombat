using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using PerezKombat.Api.Contracts;
using Xunit;

namespace PerezKombat.Api.Tests;

public class ValidationGuardrailTests
{
    private static readonly DateOnly TestDate = new(2026, 3, 21);
    private const string PendingOnlyMessage = "Solo se pueden validar actividades pendientes.";
    private const string FreeOnlyMessage = "Solo las actividades libres requieren aprobacion con ajuste manual.";
    private const string FreeApproveMessage = "Las actividades libres requieren aprobacion con ajuste manual.";
    private const string ForbiddenValidationMessage = "No puedes validar esta actividad.";

    [Fact]
    public async Task ApproveTwice_IsRejectedWithConsistentError()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var middle = await LoginAsync(client, "middle", "middle123");
        var small = await LoginAsync(client, "small", "small123");

        var activity = await CreateActivityAsync(client, middle.Token, "cardio", "bici", 30, "Approve twice");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/approve", null, small.Token);

        using var response = await PostForResponseAsync(client, $"/api/activities/{activity.Id}/approve", null, small.Token);
        await AssertErrorAsync(response, HttpStatusCode.BadRequest, PendingOnlyMessage);
    }

    [Fact]
    public async Task AdjustTwice_IsRejectedWithConsistentError()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var big = await LoginAsync(client, "big", "big123");
        var small = await LoginAsync(client, "small", "small123");

        var activity = await CreateActivityAsync(client, big.Token, "free", "libre", 25, "Adjust twice");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/adjust", CreateAdjustmentPayload("Primer ajuste"), small.Token);

        using var response = await PostForResponseAsync(client, $"/api/activities/{activity.Id}/adjust", CreateAdjustmentPayload("Segundo ajuste"), small.Token);
        await AssertErrorAsync(response, HttpStatusCode.BadRequest, PendingOnlyMessage);
    }

    [Fact]
    public async Task RejectAfterApprove_IsRejectedWithConsistentError()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var middle = await LoginAsync(client, "middle", "middle123");
        var small = await LoginAsync(client, "small", "small123");

        var activity = await CreateActivityAsync(client, middle.Token, "strength", "gym", 20, "Reject after approve");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/approve", null, small.Token);

        using var response = await PostForResponseAsync(client, $"/api/activities/{activity.Id}/reject", new { comment = "No deberia permitirlo" }, small.Token);
        await AssertErrorAsync(response, HttpStatusCode.BadRequest, PendingOnlyMessage);
    }

    [Fact]
    public async Task RejectAfterAdjust_IsRejectedWithConsistentError()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var big = await LoginAsync(client, "big", "big123");
        var small = await LoginAsync(client, "small", "small123");

        var activity = await CreateActivityAsync(client, big.Token, "free", "libre", 20, "Reject after adjust");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/adjust", CreateAdjustmentPayload("Ajustada"), small.Token);

        using var response = await PostForResponseAsync(client, $"/api/activities/{activity.Id}/reject", new { comment = "No deberia permitirlo" }, small.Token);
        await AssertErrorAsync(response, HttpStatusCode.BadRequest, PendingOnlyMessage);
    }

    [Fact]
    public async Task ApproveAfterReject_IsRejectedWithConsistentError()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var middle = await LoginAsync(client, "middle", "middle123");
        var small = await LoginAsync(client, "small", "small123");

        var activity = await CreateActivityAsync(client, middle.Token, "study", "estudio", 40, "Approve after reject");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/reject", new { comment = "Rechazada" }, small.Token);

        using var response = await PostForResponseAsync(client, $"/api/activities/{activity.Id}/approve", null, small.Token);
        await AssertErrorAsync(response, HttpStatusCode.BadRequest, PendingOnlyMessage);
    }

    [Fact]
    public async Task AdjustAfterReject_IsRejectedWithConsistentError()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var big = await LoginAsync(client, "big", "big123");
        var small = await LoginAsync(client, "small", "small123");

        var activity = await CreateActivityAsync(client, big.Token, "free", "libre", 20, "Adjust after reject");
        await PostAsync<ActivityResponse>(client, $"/api/activities/{activity.Id}/reject", new { comment = "Rechazada" }, small.Token);

        using var response = await PostForResponseAsync(client, $"/api/activities/{activity.Id}/adjust", CreateAdjustmentPayload("No deberia permitirlo"), small.Token);
        await AssertErrorAsync(response, HttpStatusCode.BadRequest, PendingOnlyMessage);
    }

    [Fact]
    public async Task AdjustStructuredActivity_IsRejectedWithExplicitError()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var middle = await LoginAsync(client, "middle", "middle123");
        var small = await LoginAsync(client, "small", "small123");

        var activity = await CreateActivityAsync(client, middle.Token, "strength", "gym", 20, "Structured adjust");

        using var response = await PostForResponseAsync(client, $"/api/activities/{activity.Id}/adjust", CreateAdjustmentPayload("No permitido"), small.Token);
        await AssertErrorAsync(response, HttpStatusCode.BadRequest, FreeOnlyMessage);
    }

    [Fact]
    public async Task ApproveFreeActivity_IsRejectedWithExplicitError()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var big = await LoginAsync(client, "big", "big123");
        var small = await LoginAsync(client, "small", "small123");

        var activity = await CreateActivityAsync(client, big.Token, "free", "libre", 20, "Free approve");

        using var response = await PostForResponseAsync(client, $"/api/activities/{activity.Id}/approve", null, small.Token);
        await AssertErrorAsync(response, HttpStatusCode.BadRequest, FreeApproveMessage);
    }

    [Fact]
    public async Task AuthorCannotValidateOwnActivity_AndReceivesForbiddenMessage()
    {
        using var factory = new PerezKombatApiFactory();
        using var client = factory.CreateClient();

        var small = await LoginAsync(client, "small", "small123");
        var activity = await CreateActivityAsync(client, small.Token, "study", "estudio", 15, "Own activity");

        using var response = await PostForResponseAsync(client, $"/api/activities/{activity.Id}/approve", null, small.Token);
        await AssertErrorAsync(response, HttpStatusCode.Forbidden, ForbiddenValidationMessage);
    }

    private static object CreateAdjustmentPayload(string comment) => new
    {
        finalGeneralXp = 14,
        finalPhysicalXp = 6,
        finalEnduranceXp = 4,
        finalIntelligenceXp = 2,
        finalDisciplineXp = 2,
        comment
    };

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

    private static async Task<T> PostAsync<T>(HttpClient client, string path, object? body, string token)
    {
        using var response = await PostForResponseAsync(client, path, body, token);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<T>())!;
    }

    private static async Task<HttpResponseMessage> PostForResponseAsync(HttpClient client, string path, object? body, string token)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, path);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        if (body is not null)
        {
            request.Content = JsonContent.Create(body);
        }

        return await client.SendAsync(request);
    }

    private static async Task AssertErrorAsync(HttpResponseMessage response, HttpStatusCode expectedStatusCode, string expectedMessage)
    {
        Assert.Equal(expectedStatusCode, response.StatusCode);

        var error = await response.Content.ReadFromJsonAsync<ErrorResponse>();
        Assert.NotNull(error);
        Assert.Equal(expectedMessage, error.Message);
    }

    private sealed record ErrorResponse(string Message);
}

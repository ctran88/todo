using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace TodoApi.Infrastructure.Middleware;

public sealed class UnhandledExceptionMiddleware(RequestDelegate next, ILogger<UnhandledExceptionMiddleware> logger)
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception ex)
        {
            if (context.Response.HasStarted)
            {
                throw;
            }

            logger.LogError(
                      ex,
                      "Unhandled exception processing {Method} {Path}",
                      context.Request.Method,
                      context.Request.Path);

            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            context.Response.ContentType = "application/problem+json";

            var body = new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "An error occurred while processing your request.",
            };

            await JsonSerializer.SerializeAsync(context.Response.Body, body, JsonOptions, context.RequestAborted);
        }
    }
}

public static class UnhandledExceptionMiddlewareExtensions
{
    public static IApplicationBuilder UseUnhandledExceptionHandling(this IApplicationBuilder app)
        => app.UseMiddleware<UnhandledExceptionMiddleware>();
}

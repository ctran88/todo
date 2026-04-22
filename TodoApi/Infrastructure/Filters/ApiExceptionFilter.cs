using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using TodoApi.Infrastructure.Errors;

namespace TodoApi.Infrastructure.Filters;

public sealed class ApiExceptionFilter(ILogger<ApiExceptionFilter> logger) : IAsyncExceptionFilter
{
    public Task OnExceptionAsync(ExceptionContext context)
    {
        switch (context.Exception)
        {
            case EntityNotFoundException:
                context.Result = Problem(StatusCodes.Status404NotFound, "The requested resource was not found.");
                break;
            case BadRequestException ex:
                logger.LogWarning(ex, "Bad request: {Message}", ex.Message);
                context.Result = Problem(
                    StatusCodes.Status400BadRequest,
                    "The request was invalid.",
                    ex.Message);
                break;
            default:
                return Task.CompletedTask;
        }

        context.ExceptionHandled = true;
        return Task.CompletedTask;
    }

    private static ObjectResult Problem(int statusCode, string title, string? detail = null) =>
        new(
            new ProblemDetails { Status = statusCode, Title = title, Detail = detail, })
        {
            StatusCode = statusCode,
            ContentTypes = { "application/problem+json" },
        };
}

namespace TodoApi.Infrastructure.Errors;

public sealed class BadRequestException(string message) : Exception(message)
{
}

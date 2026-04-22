namespace TodoApi.Infrastructure.Errors;

public class EntityNotFoundException(string message) : Exception(message)
{
}

public sealed class ListNotFoundException() : EntityNotFoundException("The requested list was not found.")
{
}

public sealed class ItemNotFoundException() : EntityNotFoundException("The requested item was not found.")
{
}

namespace TodoApi.Infrastructure.Api;

public record PagedResponse<T>(IReadOnlyList<T> Data, int TotalCount);

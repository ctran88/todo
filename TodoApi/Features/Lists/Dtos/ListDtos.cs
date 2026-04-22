using FluentValidation;

namespace TodoApi.Features.Lists.Dtos;

public record ListResponse(int Id, string Name);

public record GetListsQuery(int? Offset, int? Limit)
{
    public const int DefaultLimit = 10;
    public const int MaxLimit = 100;
}

public sealed class GetListsQueryValidator : AbstractValidator<GetListsQuery>
{
    public GetListsQueryValidator()
    {
        RuleFor(x => x.Offset)
            .GreaterThanOrEqualTo(0)
            .When(x => x.Offset.HasValue);

        RuleFor(x => x.Limit)
            .InclusiveBetween(1, GetListsQuery.MaxLimit)
            .When(x => x.Limit.HasValue);
    }
}

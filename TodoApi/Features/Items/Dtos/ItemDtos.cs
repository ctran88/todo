using FluentValidation;

namespace TodoApi.Features.Items.Dtos;

public record ItemResponse(int Id, string Title, bool IsComplete, int SortOrder);

public record GetListItemsQuery(int? Offset, int? Limit)
{
    public const int DefaultLimit = 25;
    public const int MaxLimit = 200;
}

public sealed class GetListItemsQueryValidator : AbstractValidator<GetListItemsQuery>
{
    public GetListItemsQueryValidator()
    {
        RuleFor(x => x.Offset)
            .GreaterThanOrEqualTo(0)
            .When(x => x.Offset.HasValue);

        RuleFor(x => x.Limit)
            .InclusiveBetween(1, GetListItemsQuery.MaxLimit)
            .When(x => x.Limit.HasValue);
    }
}

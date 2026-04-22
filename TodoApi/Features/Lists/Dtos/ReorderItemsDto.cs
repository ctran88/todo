using FluentValidation;

namespace TodoApi.Features.Lists.Dtos;

public record ReorderItemsRequest(int[]? OrderedItemIds);

public sealed class ReorderItemsRequestValidator : AbstractValidator<ReorderItemsRequest>
{
    public ReorderItemsRequestValidator()
    {
        RuleFor(x => x.OrderedItemIds).NotNull();

        RuleFor(x => x.OrderedItemIds!)
            .Must(ids => ids.Distinct().Count() == ids.Length)
            .When(x => x.OrderedItemIds is { Length: > 0 })
            .WithMessage("Duplicate item id in order.");

        RuleForEach(x => x.OrderedItemIds!).GreaterThan(0);
    }
}

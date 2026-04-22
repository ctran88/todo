using FluentValidation;
using TodoApi.Infrastructure.Data;

namespace TodoApi.Features.Items.Dtos;

public record UpdateItemRequest(string? Title, bool? IsComplete);

public sealed class UpdateItemRequestValidator : AbstractValidator<UpdateItemRequest>
{
    public UpdateItemRequestValidator()
    {
        RuleFor(x => x)
            .Must(x => x.Title is not null || x.IsComplete is not null)
            .WithMessage("At least one of title or isComplete is required.");

        When(x => x.Title is not null, () =>
        {
            RuleFor(x => x.Title!)
                .Cascade(CascadeMode.Stop)
                .Must(title => title.Trim().Length > 0)
                .WithMessage("Title cannot be empty.")
                .Must(title => title.Trim().Length <= FieldLengths.ItemTitleMax)
                .WithMessage($"Title must be at most {FieldLengths.ItemTitleMax} characters.");
        });
    }
}

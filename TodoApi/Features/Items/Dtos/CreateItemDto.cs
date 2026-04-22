using FluentValidation;
using TodoApi.Infrastructure.Data;

namespace TodoApi.Features.Items.Dtos;

public record CreateItemRequest(string Title);

public sealed class CreateItemRequestValidator : AbstractValidator<CreateItemRequest>
{
    public CreateItemRequestValidator()
    {
        RuleFor(x => x.Title)
            .Cascade(CascadeMode.Stop)
            .Must(title => !string.IsNullOrWhiteSpace(title))
            .WithMessage("Title is required.")
            .Must(title => (title ?? "").Trim().Length <= FieldLengths.ItemTitleMax)
            .WithMessage($"Title must be at most {FieldLengths.ItemTitleMax} characters.");
    }
}

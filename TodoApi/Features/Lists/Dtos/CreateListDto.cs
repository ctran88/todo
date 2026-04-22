using FluentValidation;
using TodoApi.Infrastructure.Data;

namespace TodoApi.Features.Lists.Dtos;

public record CreateListRequest(string Name);

public sealed class CreateListRequestValidator : AbstractValidator<CreateListRequest>
{
    public CreateListRequestValidator()
    {
        RuleFor(x => x.Name)
            .Cascade(CascadeMode.Stop)
            .Must(name => !string.IsNullOrWhiteSpace(name))
            .WithMessage("Name is required.")
            .Must(name => (name ?? "").Trim().Length <= FieldLengths.ListNameMax)
            .WithMessage($"Name must be at most {FieldLengths.ListNameMax} characters.");
    }
}

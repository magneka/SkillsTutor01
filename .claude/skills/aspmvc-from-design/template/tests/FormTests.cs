using DesignSystem.Features.Forms;
using DesignSystem.Features.Modals;
using DesignSystem.Stores.Forms;
using Microsoft.Extensions.Primitives;

namespace DesignSystem.Tests;

public class FormTests
{
    private static FormValues Valid() => new(ProfileForm.Definition.Initial)
    {
        ["name"] = ["Kari Nordmann"], ["email"] = ["kari@example.com"], ["password"] = ["hemmelig1"], ["start"] = ["2025-01-01"], ["country"] = ["no"],
        ["members"] = ["Ada Lovelace"], ["message"] = ["Hei, dette er en melding."], ["contact"] = ["email"], ["terms"] = ["yes"],
    };

    [Fact]
    public void Empty_profile_has_the_required_errors()
    {
        var e = ProfileForm.Validate(ProfileForm.Definition.Initial);
        Assert.Equal("form.required", e["name"].Key);
        Assert.Equal("form.choose", e["country"].Key);
        Assert.Equal("form.chooseOne", e["members"].Key);
        Assert.Equal("form.terms", e["terms"].Key);
        Assert.DoesNotContain("team", e.Keys); // initial value 5 is valid
        Assert.DoesNotContain("phone", e.Keys); // optional
    }

    [Fact]
    public void Valid_profile_passes() => Assert.Empty(ProfileForm.Validate(Valid()));

    [Theory]
    [InlineData("name", "K", "form.minLength")]
    [InlineData("email", "kari@", "form.email")]
    [InlineData("password", "short", "form.minLength")]
    [InlineData("phone", "12ab", "form.pattern")]
    [InlineData("team", "501", "form.range")]
    [InlineData("team", "", "form.range")]
    [InlineData("website", "example.com", "form.pattern")]
    [InlineData("message", "kort", "form.minLength")]
    public void Field_rules(string field, string value, string key) =>
        Assert.Equal(key, ProfileForm.Validate(Valid().With(field, value))[field].Key);

    [Fact]
    public void Errors_are_translated_and_only_shown_when_touched()
    {
        var state = FormState.Of(ProfileForm.Definition, Valid().With("name", "K"), T.Text("en"), ["email"]);
        Assert.False(state.IsValid);
        Assert.Equal("Enter at least 2 characters.", state.Errors["name"]);
        Assert.Null(state.Error("name"));
        Assert.Equal(0, state.VisibleErrorCount);
        Assert.Equal("Enter at least 2 characters.", state.TouchAll().Error("name"));
    }

    [Fact]
    public void Bind_reads_posted_fields_and_empties_missing_ones()
    {
        var posted = new Dictionary<string, StringValues> { ["name"] = "Ada", ["members"] = new(["a", "b"]), ["evil"] = "x" };
        var v = ProfileForm.Definition.Bind(posted);
        Assert.Equal("Ada", v.Get("name"));
        Assert.Equal(["a", "b"], v.All("members"));
        Assert.Empty(v.All("terms"));
        Assert.DoesNotContain("evil", v.Keys);
    }

    [Fact]
    public void Invite_form_rules()
    {
        var e = InviteForm.Validate(InviteForm.Definition.Initial);
        Assert.Equal(["email", "name", "role"], e.Keys.Order());
        Assert.Empty(InviteForm.Validate(new FormValues { ["name"] = ["Ola"], ["email"] = ["ola@example.com"], ["role"] = ["admin"] }));
    }
}

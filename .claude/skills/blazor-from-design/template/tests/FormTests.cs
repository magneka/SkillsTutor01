using DesignSystem.Pages.Forms;
using DesignSystem.Pages.Modals;
using DesignSystem.Stores.Forms;

namespace DesignSystem.Tests;

public class FormTests
{
    private static FormValues Valid() => new(ProfileForm.Definition.Initial)
    {
        ["name"] = ["Kari"], ["email"] = ["kari@example.com"], ["password"] = ["secret123"], ["start"] = ["2025-01-01"], ["country"] = ["no"],
        ["members"] = ["Ada Lovelace"], ["message"] = ["Hello there, world"], ["contact"] = ["email"], ["terms"] = ["yes"],
    };

    [Fact]
    public void Profile_validation_returns_i18n_keys()
    {
        Assert.Empty(ProfileForm.Validate(Valid()));
        var e = ProfileForm.Validate(ProfileForm.Definition.Initial);
        Assert.Equal("form.required", e["name"].Key);
        Assert.Equal("form.chooseOne", e["members"].Key);
        Assert.Equal("form.terms", e["terms"].Key);
        Assert.DoesNotContain("team", e.Keys); // initial 5 is valid
        var bad = ProfileForm.Validate(Valid().With("team", "0").With("phone", "12").With("email", "x@y").With("name", "K"));
        Assert.Equal(["email", "name", "phone", "team"], bad.Keys.Order());
        Assert.Equal("Skriv minst 2 tegn.", bad["name"].Text(T.Text("nb")));
    }

    [Fact]
    public void Invite_validation()
    {
        Assert.Equal(3, InviteForm.Validate(InviteForm.Definition.Initial).Count);
        Assert.Empty(InviteForm.Validate(new FormValues { ["name"] = ["Ola"], ["email"] = ["ola@example.com"], ["role"] = ["admin"] }));
    }

    [Fact]
    public void Form_model_keeps_drafts_in_the_store_and_shows_errors_for_touched_fields()
    {
        var store = new FormStore();
        var form = new FormModel(store, ProfileForm.Definition);
        Assert.False(form.IsValid);
        Assert.Equal(0, form.VisibleErrorCount);
        form.Set("name", "K");
        Assert.Equal("K", form.Get("name"));
        Assert.Equal("Enter at least 2 characters.", form.Error("name", T.Text("en")));
        Assert.Null(form.Error("email", T.Text("en")));

        // leaving the page and coming back = a new model on the same store
        var again = new FormModel(store, ProfileForm.Definition);
        Assert.Equal("K", again.Get("name"));
        Assert.Equal(0, again.VisibleErrorCount);
    }

    [Fact]
    public void Submit_save_reset_and_cancel()
    {
        var store = new FormStore();
        var form = new FormModel(store, ProfileForm.Definition);
        Assert.False(form.Submit());
        Assert.Equal(form.Errors.Count, form.VisibleErrorCount);

        foreach (var (k, v) in Valid()) form.Set(k, v);
        Assert.True(form.Submit());
        Assert.Equal("Kari", store.Saved("profile")!.Get("name"));

        form.Set("name", "Changed");
        form.Cancel();
        Assert.Equal("Kari", form.Get("name")); // back to last saved
        form.Reset();
        Assert.Equal("", form.Get("name"));   // back to initial
        Assert.Equal("5", form.Get("team"));
    }
}

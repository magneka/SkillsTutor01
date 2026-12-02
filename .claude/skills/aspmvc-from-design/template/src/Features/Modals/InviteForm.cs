using DesignSystem.Features.Forms;
using DesignSystem.Stores.Forms;

namespace DesignSystem.Features.Modals;

/// <summary>The "invite a colleague" form shown in a modal.</summary>
public static class InviteForm
{
    public static readonly string[] Roles = ["viewer", "editor", "admin"];

    public static readonly FormDefinition Definition = new("invite", new FormValues { ["name"] = [], ["email"] = [], ["role"] = [] }, Validate);

    public static Dictionary<string, ErrorMsg> Validate(FormValues v)
    {
        var e = new Dictionary<string, ErrorMsg>();
        string name = v.Get("name"), email = v.Get("email");
        if (name.Trim().Length < 2) e["name"] = name.Length > 0 ? new("form.minLength", new { n = 2 }) : new("form.required");
        if (!ProfileForm.EmailRe().IsMatch(email)) e["email"] = email.Length > 0 ? new("form.email") : new("form.required");
        if (v.Get("role").Length == 0) e["role"] = new("form.choose");
        return e;
    }
}

using System.Globalization;
using System.Text.RegularExpressions;
using DesignSystem.Stores.Forms;

namespace DesignSystem.Features.Forms;

/// <summary>The profile form on the Forms page: fields, initial values and validation (errors are i18n keys in common:form.*).</summary>
public static partial class ProfileForm
{
    public static readonly string[] People = ["Ada Lovelace", "Alan Turing", "Grace Hopper", "Margaret Hamilton", "Barbara Liskov", "Dennis Ritchie", "Radia Perlman", "Katherine Johnson", "Donald Knuth", "Hedy Lamarr"];
    public static readonly string[] Skills = ["Design", "Frontend", "Backend", "Data", "DevOps"];
    public static readonly string[] Countries = ["no", "se", "dk", "fi"];
    /// <summary>Columns for the stand-alone, ordered dual list demo ("id" is locked, "salary" can't be picked).</summary>
    public static readonly string[] Columns = ["id", "name", "role", "status", "projects", "joined", "email", "phone", "location"];

    public static readonly FormDefinition Definition = new("profile", new FormValues
    {
        ["name"] = [], ["email"] = [], ["password"] = [], ["phone"] = [], ["team"] = ["5"], ["start"] = [], ["website"] = [],
        ["country"] = [], ["skills"] = [], ["members"] = [], ["message"] = [], ["contact"] = [], ["interests"] = [], ["prefs"] = [], ["terms"] = [],
    }, Validate);

    [GeneratedRegex(@"^[^\s@]+@[^\s@]+\.[^\s@]+$")] public static partial Regex EmailRe();
    [GeneratedRegex(@"^[0-9 +]{8,}$")] private static partial Regex PhoneRe();
    [GeneratedRegex(@"^https?://\S+\.\S+")] private static partial Regex UrlRe();

    public static Dictionary<string, ErrorMsg> Validate(FormValues v)
    {
        var e = new Dictionary<string, ErrorMsg>();
        string name = v.Get("name").Trim(), email = v.Get("email").Trim(), password = v.Get("password"), phone = v.Get("phone"), team = v.Get("team"),
            website = v.Get("website"), message = v.Get("message");
        if (name.Length == 0) e["name"] = new("form.required"); else if (name.Length < 2) e["name"] = new("form.minLength", new { n = 2 });
        if (email.Length == 0) e["email"] = new("form.required"); else if (!EmailRe().IsMatch(email)) e["email"] = new("form.email");
        if (password.Length == 0) e["password"] = new("form.required"); else if (password.Length < 8) e["password"] = new("form.minLength", new { n = 8 });
        if (phone.Length > 0 && !PhoneRe().IsMatch(phone)) e["phone"] = new("form.pattern");
        if (!double.TryParse(team, NumberStyles.Float, CultureInfo.InvariantCulture, out var n) || n < 1 || n > 500) e["team"] = new("form.range", new { min = 1, max = 500 });
        if (v.Get("start").Length == 0) e["start"] = new("form.required");
        if (website.Length > 0 && !UrlRe().IsMatch(website)) e["website"] = new("form.pattern");
        if (v.Get("country").Length == 0) e["country"] = new("form.choose");
        if (v.All("members").Length == 0) e["members"] = new("form.chooseOne");
        if (message.Trim().Length < 10) e["message"] = message.Length > 0 ? new("form.minLength", new { n = 10 }) : new("form.required");
        if (v.Get("contact").Length == 0) e["contact"] = new("form.choose");
        if (!v.Has("terms", "yes")) e["terms"] = new("form.terms");
        return e;
    }
}

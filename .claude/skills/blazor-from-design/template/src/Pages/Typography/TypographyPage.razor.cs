using DesignSystem.Config;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Typography;

public partial class TypographyPage
{
    [Inject] private DesignConfig Config { get; set; } = default!;

    protected override string Namespace => "typography";

    private sealed record FontCard(string Family, IReadOnlyList<string> Roles, IReadOnlyList<int> Weights, bool Mono);

    /// <summary>One card per distinct family, with its roles.</summary>
    private IReadOnlyList<FontCard> Fonts
    {
        get
        {
            var f = Config.Fonts;
            var roles = new List<(string Family, List<string> Roles)>();
            foreach (var (role, fam) in new[] { ("body", f.Body), ("heading", f.Heading), ("nav", f.Nav), ("accent", f.Accent), ("mono", f.Mono) })
            {
                if (string.IsNullOrEmpty(fam)) continue;
                var entry = roles.FirstOrDefault(r => r.Family == fam);
                if (entry.Family is null) roles.Add((fam, [role])); else entry.Roles.Add(role);
            }
            return roles.Select(r => new FontCard(r.Family, r.Roles, f.Weights.TryGetValue(r.Family, out var w) && w.Count > 0 ? w : [300, 400, 500, 600, 700], r.Roles.Contains("mono"))).ToList();
        }
    }

    // The sample stays C#: the counterpart of the React template's JavaScript snippet.
    private string CodeSample => $"// {T["code"]}\n@inject ThemeVars Theme\nvar primary = Theme[\"--primary\"];\nToasts.Success($\"Primary: {{primary}}\");";
}

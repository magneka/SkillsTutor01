using DesignSystem.Config;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Colors;

public partial class ColorsPage
{
    [Inject] private DesignConfig Config { get; set; } = default!;

    protected override string Namespace => "colors";

    private static readonly string[] BrandTokens = ["primary", "secondary", "accent", "extra1", "extra2"];
    private static readonly string[] Neutrals = ["bg", "surface", "surface-2", "text", "muted", "border"];
    private static readonly string[] Semantic = ["success", "warning", "danger", "info"];
    private static readonly int[] Space = [4, 8, 12, 16, 24, 32, 48, 64];
    private static readonly string[] Radii = ["0", "var(--radius-sm)", "var(--radius)", "var(--radius-lg)", "var(--radius-pill)"];

    private IReadOnlyList<SurfaceInfo> Surfaces => Config.Surfaces;
    private IReadOnlyDictionary<string, string> Sources => Config.Sources;
    private string? Source => Config.Brand.Source;

    /// <summary>Token, hex value and how it was found (from the design system's sources).</summary>
    private IReadOnlyList<IReadOnlyList<object?>> SourceRows => Sources.Select(kv => (IReadOnlyList<object?>)
    [
        (RenderFragment)(b => { b.OpenElement(0, "code"); b.AddContent(1, $"--{kv.Key}"); b.CloseElement(); }),
        Config.Colors.GetValueOrDefault(kv.Key, ""),
        kv.Value,
    ]).ToList();
}

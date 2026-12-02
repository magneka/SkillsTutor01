using DesignSystem.Config;
using DesignSystem.Stores.Toasts;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Panels;

public partial class PanelsPage
{
    [Inject] private DesignConfig Config { get; set; } = default!;
    [Inject] private ToastStore Toasts { get; set; } = default!;

    protected override string Namespace => "panels";

    private static readonly string[] Variants = ["default", "primary", "secondary", "accent", "soft", "soft-accent", "edge", "dashed", "dark"];

    private sealed record Surface(int N, string Kind, string? Label);

    private IReadOnlyList<Surface> Surfaces => Config.Surfaces.Select((s, i) => new Surface(i + 1, s.Kind, s.Label)).ToList();
    private IReadOnlyList<Surface> SiteCards => Surfaces.Where(s => s.Kind == "card").ToList();
    private IReadOnlyList<Surface> SiteBands => Surfaces.Where(s => s.Kind == "band").ToList();

    private static RenderFragment Text(string s) => b => b.AddContent(0, s);

    private void Notify(string kind) => Toasts.Show(kind, T[$"t.{kind}"]);
}

using DesignSystem.Config;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.HeaderFooter;

/// <summary>The site's original menu items, rendered with the same header styles (static example).</summary>
public partial class HeaderFooterPage
{
    [Inject] private DesignConfig Config { get; set; } = default!;

    protected override string Namespace => "headerFooter";

    private int? _open;
    private IReadOnlyList<NavItem> SiteNav => Config.Nav;
}

using DesignSystem.Config;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Home;

public partial class HomePage
{
    [Inject] private DesignConfig Config { get; set; } = default!;
    [Inject] private NavigationManager Nav { get; set; } = default!;

    protected override string Namespace => "home";

    private BrandInfo Brand => Config.Brand;
    private static IReadOnlyList<Navigation.NavPage> Pages => Navigation.AllPages;

    private void Go(string path) => Nav.NavigateTo(Navigation.Href(path));
}

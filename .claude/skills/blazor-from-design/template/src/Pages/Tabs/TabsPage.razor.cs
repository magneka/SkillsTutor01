using DesignSystem.Components.Tabs;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Tabs;

public partial class TabsPage
{
    protected override string Namespace => "tabs";

    private static RenderFragment Para(string text) => b => { b.OpenElement(0, "p"); b.AddContent(1, text); b.CloseElement(); };

    private IReadOnlyList<TabItem> Items =>
    [
        new("overview", T["overview"], Para(T["overviewText"])),
        new("details", T["details"], Para(T["detailsText"])),
        new("history", T["history"], Para(T["historyText"])),
        new("disabled", T["disabled"], null, Disabled: true),
    ];
}

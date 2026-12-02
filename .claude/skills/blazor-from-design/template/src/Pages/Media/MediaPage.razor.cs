using DesignSystem.Components.Media;
using DesignSystem.Stores.Toasts;
using DesignSystem.Theme;
using Microsoft.AspNetCore.Components;
using Microsoft.JSInterop;

namespace DesignSystem.Pages.Media;

public partial class MediaPage
{
    [Inject] private ThemeVars Theme { get; set; } = default!;
    [Inject] private ToastStore Toasts { get; set; } = default!;
    [Inject] private IJSRuntime JS { get; set; } = default!;

    protected override string Namespace => "media";

    private sealed record Card(string Title, string Caption, IReadOnlyDictionary<string, int> Span, string? Ratio = null, string Variant = "default");

    private int? _index;
    private (double X, double Y, int I)? _menu;
    private string[] _srcs = [];

    protected override void OnInitialized() => _srcs = Enumerable.Range(0, 7).Select(i => Art.Image(Theme, i)).ToArray();

    private IReadOnlyList<Card> Cards =>
    [
        new(T["feature"], T["featureC"], new Dictionary<string, int> { ["xs"] = 12, ["lg"] = 8 }, "16/9"),
        new(T["portrait"], T["portraitC"], new Dictionary<string, int> { ["xs"] = 12, ["sm"] = 6, ["lg"] = 4 }, "4/5"),
        new(T["standard"], T["standardC"], new Dictionary<string, int> { ["xs"] = 12, ["sm"] = 6, ["lg"] = 4 }),
        new(T["framed"], T["framedC"], new Dictionary<string, int> { ["xs"] = 12, ["sm"] = 6, ["lg"] = 4 }, Variant: "framed"),
        new(T["overlay"], T["overlayC"], new Dictionary<string, int> { ["xs"] = 12, ["sm"] = 6, ["lg"] = 4 }, Variant: "overlay"),
        new(T["square"], T["small"], new Dictionary<string, int> { ["xs"] = 6, ["lg"] = 3 }, "1", "rounded"),
        new(T["thumb"], T["small"], new Dictionary<string, int> { ["xs"] = 6, ["lg"] = 3 }, "1"),
    ];

    private IReadOnlyList<Lightbox.Image> Images => Cards.Select((c, i) => new Lightbox.Image(_srcs[i], c.Title, c.Title)).ToList();
    private string Poster => _srcs[3];

    private IReadOnlyList<ContextMenu.MenuItem> MenuItems =>
    [
        new("open", T["open"], "external"), new("download", T["download"], "download"),
        new("copy", T["copy"], "copy"), new("info", T["info"], "info"),
    ];

    private async Task OnMenuSelect(string id)
    {
        if (_menu is not { } m) return;
        var img = Images[m.I];
        switch (id)
        {
            case "open": _index = m.I; break;
            case "download": await JS.InvokeVoidAsync("ds.download", img.Src, "image.svg"); break;
            case "copy": await JS.InvokeAsync<bool>("ds.copy", img.Title); Toasts.Info(T["copied"]); break;
            case "info": Toasts.Info($"{img.Title} · SVG"); break;
        }
    }
}

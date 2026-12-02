using DesignSystem.I18n;
using DesignSystem.Stores;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Components;

/// <summary>
/// Base for components and pages: <see cref="T"/> = the translator cascaded by the layout (re-renders on language change),
/// in the page's namespace when <see cref="TextNamespace"/> is set (falls back to "common"); <see cref="Subscribe"/> re-renders on store changes.
/// </summary>
public abstract class DsComponent : ComponentBase, IDisposable
{
    private static readonly Texts Fallback = new(TextCatalog.Default, "nb");
    private readonly List<Store> _stores = [];
    private Texts? _root, _page;

    [CascadingParameter] private Texts? CascadedTexts { get; set; }

    /// <summary>The i18n namespace of a page (its folder name in camelCase), or null for "common".</summary>
    protected virtual string? TextNamespace => null;

    protected Texts T
    {
        get
        {
            var root = CascadedTexts ?? Fallback;
            if (TextNamespace is null) return root;
            if (!ReferenceEquals(root, _root)) { _root = root; _page = root.Page(TextNamespace); }
            return _page!;
        }
    }

    /// <summary>Re-render whenever one of these stores changes (unsubscribed on dispose).</summary>
    protected void Subscribe(params Store[] stores)
    {
        foreach (var s in stores) { s.Changed += OnStoreChanged; _stores.Add(s); }
    }

    private void OnStoreChanged() => _ = InvokeAsync(StateHasChanged);

    public virtual void Dispose()
    {
        foreach (var s in _stores) s.Changed -= OnStoreChanged;
        _stores.Clear();
        GC.SuppressFinalize(this);
    }

    /// <summary>Joins CSS classes, skipping null/empty ones.</summary>
    protected static string Cx(params string?[] c) => string.Join(' ', c.Where(x => !string.IsNullOrEmpty(x)));

    /// <summary>Invariant number for SVG/CSS (never "12,5").</summary>
    protected static string N(double v) => Math.Round(v, 2).ToString("0.##", System.Globalization.CultureInfo.InvariantCulture);
}

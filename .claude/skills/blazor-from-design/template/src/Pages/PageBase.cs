using DesignSystem.Components;

namespace DesignSystem.Pages;

/// <summary>
/// Base for pages: <c>T</c> translates with the page's own texts (<c>Pages/&lt;Page&gt;/{nb,nn,en}.json</c>, namespace = folder in camelCase),
/// falling back to "common". Page logic goes in the page's <c>&lt;Page&gt;Page.razor.cs</c>; the .razor file only renders.
/// </summary>
public abstract class PageBase : DsComponent
{
    /// <summary>The page's i18n namespace, e.g. "table" or "headerFooter".</summary>
    protected abstract string Namespace { get; }

    protected sealed override string? TextNamespace => Namespace;
}

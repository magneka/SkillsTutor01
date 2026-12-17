using System.Text.RegularExpressions;
using DesignSystem.Config;
using DesignSystem.I18n;
using DesignSystem.Stores.Language;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;

namespace DesignSystem.Tests;

/// <summary>Shared test data: the app's own config and texts (the embedded resources of the app assembly).</summary>
public static partial class T
{
    public static readonly DesignConfig Config = DesignConfig.Load();
    public static TextCatalog Catalog => TextCatalog.Default;
    public static Texts Text(string lang) => new(Catalog, lang);

    /// <summary>i18n keys that leaked into the output untranslated, e.g. "form.required" or "menu.colors".</summary>
    [GeneratedRegex(@"\b(common|form|table|menu|dualList|board|app|actions|lang)\.[a-z]\w+")] public static partial Regex RawKey();
}

/// <summary>
/// bUnit context with the app's services (config, theme, stores) and loose JS interop (ds.* calls are recorded, not run).
/// <see cref="RenderIn{TComponent}"/> cascades the translator for a language, like the layout does.
/// </summary>
public abstract class DsTest : BunitContext
{
    protected DsTest()
    {
        JSInterop.Mode = JSRuntimeMode.Loose;
        Services.AddDesignSystem(T.Config);
    }

    protected TService Get<TService>() where TService : notnull => Services.GetRequiredService<TService>();

    protected IRenderedComponent<TComponent> RenderIn<TComponent>(string lang, Action<ComponentParameterCollectionBuilder<TComponent>>? parameters = null) where TComponent : IComponent
    {
        var language = Get<LanguageStore>();
        language.SetLanguage(lang);
        return Render<TComponent>(p => { p.AddCascadingValue(language.Texts); parameters?.Invoke(p); });
    }

    protected IRenderedComponent<TComponent> RenderNb<TComponent>(Action<ComponentParameterCollectionBuilder<TComponent>>? parameters = null) where TComponent : IComponent =>
        RenderIn("nb", parameters);
}

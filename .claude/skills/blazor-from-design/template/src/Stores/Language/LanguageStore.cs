using System.Globalization;
using DesignSystem.Config;
using DesignSystem.I18n;

namespace DesignSystem.Stores.Language;

/// <summary>The chosen language (nb default, nn, en). The layout cascades <see cref="Texts"/>, so a change re-renders every text without reload.</summary>
public sealed class LanguageStore : Store
{
    private readonly DesignConfig _config;
    private readonly TextCatalog _catalog;

    public LanguageStore(DesignConfig config, TextCatalog? catalog = null)
    {
        _config = config;
        _catalog = catalog ?? TextCatalog.Default;
        Texts = new Texts(_catalog, config.I18n.DefaultLanguage);
    }

    public string Language => Texts.Language;
    public string Locale => I18nInfo.Locales[Language];
    public CultureInfo Culture => Texts.Culture;
    public IReadOnlyList<string> Languages => _config.I18n.Languages;

    /// <summary>Translator for the current language (common namespace). A new instance per language.</summary>
    public Texts Texts { get; private set; }

    public void SetLanguage(string language)
    {
        if (language == Language || !_config.I18n.Languages.Contains(language)) return;
        Texts = new Texts(_catalog, language);
        Notify();
    }
}

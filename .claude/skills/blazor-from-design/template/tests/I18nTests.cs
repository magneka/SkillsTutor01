using DesignSystem.Stores.Language;

namespace DesignSystem.Tests;

public class I18nTests
{
    [Fact]
    public void Interpolates_and_pluralises_like_i18next()
    {
        var t = T.Text("en");
        Assert.Equal("Enter at least 3 characters.", t.T("form.minLength", ("n", 3)));
        Assert.Equal("1 row", t.T("table.rowsCount", ("count", 1)));
        Assert.Equal("10000 rows", t.T("table.rowsCount", ("count", 10000)));
        Assert.Equal("Search: “x”", t.T("app.searchToast", ("q", "x")));
    }

    [Fact]
    public void Page_namespace_falls_back_to_common()
    {
        var t = T.Text("nb").Page("forms");
        Assert.Equal(T.Catalog.Find("nb", "forms", "title"), t["title"]);
        Assert.Equal(T.Catalog.Find("nb", "common", "actions.save"), t["actions.save"]);
        Assert.Equal(T.Catalog.Find("nb", "common", "actions.save"), t["common:actions.save"]);
        Assert.Equal(T.Catalog.Find("nb", "table", "c.name"), t["table:c.name"]);
    }

    [Fact]
    public void Missing_keys_return_the_key_and_unknown_languages_use_nb()
    {
        Assert.Equal("nope.missing", T.Text("en")["nope.missing"]);
        Assert.Equal("nb", T.Text("xx").Language);
        Assert.Equal("nn-NO", T.Text("nn").Culture.Name);
    }

    [Fact]
    public void Every_language_has_the_same_keys()
    {
        foreach (var ns in T.Catalog.Namespaces)
        {
            var nb = T.Catalog.Keys("nb", ns).Keys.ToHashSet();
            foreach (var lang in new[] { "nn", "en" })
            {
                var other = T.Catalog.Keys(lang, ns).Keys.ToHashSet();
                Assert.True(nb.SetEquals(other), $"{ns}: {lang} differs from nb: {string.Join(", ", nb.Except(other).Concat(other.Except(nb)))}");
            }
        }
    }

    [Fact]
    public void Every_page_has_texts_compiled_in() =>
        Assert.All(Navigation.AllPages.Select(p => p.Key).Append("home"), k => Assert.Contains(k, T.Catalog.Namespaces));

    [Fact]
    public void Languages_are_different() =>
        Assert.NotEqual(T.Text("nb")["menu.colors"], T.Text("en")["menu.colors"]);

    [Fact]
    public void Language_store_switches_texts_and_notifies()
    {
        var store = new LanguageStore(T.Config);
        var changed = 0;
        store.Changed += () => changed++;
        Assert.Equal(T.Config.I18n.DefaultLanguage, store.Language);
        var before = store.Texts;
        store.SetLanguage("en");
        Assert.Equal(1, changed);
        Assert.NotSame(before, store.Texts);
        Assert.Equal("en-GB", store.Locale);
        store.SetLanguage("xx"); // unknown: ignored
        store.SetLanguage("en"); // same: no notification
        Assert.Equal(1, changed);
    }
}

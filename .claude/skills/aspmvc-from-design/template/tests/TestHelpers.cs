using System.Text.Encodings.Web;
using System.Text.RegularExpressions;
using AngleSharp.Html.Dom;
using AngleSharp.Html.Parser;
using DesignSystem.Config;
using DesignSystem.I18n;
using DesignSystem.Theme;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DesignSystem.Tests;

public static class T
{
    /// <summary>The web project folder (content root): config, texts and views.</summary>
    /// Baked in at build time (see the .csproj), so it works wherever the build output goes (bin/, or one artifacts folder in Docker).
    public static readonly string Src = Path.GetFullPath(typeof(T).Assembly.GetCustomAttributes(typeof(System.Reflection.AssemblyMetadataAttribute), false)
        .Cast<System.Reflection.AssemblyMetadataAttribute>().First(a => a.Key == "SrcDir").Value!);

    public static readonly DesignConfig Config = DesignConfig.Load(Src);
    public static readonly TextCatalog Catalog = TextCatalog.Load(Src);
    public static readonly ThemeVars Theme = new(Config);
    public static Texts Text(string lang = "en") => new(Catalog, lang);

    private static readonly HtmlParser Parser = new();
    public static IHtmlDocument Parse(string html) => Parser.ParseDocument(html);

    /// <summary>Renders a tag helper like Razor would. <paramref name="child"/> is the content between the tags;
    /// <paramref name="children"/> runs while the child content renders (e.g. to fill slots or tabs).</summary>
    public static async Task<string> Render(TagHelper th, string tag, object? attrs = null, string child = "", Action<TagHelperContext>? children = null)
    {
        var list = new TagHelperAttributeList();
        if (attrs is not null) foreach (var p in attrs.GetType().GetProperties()) list.Add(p.Name.Replace('_', '-'), p.GetValue(attrs));
        var ctx = new TagHelperContext(tag, new TagHelperAttributeList(list), new Dictionary<object, object>(), Guid.NewGuid().ToString("N"));
        var output = new TagHelperOutput(tag, list, (_, _) =>
        {
            children?.Invoke(ctx);
            return Task.FromResult<TagHelperContent>(new DefaultTagHelperContent().SetHtmlContent(child));
        });
        th.Init(ctx);
        await th.ProcessAsync(ctx, output);
        using var w = new StringWriter();
        output.WriteTo(w, HtmlEncoder.Default);
        return w.ToString();
    }

    private static readonly Regex RawKey = new(@"\b(common|form|table|menu|dualList|app|lang|actions|board)\.[a-z]\w+", RegexOptions.Compiled);

    /// <summary>Text keys that were not translated (shown as the key itself).</summary>
    public static IEnumerable<string> RawKeys(string text) => RawKey.Matches(text).Select(m => m.Value);
}

using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Tabs;

internal sealed record TabItem(string Id, string Label, string Content, bool Disabled);

/// <summary>
/// WAI-ARIA tabs: <c>&lt;ds-tabs label="…" variant="bordered" color="primary"&gt;&lt;ds-tab id="a" label="A"&gt;…&lt;/ds-tab&gt;&lt;/ds-tabs&gt;</c>.
/// The first enabled tab is active unless <c>default-tab</c> is set. tabs.js adds clicks, arrow keys, Home/End (disabled tabs are skipped).
/// </summary>
[HtmlTargetElement("ds-tabs")]
[RestrictChildren("ds-tab")]
public sealed class TabsTagHelper : TagHelper
{
    public string Label { get; set; } = "";
    /// <summary>underline | bordered | pills | filled</summary>
    public string Variant { get; set; } = "underline";
    /// <summary>default | primary | accent</summary>
    public string Color { get; set; } = "default";
    public string? DefaultTab { get; set; }

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var items = new List<TabItem>();
        context.Items[typeof(TabItem)] = items;
        await output.GetChildContentAsync();
        var uid = "tb" + context.UniqueId.Replace("-", "")[..8];
        var active = DefaultTab ?? items.FirstOrDefault(i => !i.Disabled)?.Id;
        output.TagName = "div";
        output.Classes("tabs", Variant != "underline" ? $"tabs-{Variant}" : null, Color != "default" ? $"tabs-{Color}" : null);
        output.Set("data-tabs", true);
        var tabs = string.Concat(items.Select(t =>
            $"<button type=\"button\" role=\"tab\" class=\"tab\" id=\"{uid}-t-{E(t.Id)}\" aria-controls=\"{uid}-p-{E(t.Id)}\" aria-selected=\"{(t.Id == active ? "true" : "false")}\"" +
            $"{A("aria-disabled", t.Disabled ? "true" : null)} tabindex=\"{(t.Id == active ? 0 : -1)}\">{E(t.Label)}</button>"));
        var panels = string.Concat(items.Select(t =>
            $"<div class=\"tab-panel\" role=\"tabpanel\" id=\"{uid}-p-{E(t.Id)}\" aria-labelledby=\"{uid}-t-{E(t.Id)}\"{A("hidden", t.Id != active)}>{t.Content}</div>"));
        output.Content.SetHtmlContent($"<div class=\"tab-list\" role=\"tablist\" aria-label=\"{E(Label)}\">{tabs}</div>{panels}");
    }
}

[HtmlTargetElement("ds-tab", ParentTag = "ds-tabs")]
public sealed class TabTagHelper : TagHelper
{
    public string Id { get; set; } = "";
    public string Label { get; set; } = "";
    public bool Disabled { get; set; }

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var content = (await output.GetChildContentAsync()).GetContent();
        if (context.Items.TryGetValue(typeof(TabItem), out var l) && l is List<TabItem> items) items.Add(new TabItem(Id, Label, content, Disabled));
        output.SuppressOutput();
    }
}

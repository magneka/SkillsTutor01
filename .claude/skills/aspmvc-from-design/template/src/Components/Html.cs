using System.Globalization;
using System.Text;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Html;
using Microsoft.AspNetCore.Razor.TagHelpers;

namespace DesignSystem.Components;

/// <summary>Small helpers for building component HTML safely (everything user-visible is encoded).</summary>
public static class Html
{
    public static string E(string? s) => HtmlEncoder.Default.Encode(s ?? "");

    /// <summary>Joins class names, skipping empty ones.</summary>
    public static string Cx(params string?[] c) => string.Join(' ', c.Where(x => !string.IsNullOrWhiteSpace(x)));

    /// <summary>An attribute: skipped when null/false/"", bare when true.</summary>
    public static string A(string name, object? value) => value switch
    {
        null or false => "",
        true => $" {name}",
        string s when s.Length == 0 => "",
        IFormattable f => $" {name}=\"{E(f.ToString(null, CultureInfo.InvariantCulture))}\"",
        _ => $" {name}=\"{E(value.ToString())}\"",
    };

    /// <summary>Numbers in SVG/CSS must never use the request culture's decimal comma.</summary>
    public static string N(double v) => Math.Round(v, 2).ToString(CultureInfo.InvariantCulture);

    /// <summary>Renders a cell value: HTML content as is, anything else encoded.</summary>
    public static string Content(object? v) => v switch
    {
        null => "",
        IHtmlContent h => ToString(h),
        _ => E(Convert.ToString(v, CultureInfo.CurrentCulture)),
    };

    public static string ToString(IHtmlContent h)
    {
        using var w = new StringWriter();
        h.WriteTo(w, HtmlEncoder.Default);
        return w.ToString();
    }

    public static string Json(object v) => System.Text.Json.JsonSerializer.Serialize(v);
}

public static class TagHelperOutputExtensions
{
    /// <summary>Adds classes in front of any class="" the page passed in.</summary>
    public static void Classes(this TagHelperOutput o, params string?[] cls)
    {
        string? existing = null;
        if (o.Attributes.TryGetAttribute("class", out var a))
            existing = a.Value is IHtmlContent h ? System.Net.WebUtility.HtmlDecode(Html.ToString(h)) : a.Value?.ToString();
        var all = Html.Cx([.. cls, existing]);
        if (all.Length > 0) o.Attributes.SetAttribute("class", all);
    }

    /// <summary>Sets (or removes, when null/false) an attribute.</summary>
    public static void Set(this TagHelperOutput o, string name, object? value)
    {
        switch (value)
        {
            case null or false: o.Attributes.RemoveAll(name); break;
            case true: o.Attributes.SetAttribute(new TagHelperAttribute(name, null, HtmlAttributeValueStyle.Minimized)); break;
            case IFormattable f: o.Attributes.SetAttribute(name, f.ToString(null, CultureInfo.InvariantCulture)); break;
            default: o.Attributes.SetAttribute(name, value.ToString()); break;
        }
    }

    /// <summary>Takes the attributes the page added (aria-*, autocomplete, data-*, …) so they can go on an inner control instead.</summary>
    public static string TakeAttributes(this TagHelperOutput o, params string[] keep)
    {
        var sb = new StringBuilder();
        foreach (var a in o.Attributes.ToList())
        {
            if (keep.Contains(a.Name)) continue;
            sb.Append(' ').Append(a.Name);
            if (a.ValueStyle != HtmlAttributeValueStyle.Minimized)
                sb.Append("=\"").Append(a.Value is IHtmlContent h ? Html.ToString(h) : Html.E(a.Value?.ToString())).Append('"');
            o.Attributes.Remove(a);
        }
        return sb.ToString();
    }
}

/// <summary>Named content slots, e.g. <c>&lt;ds-slot name="footer"&gt;…&lt;/ds-slot&gt;</c> inside a panel, modal, jumbotron or table.</summary>
public sealed class Slots : Dictionary<string, string>
{
    public static Slots Begin(TagHelperContext context)
    {
        var s = new Slots();
        context.Items[typeof(Slots)] = s;
        return s;
    }

    public string? Get(string name) => TryGetValue(name, out var v) && !string.IsNullOrWhiteSpace(v) ? v : null;
}

[HtmlTargetElement("ds-slot", Attributes = "name")]
public sealed class SlotTagHelper : TagHelper
{
    public string Name { get; set; } = "";

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        var content = (await output.GetChildContentAsync()).GetContent();
        if (context.Items.TryGetValue(typeof(Slots), out var s) && s is Slots slots) slots[Name] = content;
        output.SuppressOutput();
    }
}

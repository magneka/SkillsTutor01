using System.Text.RegularExpressions;
using DesignSystem.Components.Icon;
using DesignSystem.I18n;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Forms;

public sealed record Option(string Value, string Label, bool Disabled = false, bool Locked = false);

/// <summary>Shared field markup: label above, help text below; the error is shown under the help. Disabled greys out label, help and control.</summary>
public abstract partial class FieldTagHelper : TagHelper
{
    public string Name { get; set; } = "";
    public string Label { get; set; } = "";
    public string? Help { get; set; }
    public string? Error { get; set; }
    public bool Required { get; set; }
    public bool Disabled { get; set; }
    public string? Id { get; set; }

    [GeneratedRegex("[^A-Za-z0-9_-]")] private static partial Regex IdUnsafe();

    protected string FieldId => Id ?? "f-" + IdUnsafe().Replace(Name, "-");

    public static string DescribedBy(string id, string? help, string? error) =>
        Cx(string.IsNullOrEmpty(help) ? null : $"{id}-h", string.IsNullOrEmpty(error) ? null : $"{id}-e");

    public static string Messages(string id, string? help, string? error) =>
        (string.IsNullOrEmpty(help) ? "" : $"<small class=\"field-help\" id=\"{id}-h\">{E(help)}</small>") +
        (string.IsNullOrEmpty(error) ? "" : $"<small class=\"field-error\" id=\"{id}-e\" role=\"alert\">{E(error)}</small>");

    public static string Req(bool required) => required ? "<span class=\"req\" aria-hidden=\"true\">*</span>" : "";

    /// <summary>The control attributes every field gets (name, id, required, disabled, aria-invalid/-describedby) plus what the page passed.</summary>
    protected string ControlAttrs(string extra) =>
        $"{A("id", FieldId)}{A("name", Name)}{A("required", Required)}{A("disabled", Disabled)}{A("aria-invalid", string.IsNullOrEmpty(Error) ? null : "true")}{A("aria-describedby", DescribedBy(FieldId, Help, Error))}{extra}";

    protected void Shell(TagHelperOutput output, string control)
    {
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("field", string.IsNullOrEmpty(Error) ? null : "is-invalid", Disabled ? "is-disabled" : null);
        output.Set("data-field", Name);
        output.Set("data-field-id", FieldId);
        output.Content.SetHtmlContent($"<label class=\"field-label\" for=\"{E(FieldId)}\">{E(Label)}{Req(Required)}</label>{control}{Messages(FieldId, Help, Error)}");
    }
}

/// <summary><c>&lt;ds-text-field name="email" type="email" label="…" help="…" error="…" required value="…" autocomplete="email" /&gt;</c></summary>
[HtmlTargetElement("ds-text-field", TagStructure = TagStructure.WithoutEndTag)]
public sealed class TextFieldTagHelper : FieldTagHelper
{
    public string Type { get; set; } = "text";
    public string? Value { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var extra = output.TakeAttributes("class");
        Shell(output, $"<input{A("type", Type)}{A("value", Value ?? "")}{ControlAttrs(extra)}>");
    }
}

/// <summary><c>&lt;ds-textarea-field name="message" label="…" value="…" /&gt;</c></summary>
[HtmlTargetElement("ds-textarea-field", TagStructure = TagStructure.WithoutEndTag)]
public sealed class TextAreaFieldTagHelper : FieldTagHelper
{
    public string? Value { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var extra = output.TakeAttributes("class");
        Shell(output, $"<textarea{ControlAttrs(extra)}>{E(Value)}</textarea>");
    }
}

/// <summary><c>&lt;ds-select-field name="country" options="@opts" placeholder="Choose…" value="no" /&gt;</c>; <c>multiple</c> + <c>values</c> for several.</summary>
[HtmlTargetElement("ds-select-field", TagStructure = TagStructure.WithoutEndTag)]
public sealed class SelectFieldTagHelper : FieldTagHelper
{
    public IEnumerable<Option> Options { get; set; } = [];
    public string? Placeholder { get; set; }
    public bool Multiple { get; set; }
    public string? Value { get; set; }
    public IEnumerable<string>? Values { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var extra = output.TakeAttributes("class");
        var chosen = Values?.ToHashSet() ?? (Value is null ? [] : [Value]);
        var opts = (Placeholder is not null && !Multiple ? $"<option value=\"\">{E(Placeholder)}</option>" : "") +
            string.Concat(Options.Select(o => $"<option{A("value", o.Value)}{A("selected", chosen.Contains(o.Value))}{A("disabled", o.Disabled)}>{E(o.Label)}</option>"));
        Shell(output, $"<select{A("multiple", Multiple)}{ControlAttrs(extra)}>{opts}</select>");
    }
}

/// <summary>
/// Radio buttons, checkboxes or switches in a fieldset: <c>&lt;ds-choice-group type="radio" name="contact" legend="…" options="@o" value="email" /&gt;</c>.
/// Checkbox/switch take <c>values</c>.
/// </summary>
[HtmlTargetElement("ds-choice-group", TagStructure = TagStructure.WithoutEndTag)]
public sealed class ChoiceGroupTagHelper : FieldTagHelper
{
    /// <summary>radio | checkbox | switch</summary>
    public string Type { get; set; } = "radio";
    public string Legend { get; set; } = "";
    public IEnumerable<Option> Options { get; set; } = [];
    public string? Value { get; set; }
    public IEnumerable<string>? Values { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TakeAttributes("class");
        var chosen = Values?.ToHashSet() ?? (Value is null ? [] : [Value]);
        output.TagName = "fieldset";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("field", string.IsNullOrEmpty(Error) ? null : "is-invalid", Disabled ? "is-disabled" : null);
        output.Set("disabled", Disabled);
        output.Set("data-field", Name);
        output.Set("data-field-id", FieldId);
        output.Set("aria-describedby", DescribedBy(FieldId, Help, Error));
        var inputs = string.Concat(Options.Select((o, i) =>
            $"<label class=\"{Cx("check", Type == "switch" ? "switch" : null)}\"><input type=\"{(Type == "radio" ? "radio" : "checkbox")}\"{A("role", Type == "switch" ? "switch" : null)}" +
            $"{A("id", $"{FieldId}-{i}")}{A("name", Name)}{A("value", o.Value)}{A("checked", chosen.Contains(o.Value))}{A("disabled", Disabled || o.Disabled)}{A("aria-invalid", string.IsNullOrEmpty(Error) ? null : "true")}>{E(o.Label)}</label>"));
        output.Content.SetHtmlContent($"<legend class=\"field-label\">{E(Legend)}{Req(Required)}</legend>{inputs}{Messages(FieldId, Help, Error)}");
    }
}

/// <summary>
/// Shown on top of a form while it has (touched) invalid fields: <c>&lt;ds-form-alert count="2" /&gt;</c>.
/// The wrapper stays in the page (empty when there are no errors) so forms.js can update it while you type.
/// </summary>
[HtmlTargetElement("ds-form-alert", TagStructure = TagStructure.WithoutEndTag)]
public sealed class FormAlertTagHelper(Texts t) : TagHelper
{
    public int Count { get; set; }

    public static string Alert(Texts t, int count) => count == 0 ? "" :
        $"<div class=\"alert alert-danger form-alert show\" role=\"alert\">{Icons.Svg("alert")}<div><span class=\"alert-title\">{E(t["common:form.errorsTitle"])}</span><p>{E(t.T("common:form.errorsCount", new { count }))}</p></div></div>";

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Set("data-form-alert", true);
        output.Set("data-title", t["common:form.errorsTitle"]);
        output.Set("data-one", t.T("common:form.errorsCount", new { count = 1 }).Replace("1", "{n}"));
        output.Set("data-other", t.T("common:form.errorsCount", new { count = 2 }).Replace("2", "{n}"));
        output.Content.SetHtmlContent(Alert(t, Count));
    }
}

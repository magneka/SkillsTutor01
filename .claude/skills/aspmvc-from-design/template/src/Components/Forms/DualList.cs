using DesignSystem.Components.Buttons;
using DesignSystem.Components.Icon;
using DesignSystem.I18n;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Forms;

/// <summary>
/// Dual list selector (accumulator): pick items from an "available" list into a "chosen" list.
/// <c>&lt;ds-dual-list name="members" label="…" options="@o" value="@chosen" labels="@(new[]{"People","Team"})" ordered required /&gt;</c>.
/// The server renders the complete, styled control (and one hidden input per chosen value, so it posts with the form);
/// dual-list.js adds click/Shift+click, double-click, keyboard (Enter, Space, arrows, Home/End, Ctrl+A, Delete), drag and drop, filters and ordering.
/// <c>locked</c> options always stay chosen, <c>disabled</c> options can't be picked.
/// </summary>
[HtmlTargetElement("ds-dual-list", TagStructure = TagStructure.WithoutEndTag)]
public sealed class DualListTagHelper(Texts t) : FieldTagHelper
{
    public IEnumerable<Option> Options { get; set; } = [];
    /// <summary>The chosen values, in order.</summary>
    public IEnumerable<string> Value { get; set; } = [];
    /// <summary>Headings of the two lists. Defaults to the translated "Available" / "Selected".</summary>
    public IReadOnlyList<string>? Labels { get; set; }
    /// <summary>Adds up/down buttons: the order of the chosen values is the user's order.</summary>
    public bool Ordered { get; set; }

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        output.TakeAttributes("class");
        var uid = FieldId;
        var opts = Options.ToList();
        var chosen = Value.Where(v => opts.Any(o => o.Value == v)).ToList();
        var names = new[] { Labels?.ElementAtOrDefault(0) ?? t["common:dualList.available"], Labels?.ElementAtOrDefault(1) ?? t["common:dualList.selected"] };
        var items = new[] { opts.Where(o => !chosen.Contains(o.Value)).ToList(), chosen.Select(v => opts.First(o => o.Value == v)).ToList() };
        string OptId(string v) => $"{uid}-o{opts.FindIndex(o => o.Value == v)}";

        string Pane(int k)
        {
            var side = k == 0 ? "a" : "b";
            var list = items[k];
            var li = list.Count == 0
                ? $"<li class=\"dl-empty\" role=\"presentation\">{E(t["common:dualList.noItems"])}</li>"
                : string.Concat(list.Select(o =>
                    $"<li{A("id", OptId(o.Value))} role=\"option\" aria-selected=\"false\"{A("aria-disabled", o.Disabled || o.Locked ? "true" : null)}{A("data-value", o.Value)}{A("data-i", opts.IndexOf(o))}" +
                    $"{A("data-fixed", o.Disabled || o.Locked)}{A("draggable", !Disabled && !o.Disabled && !o.Locked ? "true" : null)}>{E(o.Label)}</li>"));
            return $"<div class=\"dl-pane dl-{side}\"><div class=\"dl-head\"><span id=\"{uid}-{side}h\">{E(names[k])}</span><span class=\"badge badge-neutral dl-count\">{list.Count}</span></div>" +
                $"<input type=\"search\" class=\"dl-filter\" placeholder=\"{E(t["common:dualList.filter"])}\" aria-label=\"{E(t.T("common:dualList.filterList", new { list = names[k] }))}\" aria-controls=\"{uid}-{side}\"{A("disabled", Disabled)}>" +
                $"<ul class=\"dl-list\" id=\"{uid}-{side}\" role=\"listbox\" aria-multiselectable=\"true\" aria-labelledby=\"{uid}-l {uid}-{side}h\" tabindex=\"{(Disabled ? -1 : 0)}\"" +
                $"{A("aria-invalid", k == 1 && !string.IsNullOrEmpty(Error) ? "true" : null)}>{li}</ul></div>";
        }

        string Btn(string act, string icon, string text) =>
            $"<button type=\"button\" class=\"{ButtonTagHelper.ClassName(appearance: "outline", size: "sm", iconOnly: true)}\" data-dl=\"{act}\" aria-label=\"{E(text)}\" data-tip=\"{E(text)}\" disabled>{Icons.Svg(icon)}</button>";

        var actions = Btn("add", "chevron", t["common:dualList.add"]) + Btn("addAll", "chevrons", t["common:dualList.addAll"]) +
            Btn("remove", "chevron", t["common:dualList.remove"]) + Btn("removeAll", "chevrons", t["common:dualList.removeAll"]) +
            (Ordered ? "<hr>" + Btn("up", "chevron", t["common:dualList.up"]) + Btn("down", "chevron", t["common:dualList.down"]) : "");

        var i18n = new Dictionary<string, string>
        {
            ["noItems"] = t["common:dualList.noItems"], ["noMatches"] = t["common:dualList.noMatches"],
            ["movedOne"] = t.T("common:dualList.moved", new { count = 1, list = "{list}" }), ["movedOther"] = t.T("common:dualList.moved", new { count = 2, list = "{list}" }).Replace("2", "{n}"),
            ["movedUp"] = t["common:dualList.movedUp"], ["movedDown"] = t["common:dualList.movedDown"],
        };

        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("field", string.IsNullOrEmpty(Error) ? null : "is-invalid", Disabled ? "is-disabled" : null);
        output.Set("data-field", Name);
        output.Set("data-field-id", uid);
        var hidden = string.IsNullOrEmpty(Name) ? "" : string.Concat(chosen.Select(v => $"<input type=\"hidden\"{A("name", Name)}{A("value", v)}>"));
        output.Content.SetHtmlContent(
            $"<span class=\"field-label\" id=\"{uid}-l\">{E(Label)}{Req(Required)}</span>" +
            $"<div class=\"{Cx("dual-list", Disabled ? "is-disabled" : null)}\" role=\"group\" aria-labelledby=\"{uid}-l\"{A("aria-describedby", DescribedBy(uid, Help, Error))}" +
            $" data-dual-list{A("data-name", Name)}{A("data-ordered", Ordered)}{A("data-disabled", Disabled)} data-i18n=\"{E(Json(i18n))}\">" +
            Pane(0) + $"<div class=\"dl-actions\">{actions}</div>" + Pane(1) +
            $"<span class=\"sr-only\" aria-live=\"polite\"></span><span class=\"dl-values\" hidden>{hidden}</span></div>" +
            Messages(uid, Help, Error));
    }
}

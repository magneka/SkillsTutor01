using System.Text;
using DesignSystem.Components.Icon;
using DesignSystem.I18n;
using Microsoft.AspNetCore.Razor.TagHelpers;
using static DesignSystem.Components.Html;

namespace DesignSystem.Components.Board;

/// <summary>
/// Task board with swimlanes: <c>&lt;ds-board model="@Model" /&gt;</c>. Status columns with WIP limits, lanes grouped by
/// assignee, epic or priority (collapsible), filter, issue count, cards (type, key, title, epic, labels, points, priority, avatar).
/// Presentational and server-rendered in the design system's DOM (same classes as DS.board and the SPA templates).
/// Without JavaScript the toolbar is a GET form and lane / collapse-all buttons post to the hidden form <c>FormId</c>.
/// board.js adds drag and drop, keyboard moves, the details dialog (from the per-card &lt;template&gt;s) and announcements.
/// </summary>
[HtmlTargetElement("ds-board", TagStructure = TagStructure.WithoutEndTag)]
public sealed class BoardTagHelper(Texts t) : TagHelper
{
    public BoardViewModel Model { get; set; } = null!;
    /// <summary>Prefix for element ids (lanes, help text, dialog).</summary>
    public string Id { get; set; } = "board";

    private static readonly Dictionary<string, string> TypeIcon = new() { ["story"] = "bookmark", ["bug"] = "bug", ["task"] = "check" };
    private static readonly Dictionary<string, string> PrioIcon = new() { ["highest"] = "chevrons", ["high"] = "chevron", ["medium"] = "equal", ["low"] = "chevron" };

    public override void Process(TagHelperContext context, TagHelperOutput output)
    {
        var m = Model;
        var g = m.GroupBy;
        var shown = m.Items.Where(i => BoardLogic.Matches(i, m.Filter, m.Culture)).ToList();
        var filtering = m.Filter.Trim().Length > 0;
        var allLanes = BoardLogic.LanesFor(m.Items.Select(i => i.Card), g, m.Culture);
        var lanes = allLanes.Where(v => !filtering || shown.Any(i => BoardLogic.LaneOf(i.Card, g) == v)).ToList();
        var allCollapsed = g.Length > 0 && allLanes.All(m.Collapsed.Contains);
        var epicNames = m.Items.Where(i => i.Card.Epic is not null).GroupBy(i => i.Card.Epic!).ToDictionary(x => x.Key, x => x.First().EpicName ?? x.Key);
        string EpicName(string e) => epicNames.TryGetValue(e, out var n) ? n : e;
        string LaneLabel(string v) => g.Length == 0 ? t["board.allIssues"] : v.Length > 0 ? (g == "priority" ? t[$"board.priority.{v}"] : g == "epic" ? EpicName(v) : v)
            : t[g == "assignee" ? "board.unassigned" : g == "epic" ? "board.noEpic" : "board.noPriority"];
        string ColLabel(string k) => m.Columns.FirstOrDefault(c => c.Key == k)?.Label ?? k;
        string Avatar(string? n) => !string.IsNullOrEmpty(n)
            ? $"<span class=\"avatar\" style=\"--av:var(--{BoardLogic.Tone(n)});--avf:var(--{BoardLogic.Tone(n)}-fg)\" title=\"{E(n)}\"><span aria-hidden=\"true\">{E(BoardLogic.Initials(n))}</span><span class=\"sr-only\">{E(t.T("board.assignee", new { name = n }))}</span></span>"
            : $"<span class=\"avatar avatar-empty\" title=\"{E(t["board.unassigned"])}\">{Icons.Svg("user")}<span class=\"sr-only\">{E(t["board.unassigned"])}</span></span>";
        string Prio(string? p)
        {
            if (string.IsNullOrEmpty(p)) return "";
            var label = E(t.T("board.priorityOf", new { p = t[$"board.priority.{p}"] }));
            return $"<span class=\"priority priority-{E(p)}\" title=\"{label}\">{Icons.Svg(PrioIcon.GetValueOrDefault(p, "equal"))}<span class=\"sr-only\">{label}</span></span>";
        }
        string LaneLead(string v) => g == "assignee" ? Avatar(v) : g == "priority" ? Prio(v) : v.Length > 0 ? $"<span class=\"epic-dot\" style=\"--e:var(--{BoardLogic.Tone(v)})\"></span>" : "";
        string TypeOf(BoardCard c) => BoardLogic.Types.Contains(c.Type) ? c.Type : "task";

        string Card(BoardItem i, bool done)
        {
            var c = i.Card;
            var type = TypeOf(c);
            var tags = c.Epic is not null || c.Labels is { Count: > 0 }
                ? "<div class=\"board-card-tags\">" +
                  (c.Epic is null ? "" : $"<span class=\"epic-tag\" style=\"--e:var(--{BoardLogic.Tone(c.Epic)})\"><span class=\"sr-only\">{E(t["board.epic"])}: </span>{E(EpicName(c.Epic))}</span>") +
                  string.Concat((c.Labels ?? []).Select(l => $"<span class=\"badge badge-neutral\">{E(l)}</span>")) + "</div>"
                : "";
            var points = c.Points is { } p ? $"<span class=\"board-points\" title=\"{E(t["board.points"])}\"><span class=\"sr-only\">{E(t["board.points"])}: </span>{p}</span>" : "";
            return $"<li class=\"{Cx("board-card", done ? "is-done" : null)}\" data-id=\"{E(c.Id)}\" tabindex=\"0\" draggable=\"true\" aria-describedby=\"{E(Id)}-help\">" +
                $"<p class=\"board-card-title\">{E(i.Title)}</p>{tags}" +
                $"<div class=\"board-card-meta\"><span class=\"issue-type type-{type}\" title=\"{E(t[$"board.type.{type}"])}\">{Icons.Svg(TypeIcon[type])}<span class=\"sr-only\">{E(t[$"board.type.{type}"])}</span></span>" +
                $"<span class=\"board-key\">{E(c.Id)}</span><span class=\"board-spacer\"></span>{points}{Prio(c.Priority)}{Avatar(c.Assignee)}</div></li>";
        }

        // column heads: counts of all cards (not only the filtered ones), red over the WIP limit
        var head = new StringBuilder("<div class=\"board-row board-head\">");
        foreach (var col in m.Columns)
        {
            var n = m.Items.Count(i => i.Card.Status == col.Key);
            var over = col.Limit is { } lim && n > lim;
            head.Append($"<div class=\"{Cx("board-col-head", over ? "is-over-limit" : null)}\"><span>{E(col.Label)}</span><span class=\"board-count\">{n}")
                .Append(col.Limit is { } l ? $"<small> / {E(t.T("board.max", new { n = l }))}</small>" : "")
                .Append(over ? $"<span class=\"sr-only\">{E(t["board.overLimit"])}</span>" : "").Append("</span></div>");
        }
        head.Append("</div>");

        var body = new StringBuilder();
        for (var li = 0; li < lanes.Count; li++)
        {
            var v = lanes[li];
            var vis = shown.Where(i => BoardLogic.LaneOf(i.Card, g) == v).ToList();
            var open = !m.Collapsed.Contains(v);
            var rowId = $"{Id}-l{li}";
            body.Append($"<section class=\"board-lane\" data-lane=\"{E(v)}\" aria-label=\"{E(LaneLabel(v))}\">");
            if (g.Length > 0)
                body.Append($"<h3 class=\"board-lane-head\"><button type=\"submit\" form=\"{E(m.FormId)}\" formaction=\"{E(m.Action)}/lane\" name=\"lane\" value=\"{E(v)}\" aria-expanded=\"{(open ? "true" : "false")}\" aria-controls=\"{rowId}\">")
                    .Append(Icons.Svg("chevron")).Append(LaneLead(v))
                    .Append($"<span class=\"board-lane-name\">{E(LaneLabel(v))}</span><span class=\"board-lane-count\">{E(t.T("board.issues", new { count = vis.Count }))}</span></button></h3>");
            body.Append($"<div class=\"board-row\" id=\"{rowId}\"{A("hidden", !open)}>");
            for (var ci = 0; ci < m.Columns.Count; ci++)
            {
                var col = m.Columns[ci];
                body.Append($"<ul class=\"board-cell\" data-col=\"{E(col.Key)}\" aria-label=\"{E(LaneLabel(v))}, {E(col.Label)}\">")
                    .Append(string.Concat(vis.Where(i => i.Card.Status == col.Key).Select(i => Card(i, ci == m.Columns.Count - 1))))
                    .Append("</ul>");
            }
            body.Append("</div></section>");
        }
        if (shown.Count == 0) body.Append($"<p class=\"board-empty text-muted\">{E(t["board.noMatch"])}</p>");

        // details dialog content per card (board.js copies it into the dialog): fields + "move to" buttons for touch
        var details = new StringBuilder($"<div hidden data-board-details>");
        foreach (var i in m.Items)
        {
            var c = i.Card;
            details.Append($"<template data-card=\"{E(c.Id)}\" data-title=\"{E($"{c.Id}: {i.Title}")}\" data-lane=\"{E(BoardLogic.LaneOf(c, g))}\">")
                .Append("<dl class=\"board-details\">")
                .Append($"<dt>{E(t["board.status"])}</dt><dd>{E(ColLabel(c.Status))}</dd>")
                .Append($"<dt>{E(t["board.typeLabel"])}</dt><dd>{E(t[$"board.type.{TypeOf(c)}"])}</dd>")
                .Append($"<dt>{E(t["board.group.assignee"])}</dt><dd>{E(c.Assignee ?? t["board.unassigned"])}</dd>")
                .Append($"<dt>{E(t["board.epic"])}</dt><dd>{E(c.Epic is null ? t["board.none"] : EpicName(c.Epic))}</dd>")
                .Append($"<dt>{E(t["board.group.priority"])}</dt><dd>{E(c.Priority is null ? t["board.none"] : t[$"board.priority.{c.Priority}"])}</dd>")
                .Append($"<dt>{E(t["board.points"])}</dt><dd>{(c.Points is { } p ? p.ToString(m.Culture) : "–")}</dd></dl>")
                .Append($"<div data-footer><span class=\"board-move-label\">{E(t["board.moveTo"])}</span>")
                .Append(string.Concat(m.Columns.Where(col => col.Key != c.Status).Select(col => $"<button type=\"button\" class=\"btn btn-outline btn-sm\" data-move-to=\"{E(col.Key)}\">{E(col.Label)}</button>")))
                .Append("</div></template>");
        }
        details.Append("</div>");

        var groups = string.Concat(BoardLogic.GroupBys.Select(x => $"<option value=\"{x}\"{A("selected", x == g)}>{E(t[$"board.group.{(x.Length == 0 ? "none" : x)}"])}</option>"));
        string Tpl(string key, object args) => t.T(key, args);

        output.TagName = "div";
        output.TagMode = TagMode.StartTagAndEndTag;
        output.Classes("board");
        output.Set("data-board", true);
        output.Set("data-action", m.Action);
        output.Set("data-form", m.FormId);
        output.Set("data-group", g);
        // texts for board.js, with {placeholders} filled in on the client
        output.Set("data-t-picked-up", Tpl("board.pickedUp", new { id = "{id}", where = "{where}" }));
        output.Set("data-t-dropped", Tpl("board.dropped", new { id = "{id}", where = "{where}" }));
        output.Set("data-t-moved", Tpl("board.moved", new { id = "{id}", where = "{where}" }));
        output.Set("data-t-cancelled", Tpl("board.cancelled", new { where = "{where}" }));
        output.Set("data-t-position", Tpl("board.position", new { col = "{col}", lane = "{lane}", n = "{n}", total = "{total}" }));
        output.Set("data-t-collapse-all", t["board.collapseAll"]);
        output.Set("data-t-expand-all", t["board.expandAll"]);
        output.Content.SetHtmlContent(
            $"<form class=\"board-toolbar\" method=\"get\" action=\"{E(m.Action)}\">" +
            $"<input type=\"search\" name=\"q\" value=\"{E(m.Filter)}\" placeholder=\"{E(t["board.filter"])}\" aria-label=\"{E(t["board.filter"])}\">" +
            $"<label>{E(t["board.groupBy"])} <select name=\"group\">{groups}</select></label>" +
            $"<noscript><button type=\"submit\" class=\"btn btn-outline btn-sm\">{E(t["board.apply"])}</button></noscript>" +
            $"<button type=\"submit\" class=\"btn btn-ghost btn-sm\" form=\"{E(m.FormId)}\" formaction=\"{E(m.Action)}/collapse\" name=\"all\" value=\"{(allCollapsed ? "false" : "true")}\" data-board-collapse{A("disabled", g.Length == 0)}>{E(t[allCollapsed ? "board.expandAll" : "board.collapseAll"])}</button>" +
            $"<span class=\"badge badge-neutral\" data-board-count>{E(t.T("board.issues", new { count = shown.Count }))}</span></form>" +
            $"<div class=\"board-scroll\"><div class=\"board-inner\" style=\"--cols:{m.Columns.Count}\">{head}{body}</div></div>" +
            $"<p class=\"sr-only\" id=\"{E(Id)}-help\">{E(t["board.help"])}</p><div class=\"sr-only\" aria-live=\"assertive\"></div>" +
            details +
            $"<dialog class=\"modal\" id=\"{E(Id)}-dialog\" data-modal data-board-dialog><div class=\"modal-header\"><h2></h2><button type=\"button\" class=\"btn btn-ghost btn-icon btn-sm\" data-modal-close=\"close\" aria-label=\"{E(t["actions.close"])}\">{Icons.Svg("x")}</button></div>" +
            "<div class=\"modal-body\"></div><div class=\"modal-footer\"></div></dialog>");
    }
}

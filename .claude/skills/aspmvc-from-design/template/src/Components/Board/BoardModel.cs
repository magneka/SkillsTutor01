using System.Globalization;

namespace DesignSystem.Components.Board;

/// <summary>An issue on the board. <c>Type</c>: story | bug | task. <c>Priority</c>: highest | high | medium | low (or none).
/// <c>Epic</c> is a key (its display name comes from the page texts).</summary>
public sealed record BoardCard(string Id, string Status, string Type, string? Priority = null, string? Assignee = null, string? Epic = null, int? Points = null, IReadOnlyList<string>? Labels = null);

/// <summary>A status column; over its WIP <c>Limit</c> the head turns red.</summary>
public sealed record BoardColumn(string Key, string Label, int? Limit = null);

/// <summary>A move: to a column and lane (null = keep the lane), before another card (null = last in that cell).</summary>
public sealed record BoardMove(string Id, string Status, string? Lane = null, string? BeforeId = null);

/// <summary>A card with its display texts (title and epic name in the current language).</summary>
public sealed record BoardItem(BoardCard Card, string Title, string? EpicName = null);

/// <summary>Everything the presentational board shows. <c>Action</c> = the board's base URL; <c>FormId</c> = the hidden form with the antiforgery token.</summary>
public sealed record BoardViewModel(
    IReadOnlyList<BoardColumn> Columns, IReadOnlyList<BoardItem> Items, string GroupBy, IReadOnlyList<string> Collapsed, string Filter,
    CultureInfo Culture, string Action, string FormId = "board-actions");

/// <summary>Board model: pure, tested helpers shared by the board store and the &lt;ds-board&gt; tag helper.</summary>
public static class BoardLogic
{
    public static readonly string[] Priorities = ["highest", "high", "medium", "low"];
    public static readonly string[] GroupBys = ["assignee", "epic", "priority", ""];
    public static readonly string[] Types = ["story", "bug", "task"];

    /// <summary>"assignee" | "epic" | "priority" | "" (no lanes); anything else is "".</summary>
    public static string NormalizeGroupBy(string? g) => GroupBys.Contains(g ?? "") ? g ?? "" : "";

    /// <summary>The value a card has for the grouped field ("" = none: Unassigned, No epic, …).</summary>
    public static string LaneOf(BoardCard c, string groupBy) => groupBy switch
    {
        "assignee" => c.Assignee ?? "",
        "epic" => c.Epic ?? "",
        "priority" => c.Priority ?? "",
        _ => "",
    };

    /// <summary>Lane values in display order: priorities highest → low, otherwise the culture's collation (nb/nn: Æ Ø Å after Z), "none" last.</summary>
    public static IReadOnlyList<string> LanesFor(IEnumerable<BoardCard> cards, string groupBy, CultureInfo culture)
    {
        var vals = cards.Select(c => LaneOf(c, groupBy)).Distinct().ToList();
        if (groupBy == "priority")
            return [.. vals.OrderBy(v => Array.IndexOf(Priorities, v) is var i && i >= 0 ? i : 9)];
        var cmp = culture.CompareInfo;
        vals.Sort((a, b) => a.Length == 0 != (b.Length == 0) ? (a.Length == 0 ? 1 : -1) : cmp.Compare(a, b));
        return vals;
    }

    /// <summary>The card with the grouped field set to a lane value ("" clears it; an unknown priority clears it).</summary>
    public static BoardCard WithLane(BoardCard c, string groupBy, string lane)
    {
        var v = lane.Length == 0 ? null : lane;
        return groupBy switch
        {
            "assignee" => c with { Assignee = v },
            "epic" => c with { Epic = v },
            "priority" => c with { Priority = v is not null && Priorities.Contains(v) ? v : null },
            _ => c,
        };
    }

    /// <summary>Moves a card to a column and lane (changing the grouped field), before another card or last. Returns the new order.</summary>
    public static List<BoardCard> Move(IReadOnlyList<BoardCard> cards, BoardMove m, string groupBy)
    {
        var list = cards.ToList();
        var i = list.FindIndex(c => c.Id == m.Id);
        if (i < 0) return list;
        var c = list[i] with { Status = m.Status };
        list.RemoveAt(i);
        if (groupBy.Length > 0 && m.Lane is not null && LaneOf(c, groupBy) != m.Lane) c = WithLane(c, groupBy, m.Lane);
        var j = m.BeforeId is null ? -1 : list.FindIndex(x => x.Id == m.BeforeId);
        if (j < 0) list.Add(c); else list.Insert(j, c);
        return list;
    }

    /// <summary>Filter: id, title, epic name, assignee and labels contain the term (case-insensitive in the culture).</summary>
    public static bool Matches(BoardItem item, string? filter, CultureInfo culture)
    {
        var term = (filter ?? "").Trim().ToLower(culture);
        if (term.Length == 0) return true;
        var c = item.Card;
        return new[] { c.Id, item.Title, item.EpicName, c.Assignee }.Concat(c.Labels ?? [])
            .Any(v => (v ?? "").ToLower(culture).Contains(term, StringComparison.Ordinal));
    }

    /// <summary>The design-system tone for a name (same hash as the SPA templates), used for avatars and epics.</summary>
    public static string Tone(string s)
    {
        string[] tones = ["primary", "accent", "extra1", "extra2", "secondary"];
        return tones[s.Sum(ch => (int)ch) % tones.Length];
    }

    public static string Initials(string name) => string.Concat(name.Split(' ', StringSplitOptions.RemoveEmptyEntries).Take(2).Select(w => w[0]));
}

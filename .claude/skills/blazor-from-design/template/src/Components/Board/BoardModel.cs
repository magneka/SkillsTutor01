using System.Globalization;

namespace DesignSystem.Components.Board;

public enum IssueType { Story, Bug, Task }

/// <summary>Highest → low (the lane order).</summary>
public enum Priority { Highest, High, Medium, Low }

/// <summary>The field the swimlanes are grouped by (<see cref="None"/>: one lane with every card).</summary>
public enum GroupBy { Assignee, Epic, Priority, None }

/// <summary>An issue on the board. <see cref="Status"/> is a column key; <see cref="Title"/> is shown as is.</summary>
public sealed record BoardCard(string Id, string Status, IssueType Type)
{
    public Priority? Priority { get; init; }
    public string? Assignee { get; init; }
    public string? Epic { get; init; }
    public int? Points { get; init; }
    public IReadOnlyList<string> Labels { get; init; } = [];
    public string? Title { get; init; }
}

/// <summary>A status column with an optional work-in-progress limit.</summary>
public sealed record BoardColumn(string Key, string Label, int? Limit = null);

/// <summary>Move a card to a column (<see cref="Status"/>) and lane, before another card or last (<see cref="BeforeId"/> null).</summary>
public sealed record BoardMove(string Id, string Status, string? Lane = null, string? BeforeId = null);

/// <summary>What a key press on a card does (see <see cref="BoardModel.OnKey"/>).</summary>
public abstract record KeyOutcome
{
    public sealed record PickUp : KeyOutcome;
    public sealed record Drop : KeyOutcome;
    public sealed record Cancel : KeyOutcome;
    public sealed record Open : KeyOutcome;
    /// <summary>Move focus to another card.</summary>
    public sealed record Focus(string Id) : KeyOutcome;
    public sealed record Move(BoardMove To) : KeyOutcome;
}

/// <summary>Board rules: lane order, moves, filter and keyboard. Pure and tested; shared by the <c>Board</c> component and the board store.</summary>
public static class BoardModel
{
    public static string Key(this IssueType t) => t.ToString().ToLowerInvariant();
    public static string Key(this Priority p) => p.ToString().ToLowerInvariant();

    /// <summary>"" for none (also the group-by select's option value).</summary>
    public static string Key(this GroupBy g) => g == GroupBy.None ? "" : g.ToString().ToLowerInvariant();

    /// <summary>In the order of the toolbar's select.</summary>
    public static readonly IReadOnlyList<GroupBy> GroupByOptions = [GroupBy.Assignee, GroupBy.Epic, GroupBy.Priority, GroupBy.None];

    public static Priority? ParsePriority(string? s) => Enum.GetValues<Priority>().Cast<Priority?>().FirstOrDefault(p => p!.Value.Key() == s);
    public static GroupBy ParseGroupBy(string? s) => GroupByOptions.FirstOrDefault(g => g.Key() == s, GroupBy.None);

    /// <summary>The value a card has for the grouped field ("" = none: Unassigned, No epic, …).</summary>
    public static string LaneOf(BoardCard c, GroupBy g) => g switch
    {
        GroupBy.Assignee => c.Assignee ?? "",
        GroupBy.Epic => c.Epic ?? "",
        GroupBy.Priority => c.Priority?.Key() ?? "",
        _ => "",
    };

    /// <summary>Lane values in display order: priorities highest → low, otherwise sorted for the culture (ICU: Æ Ø Å after Z in nb/nn), "none" last.</summary>
    public static List<string> LanesFor(IEnumerable<BoardCard> cards, GroupBy g, CultureInfo culture)
    {
        var vals = cards.Select(c => LaneOf(c, g)).Distinct().ToList();
        if (g == GroupBy.Priority)
            return [.. vals.OrderBy(v => ParsePriority(v) is { } p ? (int)p : 9)];
        var cmp = culture.CompareInfo;
        vals.Sort((a, b) => a.Length == 0 || b.Length == 0 ? (a.Length == 0).CompareTo(b.Length == 0) : cmp.Compare(a, b, CompareOptions.IgnoreCase));
        return vals;
    }

    /// <summary>A copy of <paramref name="cards"/> with the card moved to a column and lane (changing the grouped field), before another card or last.</summary>
    public static List<BoardCard> Moved(IEnumerable<BoardCard> cards, BoardMove m, GroupBy g)
    {
        var list = cards.ToList();
        var i = list.FindIndex(c => c.Id == m.Id);
        if (i < 0) return list;
        var c = list[i] with { Status = m.Status };
        list.RemoveAt(i);
        if (m.Lane is { } lane && g != GroupBy.None && LaneOf(c, g) != lane)
        {
            var v = lane.Length == 0 ? null : lane;
            c = g switch
            {
                GroupBy.Assignee => c with { Assignee = v },
                GroupBy.Epic => c with { Epic = v },
                _ => c with { Priority = ParsePriority(v) },
            };
        }
        var j = m.BeforeId is null ? -1 : list.FindIndex(x => x.Id == m.BeforeId);
        if (j >= 0) list.Insert(j, c); else list.Add(c);
        return list;
    }

    /// <summary>Does a card match the filter (<paramref name="term"/> trimmed and lower-cased)? Searches key, title, epic name, assignee and labels.</summary>
    public static bool Matches(BoardCard c, string term, Func<string, string> epicName)
    {
        if (term.Length == 0) return true;
        bool Has(string? v) => v is not null && v.Contains(term, StringComparison.CurrentCultureIgnoreCase);
        return Has(c.Id) || Has(c.Title) || (c.Epic is { } e && Has(epicName(e))) || Has(c.Assignee) || c.Labels.Any(Has);
    }

    /// <summary>Ids of the (shown) cards in one cell, in order.</summary>
    public static List<string> CellIds(IEnumerable<BoardCard> shown, GroupBy g, string lane, string col) =>
        [.. shown.Where(c => LaneOf(c, g) == lane && c.Status == col).Select(c => c.Id)];

    /// <summary>
    /// Keyboard on a card. Not grabbed: arrows move focus, Space picks up, Enter opens.
    /// Grabbed: left/right change the column; up/down change the order in the cell, then the lane; Space/Enter/Tab drop; Escape cancels.
    /// <paramref name="shown"/> = the filtered cards in display order, <paramref name="openLanes"/> = the lanes that are not collapsed. Null = nothing to do.
    /// </summary>
    public static KeyOutcome? OnKey(string key, BoardCard c, bool grabbed, IReadOnlyList<BoardCard> shown, IReadOnlyList<BoardColumn> columns, GroupBy g, IReadOnlyList<string> openLanes)
    {
        var lane = LaneOf(c, g);
        var ci = Math.Max(0, columns.ToList().FindIndex(x => x.Key == c.Status));
        List<string> Ids(string l, string col) => CellIds(shown, g, l, col);
        var here = Ids(lane, c.Status);
        var idx = Math.Max(0, here.IndexOf(c.Id));
        var li = openLanes.ToList().IndexOf(lane);
        if (!grabbed)
        {
            switch (key)
            {
                case " ": return new KeyOutcome.PickUp();
                case "Enter": return new KeyOutcome.Open();
                case "ArrowUp" or "ArrowDown":
                {
                    // previous / next card in this column, across open lanes
                    var col = openLanes.SelectMany(v => Ids(v, c.Status)).ToList();
                    var at = col.IndexOf(c.Id);
                    if (at < 0) return null;
                    at += key == "ArrowUp" ? -1 : 1;
                    return at >= 0 && at < col.Count ? new KeyOutcome.Focus(col[at]) : null;
                }
                case "ArrowLeft" or "ArrowRight":
                {
                    // nearest card in the next non-empty column of this lane
                    var d = key == "ArrowLeft" ? -1 : 1;
                    for (var i = ci + d; i >= 0 && i < columns.Count; i += d)
                    {
                        var o = Ids(lane, columns[i].Key);
                        if (o.Count > 0) return new KeyOutcome.Focus(o[Math.Min(idx, o.Count - 1)]);
                    }
                    return null;
                }
                default: return null;
            }
        }
        List<string> Others(string l, string col) => [.. Ids(l, col).Where(x => x != c.Id)];
        static string? At(List<string> l, int i) => i >= 0 && i < l.Count ? l[i] : null;
        KeyOutcome Mv(string status, string toLane, string? before) => new KeyOutcome.Move(new BoardMove(c.Id, status, toLane, before));
        return key switch
        {
            " " or "Enter" or "Tab" => new KeyOutcome.Drop(),
            "Escape" => new KeyOutcome.Cancel(),
            "ArrowLeft" when ci > 0 => Mv(columns[ci - 1].Key, lane, At(Others(lane, columns[ci - 1].Key), idx)),
            "ArrowRight" when ci + 1 < columns.Count => Mv(columns[ci + 1].Key, lane, At(Others(lane, columns[ci + 1].Key), idx)),
            "ArrowUp" when idx > 0 => Mv(c.Status, lane, here[idx - 1]),
            "ArrowUp" when li > 0 => Mv(c.Status, openLanes[li - 1], null),
            "ArrowDown" when idx + 1 < here.Count => Mv(c.Status, lane, At(Others(lane, c.Status), idx + 1)),
            "ArrowDown" when li >= 0 && li + 1 < openLanes.Count => Mv(c.Status, openLanes[li + 1], Ids(openLanes[li + 1], c.Status).FirstOrDefault()),
            _ => null,
        };
    }

    private static readonly string[] Tones = ["primary", "accent", "extra1", "extra2", "secondary"];

    /// <summary>A colour token per name (sum of the UTF-16 codes, like the other templates, so a name keeps its colour).</summary>
    public static string Tone(string s) => Tones[s.Sum(ch => (int)ch) % Tones.Length];

    public static string Initials(string name) => string.Concat(name.Split(' ', StringSplitOptions.RemoveEmptyEntries).Take(2).Select(w => w[0]));
}

using System.Text.Json;
using DesignSystem.Components.Board;

namespace DesignSystem.Stores.Board;

/// <summary>
/// The board: cards in display order, grouping, collapsed lanes and the filter. Immutable; every action returns a new state
/// (the same actions as the SPA templates' board store). <c>Snapshot</c> = the cards before a keyboard move started (Esc puts them back).
/// </summary>
public sealed record BoardState(IReadOnlyList<BoardCard> Cards, string GroupBy = "assignee", IReadOnlyList<string>? Collapsed = null, string Filter = "", IReadOnlyList<BoardCard>? Snapshot = null)
{
    public static BoardState Initial => new(DemoCards.Cards);

    [System.Text.Json.Serialization.JsonIgnore] public IReadOnlyList<string> CollapsedLanes => Collapsed ?? [];

    /// <summary>Moves a card. <paramref name="snapshot"/> = first move of a keyboard pick-up: remember the cards for Esc.
    /// Unknown cards and columns are ignored.</summary>
    public BoardState Move(BoardMove m, bool snapshot = false)
    {
        if (!Cards.Any(c => c.Id == m.Id) || !DemoCards.Columns.Any(c => c.Key == m.Status)) return this;
        return this with { Cards = BoardLogic.Move(Cards, m, GroupBy), Snapshot = snapshot ? Cards : Snapshot };
    }

    /// <summary>Esc while moving with the keyboard: the cards as they were before the first move.</summary>
    public BoardState Cancel() => Snapshot is null ? this : this with { Cards = Snapshot, Snapshot = null };

    public BoardState WithGroupBy(string? g) => BoardLogic.NormalizeGroupBy(g) is var n && n == GroupBy ? this : this with { GroupBy = n, Collapsed = [], Snapshot = null };

    public BoardState ToggleLane(string lane) =>
        this with { Collapsed = CollapsedLanes.Contains(lane) ? [.. CollapsedLanes.Where(x => x != lane)] : [.. CollapsedLanes, lane] };

    public BoardState WithCollapsed(IEnumerable<string> lanes) => this with { Collapsed = [.. lanes.Distinct()] };

    public BoardState WithFilter(string? filter) => this with { Filter = filter ?? "" };

    /// <summary>Lane values for the current grouping, in display order.</summary>
    public IReadOnlyList<string> Lanes(System.Globalization.CultureInfo culture) => GroupBy.Length == 0 ? [] : BoardLogic.LanesFor(Cards, GroupBy, culture);
}

/// <summary>The board per visitor, kept in the session: moves, grouping and collapsed lanes survive leaving the page (like the form drafts).</summary>
public sealed class BoardStore(IHttpContextAccessor http)
{
    private const string Key = "board:state";
    private ISession Session => http.HttpContext?.Session ?? throw new InvalidOperationException("No session");

    public BoardState State => Session.GetString(Key) is { } json ? JsonSerializer.Deserialize<BoardState>(json) ?? BoardState.Initial : BoardState.Initial;

    public BoardState Update(Func<BoardState, BoardState> action)
    {
        var next = action(State);
        Session.SetString(Key, JsonSerializer.Serialize(next));
        return next;
    }
}

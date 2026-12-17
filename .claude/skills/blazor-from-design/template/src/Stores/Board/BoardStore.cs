using DesignSystem.Components.Board;

namespace DesignSystem.Stores.Board;

/// <summary>
/// Board state: cards (in display order), grouping, collapsed lanes and filter. A singleton, so moves are kept when you leave the page.
/// The <c>Board</c> component is presentational; the board page wires it to this store.
/// </summary>
public sealed class BoardStore : Store
{
    public IReadOnlyList<BoardCard> Cards { get; private set; } = DemoCards.All;
    public GroupBy GroupBy { get; private set; } = GroupBy.Assignee;
    /// <summary>Lane values that are collapsed.</summary>
    public IReadOnlyList<string> Collapsed { get; private set; } = [];
    public string Filter { get; private set; } = "";

    public void Move(BoardMove m) { Cards = BoardModel.Moved(Cards, m, GroupBy); Notify(); }

    /// <summary>Put the cards back (Escape while moving with the keyboard).</summary>
    public void Restore(IReadOnlyList<BoardCard> cards) { Cards = [.. cards]; Notify(); }

    /// <summary>Regrouping expands every lane.</summary>
    public void SetGroupBy(GroupBy g) { GroupBy = g; Collapsed = []; Notify(); }

    public void ToggleLane(string lane)
    {
        Collapsed = Collapsed.Contains(lane) ? [.. Collapsed.Where(x => x != lane)] : [.. Collapsed, lane];
        Notify();
    }

    /// <summary>Collapse all (the lane values) or expand all (empty).</summary>
    public void SetCollapsed(IReadOnlyList<string> lanes) { Collapsed = [.. lanes]; Notify(); }

    public void SetFilter(string filter) { Filter = filter; Notify(); }
}

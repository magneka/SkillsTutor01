using System.Globalization;
using DesignSystem.Components.Board;
using DesignSystem.Stores.Board;

namespace DesignSystem.Tests;

/// <summary>The board rules (lane order, moves, filter, keyboard) and the board store.</summary>
public class BoardTests
{
    private static readonly CultureInfo Nb = CultureInfo.GetCultureInfo("nb-NO"), En = CultureInfo.GetCultureInfo("en-GB");
    private static readonly BoardColumn[] Cols = [new("todo", "To do"), new("doing", "Doing", 1), new("done", "Done")];

    private static BoardCard Card(string id, string status, string? assignee, Priority? p = null) => new(id, status, IssueType.Task) { Assignee = assignee, Priority = p };
    private static List<BoardCard> Cards() => [Card("A", "todo", "Øyvind", Priority.Low), Card("B", "todo", "Anne", Priority.Highest), Card("C", "done", null, Priority.Medium)];
    private static IEnumerable<string> Ids(IEnumerable<BoardCard> c) => c.Select(x => x.Id);

    [Fact]
    public void Orders_lanes_by_culture_with_none_last_and_priorities_highest_to_low()
    {
        Assert.Equal(["Anne", "Øyvind", ""], BoardModel.LanesFor(Cards(), GroupBy.Assignee, Nb));
        var c = Cards().Append(Card("D", "todo", "Zara")).ToList();
        Assert.Equal(["Anne", "Zara", "Øyvind", ""], BoardModel.LanesFor(c, GroupBy.Assignee, Nb)); // Ø after Z in Norwegian
        Assert.Equal(["Anne", "Øyvind", "Zara", ""], BoardModel.LanesFor(c, GroupBy.Assignee, En));
        Assert.Equal(["highest", "medium", "low", ""], BoardModel.LanesFor(c, GroupBy.Priority, Nb));
        Assert.Equal([""], BoardModel.LanesFor(c, GroupBy.None, Nb));
    }

    [Fact]
    public void Moves_a_card_to_another_column_and_lane_before_a_given_card()
    {
        var c = BoardModel.Moved(Cards(), new BoardMove("C", "todo", "Anne", "B"), GroupBy.Assignee);
        Assert.Equal(["A", "C", "B"], Ids(c));
        Assert.Equal(("todo", "Anne"), (c[1].Status, c[1].Assignee));
    }

    [Fact]
    public void Clears_the_grouped_field_in_the_none_lane_and_appends_without_before_id()
    {
        var c = BoardModel.Moved(Cards(), new BoardMove("B", "done", ""), GroupBy.Priority);
        Assert.Equal(["A", "C", "B"], Ids(c));
        Assert.Null(c[2].Priority);
        Assert.Equal(Priority.Highest, Cards()[1].Priority); // a copy: the input is untouched
    }

    private static KeyOutcome? Key(string k, string id, bool grabbed, List<BoardCard> cards) =>
        BoardModel.OnKey(k, cards.Single(c => c.Id == id), grabbed, cards, Cols, GroupBy.Assignee, ["Ada", "Alan"]);

    private static List<BoardCard> KeyCards() => [Card("K-1", "todo", "Ada"), Card("K-2", "doing", "Ada"), Card("K-3", "doing", "Alan")];

    [Fact]
    public void Keyboard_moves_change_column_then_order_then_lane()
    {
        var s = KeyCards();
        Assert.IsType<KeyOutcome.PickUp>(Key(" ", "K-1", false, s));
        var m = Assert.IsType<KeyOutcome.Move>(Key("ArrowRight", "K-1", true, s)).To;
        Assert.Equal(("doing", "Ada", "K-2"), (m.Status, m.Lane, m.BeforeId));
        s = BoardModel.Moved(s, m, GroupBy.Assignee);
        m = Assert.IsType<KeyOutcome.Move>(Key("ArrowDown", "K-1", true, s)).To;
        Assert.Equal("Ada", m.Lane); Assert.Null(m.BeforeId); // first down within the cell (last)
        s = BoardModel.Moved(s, m, GroupBy.Assignee);
        m = Assert.IsType<KeyOutcome.Move>(Key("ArrowDown", "K-1", true, s)).To;
        Assert.Equal(("Alan", "K-3"), (m.Lane, m.BeforeId)); // then to the next lane, first in the cell
        Assert.IsType<KeyOutcome.Cancel>(Key("Escape", "K-1", true, s));
        Assert.IsType<KeyOutcome.Drop>(Key("Tab", "K-1", true, s));
        Assert.Null(Key("ArrowLeft", "K-1", true, KeyCards())); // already in the first column
    }

    [Fact]
    public void Arrows_move_focus_when_not_grabbed()
    {
        var s = KeyCards();
        Assert.Equal(new KeyOutcome.Focus("K-2"), Key("ArrowRight", "K-1", false, s));
        Assert.Equal(new KeyOutcome.Focus("K-3"), Key("ArrowDown", "K-2", false, s)); // down crosses lanes
        Assert.Null(Key("ArrowUp", "K-2", false, s));
        Assert.IsType<KeyOutcome.Open>(Key("Enter", "K-2", false, s));
        Assert.Null(Key("x", "K-2", false, s));
    }

    [Fact]
    public void Filter_searches_key_title_epic_name_assignee_and_labels()
    {
        var c = Card("DS-1", "todo", "Ada") with { Epic = "search", Labels = ["i18n"], Title = "Index" };
        string Name(string e) => e == "search" ? "Søk" : e;
        foreach (var t in new[] { "ds-1", "ada", "søk", "SØK", "i18n", "index", "" }) Assert.True(BoardModel.Matches(c, t, Name), t);
        Assert.False(BoardModel.Matches(c, "grace", Name));
    }

    [Fact]
    public void Tone_and_initials_are_stable()
    {
        Assert.Equal("AL", BoardModel.Initials("Ada Lovelace"));
        Assert.Equal(BoardModel.Tone("Ada Lovelace"), BoardModel.Tone("Ada Lovelace"));
        Assert.Equal(GroupBy.None, BoardModel.ParseGroupBy(""));
        Assert.Equal(GroupBy.Epic, BoardModel.ParseGroupBy("epic"));
    }

    [Fact]
    public void Store_moves_restores_regroups_and_collapses()
    {
        var s = new BoardStore();
        var changes = 0;
        s.Changed += () => changes++;
        var before = s.Cards;
        s.Move(new BoardMove("DS-101", "done"));
        Assert.Equal("done", s.Cards.Single(c => c.Id == "DS-101").Status);
        Assert.Equal("todo", before.Single(c => c.Id == "DS-101").Status); // the old list is untouched
        s.Restore(before);
        Assert.Equal("todo", s.Cards.Single(c => c.Id == "DS-101").Status);
        s.ToggleLane("Ada Lovelace");
        Assert.Equal(["Ada Lovelace"], s.Collapsed);
        s.SetGroupBy(GroupBy.Epic);
        Assert.Equal((GroupBy.Epic, 0), (s.GroupBy, s.Collapsed.Count));
        s.SetFilter("søk");
        s.SetCollapsed(["search"]);
        Assert.Equal(("søk", "search"), (s.Filter, s.Collapsed.Single()));
        Assert.Equal(6, changes);
    }

    [Fact]
    public void Demo_cards_have_unique_ids_and_no_titles()
    {
        Assert.Equal(12, DemoCards.All.Count);
        Assert.All(DemoCards.All, c => Assert.Null(c.Title));
        Assert.Equal(12, DemoCards.All.Select(c => c.Id).Distinct().Count());
    }
}

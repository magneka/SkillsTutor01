using System.Globalization;
using DesignSystem.Components.Board;
using DesignSystem.Stores.Board;

namespace DesignSystem.Tests;

/// <summary>The board model (lane order, moves, filter) and the board state actions (same cases as the SPA templates' store tests).</summary>
public class BoardTests
{
    private static readonly CultureInfo Nb = new("nb-NO"), En = new("en-GB");

    private static List<BoardCard> Cards() =>
    [
        new("A", "todo", "task", "low", "Øyvind"),
        new("B", "todo", "bug", "highest", "Anne"),
        new("C", "done", "story", "medium"),
    ];

    [Fact]
    public void Lanes_follow_the_language_with_none_last_and_priorities_highest_first()
    {
        Assert.Equal(["Anne", "Øyvind", ""], BoardLogic.LanesFor(Cards(), "assignee", Nb));
        Assert.Equal(["highest", "medium", "low"], BoardLogic.LanesFor(Cards(), "priority", Nb));
        Assert.Equal([""], BoardLogic.LanesFor(Cards(), "", Nb));
        // nb/nn put Æ Ø Å after Z, en sorts Å with A
        List<BoardCard> names = [new("1", "todo", "task", Assignee: "Åse"), new("2", "todo", "task", Assignee: "Zara"), new("3", "todo", "task", Assignee: "Arne")];
        Assert.Equal(["Arne", "Zara", "Åse"], BoardLogic.LanesFor(names, "assignee", Nb));
        Assert.Equal(["Arne", "Åse", "Zara"], BoardLogic.LanesFor(names, "assignee", En));
    }

    [Fact]
    public void Moves_a_card_to_another_column_and_lane_before_a_given_card()
    {
        var c = BoardLogic.Move(Cards(), new BoardMove("C", "todo", "Anne", "B"), "assignee");
        Assert.Equal(["A", "C", "B"], c.Select(x => x.Id));
        Assert.Equal(("todo", "Anne"), (c[1].Status, c[1].Assignee));
    }

    [Fact]
    public void Clears_the_grouped_field_in_the_none_lane_and_appends_without_before()
    {
        var c = BoardLogic.Move(Cards(), new BoardMove("B", "done", ""), "priority");
        Assert.Equal(["A", "C", "B"], c.Select(x => x.Id));
        Assert.Null(c[2].Priority);
        // no lane = keep it; no grouping = lanes are ignored
        Assert.Equal("Anne", BoardLogic.Move(Cards(), new BoardMove("B", "done"), "assignee").Single(x => x.Id == "B").Assignee);
        Assert.Equal("Anne", BoardLogic.Move(Cards(), new BoardMove("B", "done", "Øyvind"), "").Single(x => x.Id == "B").Assignee);
        // an unknown priority is not stored
        Assert.Null(BoardLogic.Move(Cards(), new BoardMove("B", "done", "urgent"), "priority").Single(x => x.Id == "B").Priority);
    }

    [Fact]
    public void Filter_matches_id_title_epic_assignee_and_labels()
    {
        var item = new BoardItem(new BoardCard("DS-1", "todo", "task", Assignee: "Ada Lovelace", Epic: "checkout", Labels: ["a11y"]), "Fix the receipt", "Kasse");
        Assert.All(new[] { "", "ds-1", "RECEIPT", "kasse", "lovelace", "A11Y" }, f => Assert.True(BoardLogic.Matches(item, f, Nb)));
        Assert.False(BoardLogic.Matches(item, "checkoutx", Nb));
    }

    [Fact]
    public void Tones_and_initials_match_the_spa_templates()
    {
        Assert.Equal("AL", BoardLogic.Initials("Ada Lovelace"));
        Assert.Equal("MH", BoardLogic.Initials("Margaret  Hamilton"));
        Assert.Equal("primary", BoardLogic.Tone("Ada Lovelace")); // char codes sum to 1105, 1105 % 5 = 0
        Assert.Equal("accent", BoardLogic.Tone("Grace Hopper"));
        Assert.Equal("", BoardLogic.NormalizeGroupBy("nope"));
        Assert.Equal("epic", BoardLogic.NormalizeGroupBy("epic"));
    }

    [Fact]
    public void State_moves_cancels_regroups_and_collapses()
    {
        var s = BoardState.Initial;
        s = s.Move(new BoardMove("DS-101", "done"), snapshot: true).Move(new BoardMove("DS-101", "review"));
        Assert.Equal("review", s.Cards.Single(c => c.Id == "DS-101").Status);
        s = s.Cancel();
        Assert.Equal("todo", s.Cards.Single(c => c.Id == "DS-101").Status);
        Assert.Equal(BoardState.Initial.Cards, s.Cards);
        Assert.Same(s, s.Move(new BoardMove("DS-999", "done")));
        Assert.Same(s, s.Move(new BoardMove("DS-101", "nowhere")));
        s = s.ToggleLane("Ada Lovelace");
        Assert.Equal(["Ada Lovelace"], s.CollapsedLanes);
        Assert.Empty(s.ToggleLane("Ada Lovelace").CollapsedLanes);
        Assert.Equal(["Ada Lovelace", "Alan Turing", "Grace Hopper", "Margaret Hamilton", ""], s.Lanes(Nb));
        s = s.WithGroupBy("epic");
        Assert.Equal(("epic", 0), (s.GroupBy, s.CollapsedLanes.Count));
        Assert.Equal(["checkout", "onboarding", "search", ""], s.Lanes(Nb));
        Assert.Equal(["highest", "high", "medium", "low"], s.WithGroupBy("priority").Lanes(Nb));
    }

    [Fact]
    public void State_round_trips_through_json_for_the_session()
    {
        var s = BoardState.Initial.Move(new BoardMove("DS-110", "done", "Grace Hopper"), true).ToggleLane("") with { Filter = "x" };
        var back = System.Text.Json.JsonSerializer.Deserialize<BoardState>(System.Text.Json.JsonSerializer.Serialize(s))!;
        Assert.Equal(s.Cards.Select(c => (c.Id, c.Status, c.Assignee, c.Labels?.Count)), back.Cards.Select(c => (c.Id, c.Status, c.Assignee, c.Labels?.Count)));
        Assert.Equal(s.CollapsedLanes, back.CollapsedLanes);
        Assert.Equal("x", back.Filter);
        Assert.Equal(12, back.Snapshot!.Count);
    }
}

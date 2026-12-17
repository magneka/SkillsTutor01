using DesignSystem.Components.Board;
using Microsoft.AspNetCore.Components.Web;

namespace DesignSystem.Tests.Components;

public class BoardComponentTests : DsTest
{
    private static readonly BoardColumn[] Cols = [new("todo", "To do"), new("doing", "Doing", 1), new("done", "Done")];

    private static List<BoardCard> Cards() =>
    [
        new("K-1", "todo", IssueType.Story) { Title = "First", Assignee = "Ada", Priority = Priority.High },
        new("K-2", "doing", IssueType.Bug) { Title = "Second", Assignee = "Ada" },
        new("K-3", "doing", IssueType.Task) { Title = "Third", Assignee = "Alan", Epic = "search" },
    ];

    private IRenderedComponent<BoardHost> Make(GroupBy g = GroupBy.Assignee) =>
        RenderIn<BoardHost>("en", p => p.Add(x => x.Columns, Cols).Add(x => x.Cards, Cards()).Add(x => x.GroupBy, g));

    private static string CellOf(IRenderedComponent<BoardHost> cut, string id) => cut.Find($".board-card[data-id='{id}']").ParentElement!.GetAttribute("aria-label")!;

    [Fact]
    public void Renders_a_lane_per_assignee_and_flags_a_column_over_its_limit()
    {
        var cut = Make();
        Assert.Equal(["Ada", "Alan"], cut.FindAll(".board-lane").Select(l => l.GetAttribute("aria-label")));
        var heads = cut.FindAll(".board-col-head");
        Assert.Equal("board-col-head is-over-limit", heads[1].ClassName);
        Assert.Equal("Doing", heads[1].QuerySelector("span")!.TextContent);
        Assert.Equal(" / max 1", heads[1].QuerySelector("small")!.TextContent); // the leading space survives
        Assert.Equal("Ada, To do", CellOf(cut, "K-1"));
        Assert.Contains("--cols:3", cut.Find(".board-inner").GetAttribute("style"));
        Assert.All(cut.FindAll(".board-lane-head button"), b => Assert.Equal("true", b.GetAttribute("aria-expanded")));
        Assert.NotNull(cut.Find(".board-card[data-id='K-1'] .priority.priority-high"));
        Assert.NotNull(cut.Find(".board-card[data-id='K-2'] .issue-type.type-bug"));
        Assert.Equal("A", cut.Find(".board-lane[aria-label='Alan'] .board-lane-head .avatar span").TextContent);
    }

    [Fact]
    public void Lanes_collapse_and_regrouping_by_epic_puts_no_epic_last()
    {
        var cut = Make();
        var s = cut.Instance;
        cut.Find(".board-lane-head button").Click();
        Assert.Equal(["Ada"], s.Collapsed);
        Assert.Equal("false", cut.Find(".board-lane-head button").GetAttribute("aria-expanded"));
        Assert.True(cut.Find(".board-lane .board-row").HasAttribute("hidden"));
        cut.Find(".board-toolbar button").Click(); // collapse all
        Assert.Equal(["Ada", "Alan"], s.Collapsed);
        Assert.Equal("Expand all", cut.Find(".board-toolbar button").TextContent);
        cut.Find(".board-toolbar select").Change("epic");
        Assert.Equal(["search", "No epic"], cut.FindAll(".board-lane").Select(l => l.GetAttribute("aria-label")));
        Assert.NotNull(cut.Find(".epic-dot"));
        Assert.NotNull(cut.Find(".epic-tag"));
    }

    [Fact]
    public void Filters_cards_and_counts_them()
    {
        var cut = Make();
        var s = cut.Instance;
        Assert.Equal("3 issues", cut.Find(".board-toolbar .badge").TextContent);
        cut.Find(".board-toolbar input").Input("third");
        Assert.Single(cut.FindAll(".board-card"));
        Assert.Equal("1 issue", cut.Find(".board-toolbar .badge").TextContent);
        Assert.Equal(["Alan"], cut.FindAll(".board-lane").Select(l => l.GetAttribute("aria-label")));
        cut.Find(".board-toolbar input").Input("nothing");
        Assert.Equal("No cards match the filter.", cut.Find(".board-empty").TextContent);
    }

    [Fact]
    public void Without_grouping_there_is_one_lane_without_a_head()
    {
        var cut = Make(GroupBy.None);
        Assert.Empty(cut.FindAll(".board-lane-head"));
        Assert.Equal("All issues, Done", cut.FindAll(".board-cell")[2].GetAttribute("aria-label"));
        Assert.True(cut.Find(".board-toolbar button").HasAttribute("disabled"));
    }

    [Fact]
    public void Space_picks_up_arrows_move_space_drops_and_moves_are_announced()
    {
        var cut = Make();
        var s = cut.Instance;
        Assert.Contains(JSInterop.Invocations, i => i.Identifier == "ds.preventKeys" && (string?)i.Arguments[2] == ".board-card");
        cut.Find(".board-card[data-id='K-1']").KeyDown(new KeyboardEventArgs { Key = " " });
        Assert.Contains("is-grabbed", cut.Find(".board-card[data-id='K-1']").ClassName);
        Assert.Equal("K-1 picked up. To do, Ada, position 1 of 1. Use the arrow keys to move it, Space to drop it, Escape to cancel.", cut.Find("[aria-live]").TextContent);
        cut.Find(".board-card[data-id='K-1']").KeyDown(new KeyboardEventArgs { Key = "ArrowRight" });
        Assert.Equal("Ada, Doing", CellOf(cut, "K-1"));
        Assert.Equal(["K-1", "K-2"], cut.FindAll(".board-cell[aria-label='Ada, Doing'] .board-card").Select(c => c.GetAttribute("data-id")));
        Assert.Equal("Doing, Ada, position 1 of 2", cut.Find("[aria-live]").TextContent);
        Assert.Contains(JSInterop.Invocations, i => i.Identifier == "ds.focusSoon" && (string?)i.Arguments[1] == ".board-card[data-id=\"K-1\"]");
        cut.Find(".board-card[data-id='K-1']").KeyDown(new KeyboardEventArgs { Key = "ArrowDown" }); // within the cell first
        cut.Find(".board-card[data-id='K-1']").KeyDown(new KeyboardEventArgs { Key = "ArrowDown" }); // then the next lane
        Assert.Equal("Alan, Doing", CellOf(cut, "K-1"));
        Assert.Equal("Alan", s.Cards.Single(c => c.Id == "K-1").Assignee);
        cut.Find(".board-card[data-id='K-1']").KeyDown(new KeyboardEventArgs { Key = " " });
        Assert.DoesNotContain("is-grabbed", cut.Find(".board-card[data-id='K-1']").ClassName);
        Assert.StartsWith("K-1 dropped. Doing, Alan", cut.Find("[aria-live]").TextContent);
    }

    [Fact]
    public void Escape_puts_the_cards_back()
    {
        var cut = Make();
        var s = cut.Instance;
        cut.Find(".board-card[data-id='K-1']").KeyDown(new KeyboardEventArgs { Key = " " });
        cut.Find(".board-card[data-id='K-1']").KeyDown(new KeyboardEventArgs { Key = "ArrowRight" });
        cut.Find(".board-card[data-id='K-1']").KeyDown(new KeyboardEventArgs { Key = "Escape" });
        Assert.Equal("Ada, To do", CellOf(cut, "K-1"));
        Assert.Equal("Move cancelled. To do, Ada, position 1 of 1", cut.Find("[aria-live]").TextContent);
    }

    [Fact]
    public void Enter_opens_the_details_and_move_to_moves_the_card()
    {
        var cut = Make();
        var s = cut.Instance;
        cut.Find(".board-card[data-id='K-3']").KeyDown(new KeyboardEventArgs { Key = "Enter" });
        Assert.Equal("K-3: Third", cut.Find("dialog h2").TextContent);
        Assert.Contains(JSInterop.Invocations, i => i.Identifier == "ds.dialog" && i.Arguments[1] is true);
        Assert.Equal("Doing", cut.Find(".board-details dd").TextContent);
        Assert.Equal(["To do", "Done"], cut.FindAll(".modal-footer button").Select(b => b.TextContent));
        cut.FindAll(".modal-footer button")[1].Click();
        Assert.Equal("Alan, Done", CellOf(cut, "K-3"));
        Assert.Contains("is-done", cut.Find(".board-card[data-id='K-3']").ClassName); // the last column
        Assert.Empty(cut.FindAll(".board-details"));
        Assert.Equal("K-3 moved. Done, Alan, position 1 of 1", cut.Find("[aria-live]").TextContent);
    }

    [Fact]
    public void Drag_and_drop_into_another_lane_changes_the_grouped_field()
    {
        var cut = Make();
        var s = cut.Instance;
        cut.Find(".board-card[data-id='K-1']").DragStart();
        Assert.Contains("is-dragging", cut.Find(".board-card[data-id='K-1']").ClassName);
        var target = cut.Find(".board-cell[aria-label='Alan, Done']");
        target.DragOver();
        Assert.Contains("drop-target", cut.Find(".board-cell[aria-label='Alan, Done']").ClassName);
        cut.Find(".board-cell[aria-label='Alan, Done']").Drop();
        Assert.Equal("Alan, Done", CellOf(cut, "K-1"));
        Assert.Equal(new BoardMove("K-1", "done", "Alan", null), s.Moves.Single());
        Assert.Empty(cut.FindAll(".drop-target, .is-dragging"));
    }
}

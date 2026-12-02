using DesignSystem.Components.Forms;
using Microsoft.AspNetCore.Components.Web;

namespace DesignSystem.Tests.Components;

public class DualListTests : DsTest
{
    private static readonly DualListOption[] People = [new("ada", "Ada"), new("alan", "Alan"), new("grace", "Grace"), new("linus", "Linus", Disabled: true)];

    private IRenderedComponent<DualList> Make(string[] value, Action<string[]> changed, bool ordered = false, DualListOption[]? options = null, bool disabled = false) =>
        RenderIn<DualList>("en", p => p.Add(x => x.Label, "Team").Add(x => x.Options, options ?? People).Add(x => x.Value, value).Add(x => x.Ordered, ordered)
            .Add(x => x.Disabled, disabled).Add(x => x.ValueChanged, v => changed(v)));

    [Fact]
    public void Moves_highlighted_items_and_announces_it()
    {
        string[] value = [];
        var cut = Make(value, v => value = v);
        Assert.Equal(4, cut.FindAll(".dl-a [role=option]").Count);
        Assert.True(cut.Find("[data-dl=add]").HasAttribute("disabled"));
        cut.FindAll(".dl-a [role=option]")[1].Click();
        Assert.Equal("true", cut.FindAll(".dl-a [role=option]")[1].GetAttribute("aria-selected"));
        cut.Find("[data-dl=add]").Click();
        Assert.Equal(["alan"], value);
        Assert.Contains("1 item moved to Selected", cut.Find("[aria-live]").TextContent);
    }

    [Fact]
    public void Add_all_skips_disabled_items_and_remove_all_keeps_locked_ones()
    {
        string[] value = [];
        var cut = Make(value, v => value = v);
        cut.Find("[data-dl=addAll]").Click();
        Assert.Equal(["ada", "alan", "grace"], value);
        DualListOption[] locked = [new("id", "ID", Locked: true), new("name", "Name")];
        string[] cols = ["id", "name"];
        var c2 = Make(cols, v => cols = v, options: locked);
        c2.Find("[data-dl=removeAll]").Click();
        Assert.Equal(["id"], cols);
    }

    [Fact]
    public void Shift_click_selects_a_range_and_enter_moves_it()
    {
        string[] value = [];
        var cut = Make(value, v => value = v);
        var list = cut.Find(".dl-a [role=listbox]");
        cut.FindAll(".dl-a [role=option]")[0].Click();
        cut.FindAll(".dl-a [role=option]")[2].Click(new MouseEventArgs { ShiftKey = true });
        cut.Find(".dl-a [role=listbox]").KeyDown(new KeyboardEventArgs { Key = "Enter" });
        Assert.Equal(["ada", "alan", "grace"], value);
        Assert.NotNull(list);
    }

    [Fact]
    public void Filter_narrows_a_list_and_shows_counts()
    {
        var cut = Make([], _ => { });
        cut.Find(".dl-a .dl-filter").Input("al");
        Assert.Single(cut.FindAll(".dl-a [role=option]"));
        Assert.Equal("1 / 4", cut.Find(".dl-a .dl-count").TextContent);
        cut.Find(".dl-a .dl-filter").Input("zzz");
        Assert.Equal("No matches", cut.Find(".dl-a .dl-empty").TextContent);
    }

    [Fact]
    public void Ordered_list_moves_items_up_and_down()
    {
        string[] value = ["ada", "alan", "grace"];
        var cut = Make(value, v => value = v, ordered: true);
        cut.FindAll(".dl-b [role=option]")[2].Click();
        cut.Find("[data-dl=up]").Click();
        Assert.Equal(["ada", "grace", "alan"], value);
    }

    [Fact]
    public void Drag_and_drop_between_the_lists()
    {
        string[] value = [];
        var cut = Make(value, v => value = v);
        cut.FindAll(".dl-a [role=option]")[2].DragStart();
        cut.Find(".dl-b [role=listbox]").Drop();
        Assert.Equal(["grace"], value);
    }

    [Fact]
    public void Disabled_list_does_nothing()
    {
        string[] value = ["ada"];
        var cut = Make(value, v => value = v, disabled: true);
        Assert.Equal("dual-list is-disabled", cut.Find(".dual-list").ClassName);
        cut.FindAll(".dl-a [role=option]")[0].Click();
        Assert.All(cut.FindAll("[data-dl]"), b => Assert.True(b.HasAttribute("disabled")));
    }
}

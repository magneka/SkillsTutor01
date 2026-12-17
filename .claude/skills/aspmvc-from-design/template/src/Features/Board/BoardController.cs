using DesignSystem.Components.Board;
using DesignSystem.I18n;
using DesignSystem.Stores.Board;
using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Board;

/// <summary>
/// Board with swimlanes. The board lives in the session (<see cref="BoardStore"/>), so moves survive leaving the page.
/// Without JavaScript: the toolbar is a GET form (?q=&amp;group=), lane and collapse-all buttons post and redirect back.
/// board.js sends the same requests with <c>X-Requested-With: fetch</c> and gets the re-rendered board (_Board) back to swap in.
/// </summary>
[Route("/board")]
public sealed class BoardController(BoardStore store, Texts text) : Controller
{
    private bool IsFetch => Request.Headers.XRequestedWith == "fetch";

    [HttpGet("")]
    public IActionResult Index()
    {
        // read the query directly: model binding turns an empty ?q= (a cleared filter) into null
        string? Opt(string k) => Request.Query.TryGetValue(k, out var v) ? v.ToString() : null;
        var (q, group) = (Opt("q"), Opt("group"));
        if (q is not null || group is not null) store.Update(s => (group is null ? s : s.WithGroupBy(group)).WithFilter(q ?? s.Filter));
        var m = Build(store.State);
        return IsFetch ? PartialView("_Board", m) : View(m);
    }

    /// <summary>Moves a card (drag and drop, keyboard, the dialog's "move to" buttons). A missing <c>lane</c> keeps the lane;
    /// "" is the "none" lane. <c>snapshot=true</c> on the first keyboard move remembers the cards for Esc.</summary>
    [HttpPost("move")]
    public IActionResult Move([FromForm] bool snapshot)
    {
        var f = Request.Form;
        string? Opt(string k) => f.TryGetValue(k, out var v) ? v.ToString() : null;
        var id = Opt("id") ?? "";
        var status = Opt("status") ?? "";
        var before = Opt("before") is { Length: > 0 } b ? b : null;
        store.Update(s => s.Move(new BoardMove(id, status, Opt("lane"), before), snapshot));
        return Board();
    }

    /// <summary>Esc during a keyboard move: put the cards back as they were before it.</summary>
    [HttpPost("cancel")]
    public IActionResult Cancel()
    {
        store.Update(s => s.Cancel());
        return Board();
    }

    /// <summary>Collapses or expands one lane. board.js toggles it at once and only needs the 204.</summary>
    [HttpPost("lane")]
    public IActionResult Lane()
    {
        var lane = Request.Form["lane"].ToString();
        store.Update(s => s.ToggleLane(lane));
        return IsFetch ? NoContent() : Redirect($"{Request.PathBase}/board");
    }

    /// <summary>all=true collapses every lane of the current grouping, all=false expands them.</summary>
    [HttpPost("collapse")]
    public IActionResult Collapse([FromForm] bool all)
    {
        store.Update(s => s.WithCollapsed(all ? s.Lanes(text.Culture) : []));
        return IsFetch ? NoContent() : Redirect($"{Request.PathBase}/board");
    }

    private IActionResult Board() => IsFetch ? PartialView("_Board", Build(store.State)) : Redirect($"{Request.PathBase}/board");

    /// <summary>The view model in the current language: column labels, card titles and epic names come from the page texts.</summary>
    private BoardViewModel Build(BoardState s)
    {
        var t = text.Page("board");
        string Or(string key, string fallback) => t[key] is var v && v != key ? v : fallback;
        var columns = DemoCards.Columns.Select(c => new BoardColumn(c.Key, t[$"col.{c.Key}"], c.Limit)).ToList();
        var items = s.Cards.Select(c => new BoardItem(c, Or($"cards.{c.Id}", c.Id), c.Epic is null ? null : Or($"epics.{c.Epic}", c.Epic))).ToList();
        return new BoardViewModel(columns, items, s.GroupBy, s.CollapsedLanes, s.Filter, text.Culture, $"{Request.PathBase}/board");
    }
}

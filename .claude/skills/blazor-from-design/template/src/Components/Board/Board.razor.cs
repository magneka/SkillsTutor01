using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;

namespace DesignSystem.Components.Board;

/// <summary>
/// Task board with swimlanes: status columns with WIP limits, lanes grouped by assignee, epic or priority (collapsible), filter.
/// Drag and drop between columns and lanes; keyboard: arrows move focus, Space picks up / drops, arrows move, Escape cancels,
/// Enter or a click opens the card (with move buttons for touch). Moves are announced in an aria-live region and focus follows the card.
/// Controlled: the state lives in the caller (the board store). The rules are pure and tested in <see cref="BoardModel"/>.
/// </summary>
public partial class Board
{
    [Inject] private IJSRuntime JS { get; set; } = default!;

    [Parameter, EditorRequired] public IReadOnlyList<BoardColumn> Columns { get; set; } = [];
    /// <summary>Cards in display order. <c>Title</c> is shown as is.</summary>
    [Parameter, EditorRequired] public IReadOnlyList<BoardCard> Cards { get; set; } = [];
    [Parameter] public GroupBy GroupBy { get; set; } = GroupBy.Assignee;
    /// <summary>Lane values that are collapsed.</summary>
    [Parameter] public IReadOnlyList<string> Collapsed { get; set; } = [];
    [Parameter] public string Filter { get; set; } = "";
    /// <summary>Display name for an epic value (epics can be keys). Defaults to the value.</summary>
    [Parameter] public Func<string, string>? EpicName { get; set; }
    [Parameter] public EventCallback<BoardMove> OnMove { get; set; }
    /// <summary>Put back the cards as they were before a keyboard move (Escape).</summary>
    [Parameter] public EventCallback<IReadOnlyList<BoardCard>> OnRestore { get; set; }
    [Parameter] public EventCallback<GroupBy> OnGroupBy { get; set; }
    [Parameter] public EventCallback<string> OnToggleLane { get; set; }
    /// <summary>Collapse all (the lane values) or expand all (empty).</summary>
    [Parameter] public EventCallback<IReadOnlyList<string>> OnCollapse { get; set; }
    [Parameter] public EventCallback<string> OnFilter { get; set; }

    private static readonly string[] HandledKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Enter", "Escape"];

    private readonly string _uid = Ids.Next("bd");
    private ElementReference _root;
    private string? _grabbed, _open, _drag, _over, _focus;
    private IReadOnlyList<BoardCard>? _snapshot;
    private string _announce = "";
    private bool _skipRender;

    // derived per render (OnParametersSet / after local state changes, see Derive)
    private string _term = "";
    private List<string> _allLanes = [], _lanes = [], _openLanes = [];
    private List<BoardCard> _shown = [];

    private string Epic(string e) => EpicName?.Invoke(e) ?? e;
    private bool Match(BoardCard c) => BoardModel.Matches(c, _term, Epic);

    private void Derive()
    {
        _term = Filter.Trim();
        _allLanes = BoardModel.LanesFor(Cards, GroupBy, T.Culture);
        _shown = [.. Cards.Where(Match)];
        _lanes = [.. _allLanes.Where(v => _term.Length == 0 || _shown.Any(c => BoardModel.LaneOf(c, GroupBy) == v))];
        _openLanes = [.. _lanes.Where(v => !Collapsed.Contains(v))];
    }

    protected override void OnParametersSet() => Derive();

    private bool AllCollapsed => GroupBy != GroupBy.None && _allLanes.All(Collapsed.Contains);
    private BoardCard? OpenCard => _open is null ? null : Cards.FirstOrDefault(c => c.Id == _open);
    private int Count(BoardColumn col) => Cards.Count(c => c.Status == col.Key);
    private IEnumerable<BoardCard> InCell(string lane, string col) => _shown.Where(c => BoardModel.LaneOf(c, GroupBy) == lane && c.Status == col);
    private static string CellKey(string lane, string col) => $"{lane}\0{col}";

    private string LaneLabel(string v) => (GroupBy, v.Length == 0) switch
    {
        (GroupBy.None, _) => T["board.allIssues"],
        (GroupBy.Priority, false) => T[$"board.priority.{v}"],
        (GroupBy.Epic, false) => Epic(v),
        (GroupBy.Assignee, false) => v,
        (GroupBy.Assignee, true) => T["board.unassigned"],
        (GroupBy.Epic, true) => T["board.noEpic"],
        _ => T["board.noPriority"],
    };

    private string ColLabel(string key) => Columns.FirstOrDefault(c => c.Key == key)?.Label ?? key;
    private string PriorityOf(string p) => T.T("board.priorityOf", ("p", T[$"board.priority.{p}"]));

    /// <summary>"In progress, Ada Lovelace, position 1 of 2" for a card in <paramref name="list"/>.</summary>
    private string Where(IReadOnlyList<BoardCard> list, string id)
    {
        if (list.FirstOrDefault(x => x.Id == id) is not { } c) return "";
        var lane = BoardModel.LaneOf(c, GroupBy);
        var inCell = list.Where(x => BoardModel.LaneOf(x, GroupBy) == lane && x.Status == c.Status && Match(x)).Select(x => x.Id).ToList();
        return T.T("board.position", ("col", ColLabel(c.Status)), ("lane", GroupBy == GroupBy.None ? "" : $", {LaneLabel(lane)}"),
            ("n", inCell.IndexOf(id) + 1), ("total", inCell.Count));
    }

    /// <summary><c>board.&lt;msg&gt;</c> with the card id and where it is in <paramref name="list"/>.</summary>
    private string Says(string msg, IReadOnlyList<BoardCard> list, string id) => T.T($"board.{msg}", ("id", id), ("where", Where(list, id)));

    /// <summary>Moves a card, focuses it after the re-render and announces where it is (<paramref name="msg"/>: "moved", or null for the position only).</summary>
    private async Task DoMove(BoardMove m, string? msg)
    {
        var next = BoardModel.Moved(Cards, m, GroupBy);
        _announce = msg is null ? Where(next, m.Id) : Says(msg, next, m.Id);
        _focus = m.Id;
        await OnMove.InvokeAsync(m);
    }

    private async Task OnKey(BoardCard c, KeyboardEventArgs e)
    {
        switch (BoardModel.OnKey(e.Key, c, _grabbed is not null, _shown, Columns, GroupBy, _openLanes))
        {
            case KeyOutcome.PickUp:
                _grabbed = c.Id;
                _snapshot = [.. Cards];
                _announce = Says("pickedUp", Cards, c.Id);
                break;
            case KeyOutcome.Drop:
                _grabbed = null;
                _snapshot = null;
                _announce = Says("dropped", Cards, c.Id);
                break;
            case KeyOutcome.Cancel:
                _grabbed = null;
                if (_snapshot is { } s)
                {
                    _snapshot = null;
                    _announce = T.T("board.cancelled", ("where", Where(s, c.Id)));
                    _focus = c.Id;
                    await OnRestore.InvokeAsync(s);
                }
                break;
            case KeyOutcome.Open: _open = c.Id; break;
            case KeyOutcome.Focus f: _focus = f.Id; break;
            case KeyOutcome.Move mv: await DoMove(mv.To, null); break;
        }
    }

    private void OnCardClick(BoardCard c)
    {
        if (_grabbed is null) _open = c.Id;
    }

    private void DragStart(BoardCard c) => _drag = c.Id;
    private void DragEnd() { _drag = null; _over = null; }

    private void DragOver(string key)
    {
        // dragover fires continuously: re-render only when the target cell changes
        if (_drag is null || _over == key) { _skipRender = true; return; }
        _over = key;
    }

    /// <summary>Drops before the first card in the cell whose middle is below the pointer (measured in JS: <c>ds.cardBefore</c>), or last.</summary>
    private async Task Drop(string lane, string col, DragEventArgs e)
    {
        if (_drag is not { } id) return;
        _drag = null;
        _over = null;
        var before = await JS.InvokeAsync<string?>("ds.cardBefore", e.ClientX, e.ClientY, id);
        await DoMove(new BoardMove(id, col, lane, before), "moved");
    }

    private void CloseCard()
    {
        _focus = _open;
        _open = null;
    }

    /// <summary>"Move to" in the details dialog: read the open card before closing it, then move it.</summary>
    private async Task MoveOpenCard(BoardCard c, string status)
    {
        _open = null;
        await DoMove(new BoardMove(c.Id, status, BoardModel.LaneOf(c, GroupBy)), "moved");
    }

    private Task Toggle(string lane) => OnToggleLane.InvokeAsync(lane);
    private Task ToggleAll() => OnCollapse.InvokeAsync(AllCollapsed ? [] : [.. _allLanes]);

    protected override bool ShouldRender()
    {
        if (!_skipRender) return true;
        _skipRender = false;
        return false;
    }

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (firstRender) await JS.InvokeVoidAsync("ds.preventKeys", _root, HandledKeys, ".board-card");
        if (_focus is { } id)
        {
            _focus = null;
            // after the dialog (if any) has closed: a moved card is a new element in another cell
            await JS.InvokeVoidAsync("ds.focusSoon", _root, $".board-card[data-id=\"{id}\"]");
        }
    }
}

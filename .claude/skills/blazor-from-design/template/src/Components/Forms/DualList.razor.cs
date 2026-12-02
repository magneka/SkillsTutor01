using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.JSInterop;

namespace DesignSystem.Components.Forms;

/// <summary>
/// Dual list selector (accumulator): pick items from an "available" list into a "chosen" list.
/// Click toggles, Shift+click selects a range, double-click or Enter moves, Space toggles, Shift+arrows extend,
/// Ctrl/Cmd+A selects all, Delete removes, and items can be dragged between the lists.
/// Controlled: <see cref="Value"/> = the chosen values, in order.
/// </summary>
public partial class DualList : IAsyncDisposable
{
    private const int A = 0, B = 1;
    private static string Side(int k) => k == A ? "a" : "b";

    [Inject] private IJSRuntime JS { get; set; } = default!;

    [Parameter, EditorRequired] public string Label { get; set; } = "";
    [Parameter, EditorRequired] public IReadOnlyList<DualListOption> Options { get; set; } = [];
    /// <summary>The chosen values, in order.</summary>
    [Parameter] public string[] Value { get; set; } = [];
    [Parameter] public EventCallback<string[]> ValueChanged { get; set; }
    /// <summary>Headings of the two lists. Defaults to the translated "Available" / "Selected".</summary>
    [Parameter] public (string Available, string Selected)? Labels { get; set; }
    /// <summary>Adds up/down buttons: the order of <see cref="Value"/> is the user's order.</summary>
    [Parameter] public bool Ordered { get; set; }
    [Parameter] public string? Help { get; set; }
    [Parameter] public string? Error { get; set; }
    [Parameter] public bool Required { get; set; }
    [Parameter] public bool Disabled { get; set; }
    [Parameter] public string? Class { get; set; }
    [Parameter] public string? Id { get; set; }
    /// <summary>Called when focus leaves the control (marks the field as touched).</summary>
    [Parameter] public EventCallback OnBlur { get; set; }

    private readonly string _auto = Ids.Next("dl");
    private string _uid => Id ?? _auto;
    private string LabelId => $"{_uid}-l";
    private string? DescribedBy => string.Join(' ', new[] { !string.IsNullOrEmpty(Help) && Error is null ? $"{_uid}-h" : null, Error is not null ? $"{_uid}-e" : null }.Where(x => x is not null)) is { Length: > 0 } s ? s : null;

    private readonly string[] _filter = ["", ""];
    private readonly List<string>[] _hl = [[], []];
    private readonly string?[] _active = [null, null];
    private readonly ElementReference[] _lists = new ElementReference[2];
    private ElementReference _root;
    private string _announce = "";
    private int? _over;
    private (int Side, string[] Values)? _drag;
    private string? _scrollTo;
    private DotNetObjectReference<DualList>? _ref;

    private string Names(int k) => k == A ? Labels?.Available ?? T["dualList.available"] : Labels?.Selected ?? T["dualList.selected"];

    private DualListOption? ByValue(string v) => Options.FirstOrDefault(o => o.Value == v);
    private bool Fixed(string v) => ByValue(v) is { } o && (o.Disabled || o.Locked);

    private List<DualListOption> Items(int k) => k == A
        ? Options.Where(o => !Value.Contains(o.Value)).ToList()
        : Value.Select(ByValue).OfType<DualListOption>().ToList();

    private List<DualListOption> Visible(int k)
    {
        var f = _filter[k].Trim();
        return Items(k).Where(o => o.Label.Contains(f, StringComparison.CurrentCultureIgnoreCase)).ToList();
    }

    private List<string> VisibleHighlighted(int k) { var vis = Visible(k); return _hl[k].Where(v => vis.Any(o => o.Value == v)).ToList(); }
    private bool Movable(int k) => Visible(k).Any(o => !Fixed(o.Value));
    private string OptionId(string v) => $"{_uid}-o{Options.ToList().FindIndex(o => o.Value == v)}";

    private void SetFilter(int k, string? f) => _filter[k] = f ?? "";

    private void Move(int k, bool all = false, IReadOnlyCollection<string>? only = null)
    {
        var chosen = only ?? VisibleHighlighted(k);
        var pick = Visible(k).Where(o => !Fixed(o.Value) && (all || chosen.Contains(o.Value))).Select(o => o.Value).ToList();
        if (pick.Count == 0) return;
        var to = 1 - k;
        ValueChanged.InvokeAsync(k == A ? [.. Value, .. pick] : Value.Where(v => !pick.Contains(v)).ToArray());
        _hl[k] = []; _hl[to] = pick;
        _active[k] = null; _active[to] = pick[0];
        _filter[to] = "";
        _announce = T.T("dualList.moved", ("count", pick.Count), ("list", Names(to)));
    }

    private void Reorder(int d)
    {
        var arr = Value.ToArray();
        var sel = _hl[B].Where(Value.Contains).ToList();
        var idx = arr.Select((v, i) => sel.Contains(v) ? i : -1).Where(i => i >= 0).ToList();
        if (idx.Count == 0) return;
        if (d > 0) idx.Reverse();
        foreach (var i in idx)
        {
            var j = i + d;
            if (j >= 0 && j < arr.Length && !sel.Contains(arr[j])) (arr[i], arr[j]) = (arr[j], arr[i]);
        }
        ValueChanged.InvokeAsync(arr);
        _announce = T[d < 0 ? "dualList.movedUp" : "dualList.movedDown"];
    }

    private void Toggle(int k, string v) { if (!_hl[k].Remove(v)) _hl[k].Add(v); }

    private void OnItemClick(int k, string v, MouseEventArgs e)
    {
        if (Disabled) return;
        if (e.ShiftKey && _active[k] is { } a)
        {
            var list = Visible(k).Select(o => o.Value).ToList();
            int x = list.IndexOf(a), y = list.IndexOf(v);
            if (x >= 0 && y >= 0) foreach (var r in list.GetRange(Math.Min(x, y), Math.Abs(x - y) + 1)) if (!_hl[k].Contains(r)) _hl[k].Add(r);
        }
        else Toggle(k, v);
        _active[k] = v;
    }

    private void OnFocus(int k)
    {
        if (_active[k] is null && Visible(k) is { Count: > 0 } vis) _active[k] = vis[0].Value;
    }

    private void OnKey(int k, KeyboardEventArgs e)
    {
        var list = Visible(k).Select(o => o.Value).ToList();
        if (list.Count == 0 || Disabled) return;
        var i = _active[k] is { } a ? list.IndexOf(a) : -1;
        void Go(int n)
        {
            var v = list[Math.Clamp(n, 0, list.Count - 1)];
            _active[k] = v;
            if (e.ShiftKey && !_hl[k].Contains(v)) _hl[k].Add(v);
            _scrollTo = OptionId(v);
        }
        switch (e.Key)
        {
            case "ArrowDown": Go(i + 1); break;
            case "ArrowUp": Go(i - 1); break;
            case "Home": Go(0); break;
            case "End": Go(list.Count - 1); break;
            case " " when _active[k] is not null: Toggle(k, _active[k]!); break;
            case "a" or "A" when e.CtrlKey || e.MetaKey: _hl[k] = [.. list]; break;
            case "Enter":
            case "Delete" or "Backspace" when k == B:
                var sel = VisibleHighlighted(k);
                Move(k, only: sel.Count > 0 ? sel : _active[k] is { } act ? [act] : []);
                break;
        }
    }

    private void DragStart(int k, string v) => _drag = (k, _hl[k].Contains(v) ? [.. VisibleHighlighted(k)] : [v]);
    private void DragOver(int k) { if (!Disabled) _over = k; }

    private void Drop(int k)
    {
        _over = null;
        if (_drag is { } d && d.Side != k) Move(d.Side, only: d.Values);
        _drag = null;
    }

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (firstRender)
        {
            _ref = DotNetObjectReference.Create(this);
            string[] keys = ["ArrowDown", "ArrowUp", "Home", "End", " ", "Enter", "Delete", "Backspace", "Ctrl+A"];
            foreach (var l in _lists) await JS.InvokeVoidAsync("ds.preventKeys", l, keys);
            await JS.InvokeVoidAsync("ds.onFocusLeave", _root, _ref, nameof(FocusLeft));
        }
        if (_scrollTo is { } id) { _scrollTo = null; await JS.InvokeVoidAsync("ds.scrollIntoView", id); }
    }

    /// <summary>Called from JS when focus leaves the whole control.</summary>
    [JSInvokable] public Task FocusLeft() => OnBlur.InvokeAsync();

    public ValueTask DisposeAsync()
    {
        _ref?.Dispose();
        Dispose();
        return ValueTask.CompletedTask;
    }
}

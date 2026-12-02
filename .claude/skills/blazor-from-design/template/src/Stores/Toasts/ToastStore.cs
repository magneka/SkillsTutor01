namespace DesignSystem.Stores.Toasts;

/// <summary>A toast: type is info | success | warning | danger (the design system's own .toast styles).</summary>
public sealed record ToastItem(int Id, string Type, string Text);

/// <summary>Toasts, newest first. Each one disappears after <c>ms</c> (0 = stays until dismissed). Rendered by <c>Toaster</c>.</summary>
public sealed class ToastStore : Store
{
    private readonly List<ToastItem> _items = [];
    private int _next;

    public IReadOnlyList<ToastItem> Items => _items;

    public ToastItem Show(string type, string text, int ms = 3500)
    {
        var t = new ToastItem(++_next, type == "error" ? "danger" : type, text);
        _items.Insert(0, t);
        Notify();
        if (ms > 0) _ = Task.Delay(ms).ContinueWith(_ => Dismiss(t.Id), TaskScheduler.Current);
        return t;
    }

    public ToastItem Info(string text) => Show("info", text);
    public ToastItem Success(string text) => Show("success", text);
    public ToastItem Warning(string text) => Show("warning", text);
    public ToastItem Error(string text) => Show("danger", text);

    public void Dismiss(int id)
    {
        if (_items.RemoveAll(t => t.Id == id) > 0) Notify();
    }
}

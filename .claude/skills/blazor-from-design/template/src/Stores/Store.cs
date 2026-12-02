namespace DesignSystem.Stores;

/// <summary>
/// Base for the app's stores (the counterpart of Redux slices): state with methods that change it, and a <see cref="Changed"/> event.
/// Stores are singletons; components subscribe in <c>OnInitialized</c> and unsubscribe in <c>Dispose</c> (see <c>StoreComponent</c>).
/// </summary>
public abstract class Store
{
    public event Action? Changed;

    protected void Notify() => Changed?.Invoke();
}

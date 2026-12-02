namespace DesignSystem.Stores.Ui;

/// <summary>App-wide UI state: the full-page loading overlay.</summary>
public sealed class UiStore : Store
{
    public bool OverlayVisible { get; private set; }
    public string OverlayText { get; private set; } = "";

    public void ShowOverlay(string text) { OverlayVisible = true; OverlayText = text; Notify(); }

    public void HideOverlay() { OverlayVisible = false; Notify(); }
}

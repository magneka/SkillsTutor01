using DesignSystem.Stores.Toasts;
using DesignSystem.Stores.Ui;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Spinner;

public partial class SpinnerPage
{
    [Inject] private UiStore Ui { get; set; } = default!;
    [Inject] private ToastStore Toasts { get; set; } = default!;

    protected override string Namespace => "spinner";

    private bool _busy;
    private string Loading => T["common:loading"];

    private async Task Overlay()
    {
        Ui.ShowOverlay(T["overlayText"]);
        await Task.Delay(2500);
        Ui.HideOverlay();
        Toasts.Success(T["done"]);
    }

    private async Task ButtonLoad()
    {
        _busy = true;
        await Task.Delay(1800);
        _busy = false;
    }
}

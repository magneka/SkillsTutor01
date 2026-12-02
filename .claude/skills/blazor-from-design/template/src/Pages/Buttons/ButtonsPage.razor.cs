namespace DesignSystem.Pages.Buttons;

public partial class ButtonsPage
{
    protected override string Namespace => "buttons";

    private static readonly string[] Variants = ["primary", "secondary", "accent", "success", "warning", "danger", "info"];
    private static readonly string[] Views = ["day", "week", "month"];

    private bool _loading;
    private string _view = "week";

    private async Task FakeSave()
    {
        _loading = true;
        await Task.Delay(1800);
        _loading = false;
    }
}

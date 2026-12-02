namespace DesignSystem.Pages.Grid;

public partial class GridPage
{
    protected override string Namespace => "grid";

    private static readonly IReadOnlyList<IReadOnlyList<object?>> Tiers =
    [
        ["xs", "<576px", ".col-* / .col-xs-*", "100%"], ["sm", "576px", ".col-sm-*", "540px"], ["md", "768px", ".col-md-*", "720px"],
        ["lg", "992px", ".col-lg-*", "960px"], ["xl", "1200px", ".col-xl-*", "1140px"], ["xxl", "1400px", ".col-xxl-*", "1320px"],
    ];
}

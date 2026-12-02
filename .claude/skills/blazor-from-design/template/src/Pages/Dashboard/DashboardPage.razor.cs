using System.Globalization;
using DesignSystem.Components.Dashboard;
using DesignSystem.Stores.Table;

namespace DesignSystem.Pages.Dashboard;

public partial class DashboardPage
{
    protected override string Namespace => "dashboard";

    private sealed record Kpi(string Label, string Value, string Delta, string Trend, string Icon);

    private static readonly IReadOnlyList<PersonRow> Recent = DemoData.Generate(5, 7);
    private static readonly (string Act, string Ago, string Color)[] Activity = [("act1", "ago1", "var(--primary)"), ("act2", "ago2", "var(--accent-600)"), ("act3", "ago3", "var(--extra1)")];
    private static readonly IReadOnlyList<double> Growth = [12, 18, 15, 24, 28, 26, 34, 39, 36, 44, 49, 55];

    private CultureInfo C => T.Culture;

    private static string Compact(double v, CultureInfo c) => v >= 1e6 ? (v / 1e6).ToString("0.#", c) + (c.TwoLetterISOLanguageName == "en" ? "M" : " mill.") : v.ToString("N0", c);

    /// <summary>Narrow month names in the current language (J F M …).</summary>
    private IReadOnlyList<string> Months => Enumerable.Range(1, 12).Select(m => C.DateTimeFormat.GetAbbreviatedMonthName(m).TrimEnd('.')[..1].ToUpper(C)).ToList();

    private IReadOnlyList<Kpi> Kpis =>
    [
        new(T["revenue"], $"kr {Compact(1240000, C)}", $"12,4 % {T["vsLast"]}", "up", "chart"),
        new(T["users"], 1284.ToString("N0", C), "8,1 %", "up", "user"),
        new(T["tickets"], "37", $"3 {T["sinceY"]}", "down", "mail"),
        new(T["satisfaction"], $"{4.7.ToString("0.#", C)} / 5", "0,2", "up", "star"),
    ];

    private IReadOnlyList<Series> Sales =>
    [
        new(T["thisYear"], "var(--primary)", [42, 55, 48, 62, 70, 66, 78, 74, 85, 80, 92, 98]),
        new(T["lastYear"], "var(--accent-600)", [30, 38, 35, 44, 47, 50, 52, 58, 60, 63, 66, 72]),
    ];

    private static readonly IReadOnlyList<Part> Plans =
        [new("Business", 45, "var(--primary)"), new("Pro", 25, "var(--accent-600)"), new("Free", 18, "var(--extra1)"), new("Enterprise", 12, "var(--secondary)")];

    private string Total => 1284.ToString("N0", C);

    private IReadOnlyList<IReadOnlyList<object?>> RecentRows => Recent.Select(r => (IReadOnlyList<object?>)[r.Name, r.City, r.Department]).ToList();
}

using System.Globalization;
using DesignSystem.Components.Dashboard;
using DesignSystem.I18n;
using DesignSystem.Stores.Table;
using Microsoft.AspNetCore.Mvc;

namespace DesignSystem.Features.Dashboard;

public sealed record Kpi(string Label, string Value, string Delta, string Trend, string Icon);

public sealed record DashboardModel(IReadOnlyList<Kpi> Kpis, IReadOnlyList<string> Months, IReadOnlyList<Series> Sales, IReadOnlyList<double> Growth,
    IReadOnlyList<Part> Plans, string Total, IReadOnlyList<PersonRow> Recent);

public sealed class DashboardController(Texts text) : Controller
{
    private static readonly IReadOnlyList<PersonRow> Recent = DemoData.Generate(5, 7);

    [HttpGet("/dashboard")]
    public IActionResult Index() => View(Build(text.Page("dashboard"), text.Culture));

    /// <summary>KPIs, chart series and labels, formatted for the language (compact currency, narrow month names).</summary>
    public static DashboardModel Build(Texts t, CultureInfo c)
    {
        static string Compact(double v, CultureInfo c) => v >= 1e6 ? (v / 1e6).ToString("0.#", c) + (c.TwoLetterISOLanguageName == "en" ? "M" : " mill.") : v.ToString("N0", c);
        var months = Enumerable.Range(1, 12).Select(m => c.DateTimeFormat.GetAbbreviatedMonthName(m).TrimEnd('.')[..1].ToUpper(c)).ToList();
        return new DashboardModel(
            [
                new(t["revenue"], $"kr {Compact(1240000, c)}", $"12,4 % {t["vsLast"]}", "up", "chart"),
                new(t["users"], 1284.ToString("N0", c), "8,1 %", "up", "user"),
                new(t["tickets"], "37", $"3 {t["sinceY"]}", "down", "mail"),
                new(t["satisfaction"], $"{4.7.ToString("0.#", c)} / 5", "0,2", "up", "star"),
            ],
            months,
            [
                new(t["thisYear"], "var(--primary)", [42, 55, 48, 62, 70, 66, 78, 74, 85, 80, 92, 98]),
                new(t["lastYear"], "var(--accent-600)", [30, 38, 35, 44, 47, 50, 52, 58, 60, 63, 66, 72]),
            ],
            [12, 18, 15, 24, 28, 26, 34, 39, 36, 44, 49, 55],
            [new("Business", 45, "var(--primary)"), new("Pro", 25, "var(--accent-600)"), new("Free", 18, "var(--extra1)"), new("Enterprise", 12, "var(--secondary)")],
            1284.ToString("N0", c),
            Recent);
    }
}

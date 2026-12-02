namespace DesignSystem.Components.Dashboard;

/// <summary>A bar chart series. Colours are CSS, e.g. "var(--primary)".</summary>
public sealed record Series(string Name, string Color, IReadOnlyList<double> Values);

/// <summary>A donut slice.</summary>
public sealed record Part(string Name, double Value, string Color);

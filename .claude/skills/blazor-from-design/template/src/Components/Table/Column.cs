namespace DesignSystem.Components.Table;

/// <summary>
/// A DataTable column. <paramref name="Value"/> returns the cell: a string, or a RenderFragment for rich content.
/// <paramref name="Key"/> is what <c>OnSort</c> receives.
/// </summary>
public sealed record Column<TRow>(string Key, string Label, Func<TRow, object?> Value, string Align = "left", bool Sortable = true);

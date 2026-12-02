namespace DesignSystem.Components.Grid;

/// <summary>Turns a <see cref="GridCol"/>'s spans and offsets into Bootstrap classes (col-md-6, col-auto, col, offset-md-3).</summary>
public static class ColClasses
{
    public static string Classes(GridCol c)
    {
        var spans = new List<(string Bp, string? Span)> { ("xs", c.Xs), ("sm", c.Sm), ("md", c.Md), ("lg", c.Lg), ("xl", c.Xl), ("xxl", c.Xxl) };
        if (c.Spans is not null) foreach (var (bp, n) in c.Spans) spans.Add((bp, n.ToString(System.Globalization.CultureInfo.InvariantCulture)));
        var cls = new List<string>();
        foreach (var (bp, span) in spans)
        {
            if (string.IsNullOrEmpty(span)) continue;
            var infix = bp == "xs" ? "" : $"-{bp}";
            cls.Add(span == "true" ? $"col{infix}" : span == "auto" ? $"col{infix}-auto" : $"col{infix}-{span}");
        }
        foreach (var (bp, n) in new[] { ("", c.Offset), ("sm", c.OffsetSm), ("md", c.OffsetMd), ("lg", c.OffsetLg), ("xl", c.OffsetXl), ("xxl", c.OffsetXxl) })
            if (n is not null) cls.Add(bp.Length == 0 ? $"offset-{n}" : $"offset-{bp}-{n}");
        if (!cls.Any(x => x.StartsWith("col", StringComparison.Ordinal))) cls.Insert(0, "col");
        return string.Join(' ', cls.Distinct());
    }
}

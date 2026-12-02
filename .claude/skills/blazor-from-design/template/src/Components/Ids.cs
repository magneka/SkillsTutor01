namespace DesignSystem.Components;

/// <summary>Unique element ids for label/aria wiring (the counterpart of React's useId).</summary>
public static class Ids
{
    private static int _next;
    public static string Next(string prefix = "ds") => $"{prefix}{Interlocked.Increment(ref _next)}";
}

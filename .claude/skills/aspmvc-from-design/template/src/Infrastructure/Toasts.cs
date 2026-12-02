using System.Text.Json;
using DesignSystem.Components.Panels;
using Microsoft.AspNetCore.Mvc.ViewFeatures;

namespace DesignSystem.Infrastructure;

/// <summary>
/// Server toasts: <c>TempData.Toast("success", text)</c> in a controller, then redirect. The layout's toaster shows them once
/// (same .toast markup as the client-side <c>DS.toast()</c>).
/// </summary>
public static class Toasts
{
    private const string Key = "ds-toasts";

    public static void Toast(this ITempDataDictionary temp, string type, string text)
    {
        var list = Peek(temp);
        list.Add(new ToastItem(type, text));
        temp[Key] = JsonSerializer.Serialize(list);
    }

    private static List<ToastItem> Peek(ITempDataDictionary temp) =>
        temp.Peek(Key) is string s ? JsonSerializer.Deserialize<List<ToastItem>>(s) ?? [] : [];

    /// <summary>Reads and removes the pending toasts.</summary>
    public static IReadOnlyList<ToastItem> Take(ITempDataDictionary temp) =>
        temp[Key] is string s ? JsonSerializer.Deserialize<List<ToastItem>>(s) ?? [] : [];
}

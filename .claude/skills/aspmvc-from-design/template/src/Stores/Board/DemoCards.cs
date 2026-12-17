using DesignSystem.Components.Board;

namespace DesignSystem.Stores.Board;

/// <summary>Demo issues (same as the SPA templates). Titles come from the page's language files (Features/Board/*.json → cards.&lt;id&gt;), epics are keys (epics.&lt;key&gt;).</summary>
public static class DemoCards
{
    /// <summary>Status columns: keys, page text keys (col.&lt;key&gt;) and WIP limits.</summary>
    public static readonly IReadOnlyList<(string Key, int? Limit)> Columns = [("todo", null), ("progress", 3), ("review", 3), ("done", null)];

    public static IReadOnlyList<BoardCard> Cards { get; } =
    [
        new("DS-101", "todo", "story", "high", "Ada Lovelace", "checkout", 5, ["ux"]),
        new("DS-102", "progress", "bug", "highest", "Ada Lovelace", "checkout", 3),
        new("DS-103", "review", "task", "medium", "Ada Lovelace", "checkout", 2),
        new("DS-104", "progress", "story", "medium", "Alan Turing", "onboarding", 3, ["email"]),
        new("DS-105", "todo", "bug", "high", "Alan Turing", "onboarding", 1),
        new("DS-106", "done", "story", "low", "Alan Turing", "onboarding", 8),
        new("DS-107", "progress", "story", "high", "Grace Hopper", "search", 5, ["i18n"]),
        new("DS-108", "progress", "task", "medium", "Grace Hopper", "search", 3),
        new("DS-109", "done", "bug", "medium", "Grace Hopper", "search", 1),
        new("DS-110", "todo", "task", "low", null, null, 2, ["tech debt"]),
        new("DS-111", "todo", "story", "medium", null, "search", 5),
        new("DS-112", "review", "task", "high", "Margaret Hamilton", "checkout", 3, ["a11y"]),
    ];
}

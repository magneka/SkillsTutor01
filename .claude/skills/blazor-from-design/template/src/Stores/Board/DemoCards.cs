using DesignSystem.Components.Board;
using static DesignSystem.Components.Board.IssueType;
using static DesignSystem.Components.Board.Priority;

namespace DesignSystem.Stores.Board;

/// <summary>Demo issues. Titles come from the page's language files (Pages/Board/*.json → cards.&lt;id&gt;), epics are keys (epics.&lt;key&gt;).</summary>
public static class DemoCards
{
    private static BoardCard C(string id, string status, IssueType type, Priority priority, string? assignee, string? epic, int points, params string[] labels) =>
        new(id, status, type) { Priority = priority, Assignee = assignee, Epic = epic, Points = points, Labels = labels };

    public static IReadOnlyList<BoardCard> All { get; } =
    [
        C("DS-101", "todo", Story, High, "Ada Lovelace", "checkout", 5, "ux"),
        C("DS-102", "progress", Bug, Highest, "Ada Lovelace", "checkout", 3),
        C("DS-103", "review", IssueType.Task, Medium, "Ada Lovelace", "checkout", 2),
        C("DS-104", "progress", Story, Medium, "Alan Turing", "onboarding", 3, "email"),
        C("DS-105", "todo", Bug, High, "Alan Turing", "onboarding", 1),
        C("DS-106", "done", Story, Low, "Alan Turing", "onboarding", 8),
        C("DS-107", "progress", Story, High, "Grace Hopper", "search", 5, "i18n"),
        C("DS-108", "progress", IssueType.Task, Medium, "Grace Hopper", "search", 3),
        C("DS-109", "done", Bug, Medium, "Grace Hopper", "search", 1),
        C("DS-110", "todo", IssueType.Task, Low, null, null, 2, "tech debt"),
        C("DS-111", "todo", Story, Medium, null, "search", 5),
        C("DS-112", "review", IssueType.Task, High, "Margaret Hamilton", "checkout", 3, "a11y"),
    ];
}

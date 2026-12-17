using DesignSystem.Components.Board;
using DesignSystem.Stores.Board;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Board;

public partial class BoardPage
{
    [Inject] private BoardStore Store { get; set; } = default!;

    protected override string Namespace => "board";

    protected override void OnInitialized() => Subscribe(Store);

    /// <summary>The status columns, with work-in-progress limits on "in progress" and "in review".</summary>
    private IReadOnlyList<BoardColumn> Columns =>
        [new("todo", T["col.todo"]), new("progress", T["col.progress"], 3), new("review", T["col.review"], 3), new("done", T["col.done"])];

    /// <summary>The store's cards with their titles from the page's language files (cards.&lt;id&gt;), so the demo is translated too.</summary>
    private IReadOnlyList<BoardCard> Cards => [.. Store.Cards.Select(c => c with { Title = c.Title ?? T[$"cards.{c.Id}"] })];

    /// <summary>Display name of an epic key (the key itself when there is no text for it).</summary>
    private string EpicName(string e) => T[$"epics.{e}"] is var s && s != $"epics.{e}" ? s : e;

    /// <summary>Escape after a keyboard move: put the cards back in the store, without the translated titles.</summary>
    private void Restore(IReadOnlyList<BoardCard> cards) => Store.Restore([.. cards.Select(c => c with { Title = null })]);
}

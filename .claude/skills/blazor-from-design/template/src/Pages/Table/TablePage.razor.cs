using DesignSystem.Components.Table;
using DesignSystem.Stores.Table;
using DesignSystem.Stores.Toasts;
using Microsoft.AspNetCore.Components;

namespace DesignSystem.Pages.Table;

public partial class TablePage
{
    [Inject] private TableStore Store { get; set; } = default!;
    [Inject] private ToastStore Toasts { get; set; } = default!;

    protected override string Namespace => "table";

    private bool Loading => Store.Status == LoadStatus.Loading;

    protected override async Task OnInitializedAsync()
    {
        Subscribe(Store);
        if (Store.Status == LoadStatus.Idle) await Load();
    }

    /// <summary>Fetches the rows (simulated API call) and toasts the result in the current language.</summary>
    private async Task Load(bool fail = false)
    {
        try
        {
            var n = await Store.FetchAsync(fail);
            Toasts.Success(T.T("common:table.loaded", ("count", n)));
        }
        catch (HttpRequestException e)
        {
            Toasts.Error(T.T("common:table.failed", ("error", e.Message)));
        }
    }

    private IReadOnlyList<Column<PersonRow>> Columns =>
    [
        new("id", T["c.id"], r => r.Id.ToString("N0", T.Culture), "right"),
        new("name", T["c.name"], r => r.Name),
        new("city", T["c.city"], r => r.City),
        new("department", T["c.department"], r => r.Department),
        new("salary", T["c.salary"], r => TableStore.Money(r.Salary, T.Culture), "right"),
        new("started", T["c.started"], r => TableStore.Date(r.Started, T.Culture)),
        new("active", T["c.active"], r => Badge(r.Active)),
    ];

    private IReadOnlyList<string> Head => [T["c.name"], T["c.city"], T["c.active"], T["c.salary"]];

    private IReadOnlyList<IReadOnlyList<object?>> Sample(TableView view) =>
        view.Rows.Take(4).Select(r => (IReadOnlyList<object?>)[r.Name, r.City, Badge(r.Active), TableStore.Money(r.Salary, T.Culture)]).ToList();
}

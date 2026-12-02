//! Tables: the presentational DataTable (search, filters, sortable headers, page size, pagination),
//! Pagination and SimpleTable. Data logic lives in the table store.
use crate::components::icon::{Icon, IconName};
use crate::components::spinner::Spinner;
use crate::i18n::use_common;
use web_sys::{HtmlInputElement, HtmlSelectElement};
use yew::prelude::*;

/// Page numbers with gaps (None), so 1000+ pages stay usable: 1 … 4 5 [6] 7 8 … 1000
pub fn page_list(page: usize, count: usize) -> Vec<Option<usize>> {
    let mut set: Vec<usize> = [1, count, page.saturating_sub(2), page.saturating_sub(1), page, page + 1, page + 2].into_iter().filter(|p| *p >= 1 && *p <= count).collect();
    set.sort_unstable();
    set.dedup();
    let mut out = Vec::new();
    for (i, p) in set.iter().enumerate() {
        if i > 0 && p - set[i - 1] > 1 {
            out.push(None);
        }
        out.push(Some(*p));
    }
    out
}

#[derive(Properties, PartialEq)]
pub struct PaginationProps {
    pub page: usize,
    pub page_count: usize,
    pub on_change: Callback<usize>,
}

#[function_component]
pub fn Pagination(p: &PaginationProps) -> Html {
    let t = use_common();
    let go = |n: usize| {
        let cb = p.on_change.clone();
        Callback::from(move |_| cb.emit(n))
    };
    html! {
        <ul class="pagination" aria-label={t.t("table.pagination")}>
            <li><button type="button" disabled={p.page <= 1} aria-label={t.t("actions.previous")} onclick={go(p.page.saturating_sub(1).max(1))}>{"‹"}</button></li>
            { for page_list(p.page, p.page_count).into_iter().enumerate().map(|(i, n)| match n {
                None => html! { <li key={format!("gap{i}")}><span class="pagination-gap" aria-hidden="true">{"…"}</span></li> },
                Some(n) => html! {
                    <li key={n}><button type="button" aria-current={(n == p.page).then_some("page")} aria-label={t.f("table.page", &[("n", &n)])} onclick={go(n)}>{ n }</button></li>
                },
            }) }
            <li><button type="button" disabled={p.page >= p.page_count} aria-label={t.t("actions.next")} onclick={go((p.page + 1).min(p.page_count))}>{"›"}</button></li>
        </ul>
    }
}

/// A SimpleTable cell: plain text, a badge or inline code.
#[derive(Clone, PartialEq, Debug)]
pub enum Cell {
    Text(String),
    Badge { text: String, class: String },
    Code(String),
}

impl From<&str> for Cell {
    fn from(s: &str) -> Self {
        Cell::Text(s.into())
    }
}
impl From<String> for Cell {
    fn from(s: String) -> Self {
        Cell::Text(s)
    }
}

#[derive(Properties, PartialEq)]
pub struct SimpleTableProps {
    /// Any of: table-striped table-hover table-bordered table-sm table-head-primary table-head-dark
    #[prop_or_default]
    pub variant: Classes,
    pub caption: AttrValue,
    pub head: Vec<String>,
    pub rows: Vec<Vec<Cell>>,
}

#[function_component]
pub fn SimpleTable(p: &SimpleTableProps) -> Html {
    html! {
        <div class="table-wrap">
            <table class={classes!("table", p.variant.clone())}>
                <caption class="sr-only">{ p.caption.clone() }</caption>
                <thead><tr>{ for p.head.iter().map(|h| html! { <th scope="col">{ h }</th> }) }</tr></thead>
                <tbody>
                    { for p.rows.iter().map(|r| html! {
                        <tr>
                            { for r.iter().enumerate().map(|(j, c)| html! {
                                <td data-label={p.head.get(j).cloned().unwrap_or_default()}>
                                    { match c {
                                        Cell::Text(s) => html! { { s } },
                                        Cell::Badge { text, class } => html! { <span class={classes!("badge", class.clone())}>{ text }</span> },
                                        Cell::Code(s) => html! { <code>{ s }</code> },
                                    } }
                                </td>
                            }) }
                        </tr>
                    }) }
                </tbody>
            </table>
        </div>
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct Column {
    pub key: &'static str,
    pub label: String,
    pub align_right: bool,
    pub sortable: bool,
}

impl Column {
    pub fn new(key: &'static str, label: impl Into<String>) -> Self {
        Self { key, label: label.into(), align_right: false, sortable: true }
    }
    pub fn right(mut self) -> Self {
        self.align_right = true;
        self
    }
}

#[derive(Properties, PartialEq)]
pub struct DataTableProps {
    pub columns: Vec<Column>,
    /// Rows of the current page — already filtered and sorted by the store: (key, one cell per column).
    pub rows: Vec<(String, Vec<Html>)>,
    pub total: usize,
    pub page: usize,
    pub page_count: usize,
    pub page_size: usize,
    pub page_sizes: Vec<usize>,
    /// (column key, ascending)
    #[prop_or_default]
    pub sort: Option<(&'static str, bool)>,
    #[prop_or_default]
    pub search: AttrValue,
    #[prop_or_default]
    pub loading: bool,
    /// Extra filter controls shown in the toolbar (e.g. a department select).
    #[prop_or_default]
    pub filters: Option<Html>,
    pub caption: AttrValue,
    pub on_sort: Callback<&'static str>,
    pub on_search: Callback<String>,
    pub on_page: Callback<usize>,
    pub on_page_size: Callback<usize>,
}

/// Presentational table: search, filters, sortable headers, page-size select and pagination. No data logic inside.
#[function_component]
pub fn DataTable(p: &DataTableProps) -> Html {
    let t = use_common();
    let from = if p.total > 0 { (p.page - 1) * p.page_size + 1 } else { 0 };
    let to = (p.page * p.page_size).min(p.total);
    let aria_sort = |key: &str| match p.sort {
        Some((k, true)) if k == key => "ascending",
        Some((k, false)) if k == key => "descending",
        _ => "none",
    };
    let right = |c: &Column| c.align_right.then_some("text-align:right");
    let oninput = p.on_search.reform(|e: InputEvent| e.target_unchecked_into::<HtmlInputElement>().value());
    let onchange = p.on_page_size.reform(|e: Event| e.target_unchecked_into::<HtmlSelectElement>().value().parse().unwrap_or(10));
    let cols = p.columns.len().to_string();
    html! {
        <div class="table-card">
            <div class="table-toolbar">
                <input type="search" value={p.search.clone()} placeholder={t.t("table.search")} aria-label={t.t("table.search")} {oninput} />
                { p.filters.clone().unwrap_or_default() }
                <span class="badge badge-neutral" aria-live="polite">{ t.f("table.rowsCount", &[("count", &p.total)]) }</span>
            </div>
            <div class="table-wrap" aria-busy={p.loading.then_some("true")}>
                <table class="table table-hover table-stack">
                    <caption class="sr-only">{ p.caption.clone() }</caption>
                    <thead>
                        <tr>
                            { for p.columns.iter().map(|c| html! {
                                <th key={c.key} scope="col" aria-sort={aria_sort(c.key)} style={right(c)}>
                                    if c.sortable {
                                        <button type="button" class="sort-btn" aria-label={t.f("table.sortBy", &[("col", &c.label)])}
                                            onclick={{ let (cb, k) = (p.on_sort.clone(), c.key); Callback::from(move |_| cb.emit(k)) }}>
                                            { c.label.clone() }<Icon name={IconName::Sort} />
                                        </button>
                                    } else { { c.label.clone() } }
                                </th>
                            }) }
                        </tr>
                    </thead>
                    <tbody>
                        if p.loading {
                            <tr><td colspan={cols.clone()} class="text-center"><Spinner label={t.t("table.loading")} />{" "}{ t.t("table.loading") }</td></tr>
                        } else if p.rows.is_empty() {
                            <tr><td colspan={cols.clone()} class="text-center text-muted">{ t.t("table.noRows") }</td></tr>
                        } else {
                            { for p.rows.iter().map(|(key, cells)| html! {
                                <tr key={key.clone()}>
                                    { for p.columns.iter().zip(cells.iter()).map(|(c, cell)| html! { <td data-label={c.label.clone()} style={right(c)}>{ cell.clone() }</td> }) }
                                </tr>
                            }) }
                        }
                    </tbody>
                </table>
            </div>
            <div class="table-footer">
                <label>{ t.t("table.rows") }
                    <select {onchange}>{ for p.page_sizes.iter().map(|n| html! { <option key={*n} value={n.to_string()} selected={*n == p.page_size}>{ n }</option> }) }</select>
                </label>
                <span>{ t.f("table.range", &[("from", &from), ("to", &to), ("total", &p.total)]) }</span>
                <Pagination page={p.page} page_count={p.page_count} on_change={p.on_page.clone()} />
            </div>
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::{count, render};
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn page_list_collapses_long_ranges() {
        let s = |v: Vec<Option<usize>>| v.iter().map(|x| x.map_or("…".to_string(), |n| n.to_string())).collect::<Vec<_>>().join(" ");
        assert_eq!(s(page_list(6, 1000)), "1 … 4 5 6 7 8 … 1000");
        assert_eq!(s(page_list(1, 3)), "1 2 3");
        assert_eq!(s(page_list(1, 1)), "1");
    }

    #[wasm_bindgen_test]
    async fn simple_table_cells() {
        let rows = vec![vec![Cell::from("Kari"), Cell::Badge { text: "Aktiv".into(), class: "badge-success".into() }, Cell::Code("--x".into())]];
        let s = render(html! { <SimpleTable variant="table-sm" caption="Test" head={vec!["Navn".into(), "Status".into(), "Kode".into()]} {rows} /> }).await;
        assert!(s.contains(r#"class="table table-sm""#) && s.contains(r#"data-label="Status""#));
        assert!(s.contains(r#"<span class="badge badge-success">Aktiv</span>"#) && s.contains("<code>--x</code>"), "{s}");
    }

    #[wasm_bindgen_test]
    async fn data_table_headers_rows_and_footer() {
        let columns = vec![Column::new("id", "ID").right(), Column::new("name", "Navn")];
        let rows: Vec<(String, Vec<Html>)> = (1..=3).map(|i| (i.to_string(), vec![html! { { i } }, html! { { format!("P{i}") } }])).collect();
        let s = render(html! {
            <DataTable {columns} {rows} total={30} page={2} page_count={10} page_size={3} page_sizes={vec![3, 10]} sort={Some(("name", false))}
                caption="Personer" on_sort={Callback::noop()} on_search={Callback::noop()} on_page={Callback::noop()} on_page_size={Callback::noop()} />
        })
        .await;
        assert_eq!(count(&s, "<tbody><tr") + count(&s, "</tr><tr"), 3, "{s}");
        assert!(s.contains(r#"aria-sort="descending""#) && s.contains(r#"aria-sort="none""#));
        assert!(s.contains("4–6") && s.contains(r#"aria-current="page""#) && s.contains("30 rader"), "{s}");
    }

    #[wasm_bindgen_test]
    async fn data_table_loading_state() {
        let s = render(html! {
            <DataTable columns={vec![Column::new("id", "ID")]} rows={vec![]} total={0} page={1} page_count={1} page_size={10} page_sizes={vec![10]} loading=true
                caption="x" on_sort={Callback::noop()} on_search={Callback::noop()} on_page={Callback::noop()} on_page_size={Callback::noop()} />
        })
        .await;
        assert!(s.contains(r#"aria-busy="true""#) && s.contains("spinner"));
    }
}

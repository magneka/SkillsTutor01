use crate::components::table::{Cell, Column};
use crate::i18n::{Bundle, T};
use crate::intl::{DateFormat, NumberFormat};
use crate::stores::demo_data::PersonRow;
use crate::stores::table::{fetch_rows, SortDir, TableState};
use crate::stores::ui::Toast;
use crate::theme::config;
use yew::prelude::*;

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

/// Number and date formatters for the current language.
pub struct Fmt {
    pub money: NumberFormat,
    pub date: DateFormat,
    pub int: NumberFormat,
}

impl Fmt {
    pub fn new(locale: &str) -> Self {
        Self {
            money: NumberFormat::money(locale),
            date: DateFormat::new(locale, &[("year", "numeric".into()), ("month", "short".into()), ("day", "numeric".into())]),
            int: NumberFormat::plain(locale),
        }
    }
}

pub fn columns(t: &T) -> Vec<Column> {
    vec![
        Column::new("id", t.t("c.id")).right(),
        Column::new("name", t.t("c.name")),
        Column::new("city", t.t("c.city")),
        Column::new("department", t.t("c.department")),
        Column::new("salary", t.t("c.salary")).right(),
        Column::new("started", t.t("c.started")),
        Column::new("active", t.t("c.active")),
    ]
}

pub fn status_badge(t: &T, r: &PersonRow) -> Cell {
    Cell::Badge { text: if r.active { t.t("active") } else { t.t("inactive") }, class: if r.active { "badge-success" } else { "badge-neutral" }.into() }
}

/// One cell per column (same order as `columns`).
pub fn cells(t: &T, f: &Fmt, r: &PersonRow) -> Vec<Html> {
    let badge = match status_badge(t, r) {
        Cell::Badge { text, class } => html! { <span class={classes!("badge", class)}>{ text }</span> },
        _ => html! {},
    };
    vec![
        html! { { f.int.format(f64::from(r.id)) } },
        html! { { r.name.clone() } },
        html! { { r.city.clone() } },
        html! { { r.department.clone() } },
        html! { { f.money.format(r.salary) } },
        html! { { f.date.format_iso(&r.started) } },
        badge,
    ]
}

/// The store's sort as (column key, ascending) for the DataTable.
pub fn sort_of(s: &TableState) -> Option<(&'static str, bool)> {
    s.sort.map(|x| (x.key.as_str(), x.dir == SortDir::Asc))
}

/// Fetch the rows (simulated API) and toast the result in the current language.
pub async fn load(store: UseReducerDispatcher<TableState>, toast: Toast, t: T, fail: bool) {
    match fetch_rows(store, config().table.demo_rows, fail).await {
        Ok(n) => toast.success(t.f("common:table.loaded", &[("count", &n)])),
        Err(e) => toast.error(t.f("common:table.failed", &[("error", &e)])),
    };
}

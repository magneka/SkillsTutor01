mod logic;

pub use logic::TEXT;

use crate::components::buttons::{Appearance, Button, Variant};
use crate::components::grid::{Col, Row};
use crate::components::icon::IconName;
use crate::components::table::{Cell, DataTable, SimpleTable};
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use crate::stores::demo_data::DEPARTMENTS;
use crate::stores::table::{use_table, SortKey, Status, TableAction};
use crate::stores::ui::use_toast;
use crate::theme::config;
use wasm_bindgen_futures::spawn_local;
use web_sys::HtmlSelectElement;
use yew::prelude::*;

#[function_component]
pub fn TablePage() -> Html {
    let t = use_t("table", &logic::TEXT);
    let table = use_table();
    let toast = use_toast();
    let fmt = use_memo(t.locale(), |l| logic::Fmt::new(l));
    let load = {
        let (d, toast, t) = (table.dispatcher(), toast.clone(), t.clone());
        Callback::from(move |fail: bool| spawn_local(logic::load(d.clone(), toast.clone(), t.clone(), fail)))
    };
    {
        // first visit: fetch the rows
        let (load, idle) = (load.clone(), table.status == Status::Idle);
        use_effect_with((), move |_| {
            if idle {
                load.emit(false)
            }
        });
    }

    let view = table.view();
    let loading = table.status == Status::Loading;
    let rows: Vec<(String, Vec<Html>)> = view.rows.iter().map(|r| (r.id.to_string(), logic::cells(&t, &fmt, r))).collect();
    let dispatch = |f: fn(String) -> TableAction| {
        let table = table.clone();
        Callback::from(move |v: String| table.dispatch(f(v)))
    };
    let on_sort = {
        let table = table.clone();
        Callback::from(move |k: &'static str| {
            if let Some(k) = SortKey::parse(k) {
                table.dispatch(TableAction::ToggleSort(k))
            }
        })
    };
    let on_page = {
        let table = table.clone();
        Callback::from(move |p| table.dispatch(TableAction::SetPage(p)))
    };
    let on_page_size = {
        let table = table.clone();
        Callback::from(move |n| table.dispatch(TableAction::SetPageSize(n)))
    };
    let on_department = dispatch(TableAction::SetDepartment).reform(|e: Event| e.target_unchecked_into::<HtmlSelectElement>().value());
    let filters = html! {
        <select aria-label={t.t("department")} onchange={on_department}>
            <option value="" selected={table.department.is_empty()}>{ format!("{}: {}", t.t("department"), t.t("common:table.all")) }</option>
            { for DEPARTMENTS.iter().map(|d| html! { <option key={*d} value={*d} selected={table.department == *d}>{ *d }</option> }) }
        </select>
    };

    let head = vec![t.t("c.name"), t.t("c.city"), t.t("c.active"), t.t("c.salary")];
    let sample: Vec<Vec<Cell>> = view
        .rows
        .iter()
        .take(4)
        .map(|r| vec![Cell::from(r.name.clone()), Cell::from(r.city.clone()), logic::status_badge(&t, r), Cell::from(fmt.money.format(r.salary))])
        .collect();
    let styles = [("s.default", ""), ("s.striped", "table-striped table-hover"), ("s.bordered", "table-bordered table-head-primary"), ("s.compact", "table-sm table-head-dark")];
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <div class="demo-row mb-4">
                <Button icon={IconName::Download} {loading} onclick={load.reform(|_| false)}>{ t.t("reload") }</Button>
                <Button appearance={Appearance::Outline} variant={Variant::Danger} onclick={load.reform(|_| true)}>{ t.t("fail") }</Button>
            </div>
            <DataTable columns={logic::columns(&t)} caption={t.t("caption")} {rows} total={view.total} page={view.page} page_count={view.page_count}
                page_size={table.page_size} page_sizes={config().table.page_sizes.clone()} sort={logic::sort_of(&table)} search={table.search.clone()} {loading}
                {on_sort} on_search={dispatch(TableAction::SetSearch)} {on_page} {on_page_size} {filters} />
            <Demo title={t.t("styles")}>
                <Row g={4}>
                    { for styles.iter().map(|(k, v)| html! {
                        <Col key={*k} xs={12} lg={6}><h4>{ t.t(k) }</h4><SimpleTable variant={*v} caption={t.t(k)} head={head.clone()} rows={sample.clone()} /></Col>
                    }) }
                </Row>
            </Demo>
        </PageShell>
    }
}

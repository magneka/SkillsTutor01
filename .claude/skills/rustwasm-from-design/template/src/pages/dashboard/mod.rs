mod logic;

use crate::components::dashboard::{BarChart, DonutChart, KpiCard, LineChart, ProgressBar};
use crate::components::grid::{Col, Row};
use crate::components::panels::Panel;
use crate::components::table::{Cell, SimpleTable};
use crate::i18n::{register, use_t};
use crate::intl::narrow_months;
use crate::pages::PageShell;
use crate::stores::demo_data::generate_rows;
use yew::prelude::*;

#[function_component]
pub fn DashboardPage() -> Html {
    register("table", &logic::TABLE_TEXT);
    let t = use_t("dashboard", &logic::TEXT);
    let recent = use_memo((), |_| generate_rows(5, 7));
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <Row g={4}>
                { for logic::kpis(&t).into_iter().map(|k| html! { <Col xs={12} sm={6} xl={3}><KpiCard ..k /></Col> }) }
                <Col xs={12} lg={8}><Panel title={t.t("sales")}><BarChart label={t.t("sales")} labels={narrow_months(t.locale())} series={logic::sales(&t)} /></Panel></Col>
                <Col xs={12} md={6} lg={4}><Panel title={t.t("plans")}><DonutChart label={t.t("plans")} center={logic::total(t.locale())} sub={t.t("usersShort")} parts={logic::plans()} /></Panel></Col>
                <Col xs={12} md={6} lg={4}><Panel title={t.t("growth")}><LineChart label={t.t("growth")} values={logic::GROWTH.to_vec()} /></Panel></Col>
                <Col xs={12} lg={4}>
                    <Panel title={t.t("goals")}>
                        <ProgressBar label={t.t("g.sales")} value={82} />
                        <ProgressBar label={t.t("g.customers")} value={64} color="var(--accent-600)" />
                        <ProgressBar label={t.t("g.sla")} value={95} color="var(--success)" />
                    </Panel>
                </Col>
                <Col xs={12} lg={4}>
                    <Panel title={t.t("activity")}>
                        <ul class="activity">
                            { for logic::ACTIVITY.iter().map(|(a, g, c)| html! {
                                <li key={*a}><span class="dot" style={format!("background:{c}")}></span><div>{ t.t(a) }<br /><small class="text-muted">{ t.t(g) }</small></div></li>
                            }) }
                        </ul>
                    </Panel>
                </Col>
                <Col xs={12}>
                    <h3>{ t.t("recent") }</h3>
                    <SimpleTable variant="table-hover table-stack" caption={t.t("recent")} head={vec![t.t("table:c.name"), t.t("table:c.city"), t.t("table:c.department")]}
                        rows={recent.iter().map(|r| vec![Cell::from(r.name.clone()), Cell::from(r.city.clone()), Cell::from(r.department.clone())]).collect::<Vec<_>>()} />
                </Col>
            </Row>
        </PageShell>
    }
}

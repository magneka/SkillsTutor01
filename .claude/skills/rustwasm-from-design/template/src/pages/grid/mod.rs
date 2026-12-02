mod logic;

use crate::components::grid::{Col, Row, Span};
use crate::components::table::SimpleTable;
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use yew::prelude::*;

#[function_component]
pub fn GridPage() -> Html {
    let t = use_t("grid", &logic::TEXT);
    let cell = |s: &str| html! { <div>{ s.to_string() }</div> };
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <div class="grid-demo">
                <SimpleTable variant="table-sm" caption={t.t("title")} head={vec![t.t("tier"), t.t("min"), t.t("prefix"), t.t("container")]} rows={logic::tiers()} />
                <Demo title={t.t("spans")}>
                    <Row g={2}>{ for (0..12).map(|i| html! { <Col key={i} xs={1}>{ cell("1") }</Col> }) }</Row>
                    <Row>{ for (0..3).map(|i| html! { <Col key={i} md={4}>{ cell("md-4") }</Col> }) }</Row>
                    <Row>{ for (0..2).map(|i| html! { <Col key={i} sm={6}>{ cell("sm-6") }</Col> }) }</Row>
                </Demo>
                <Demo title={t.t("responsive")}>
                    <Row>{ for (0..4).map(|i| html! { <Col key={i} xs={12} md={6} lg={3}>{ cell("12 / md-6 / lg-3") }</Col> }) }</Row>
                </Demo>
                <Demo title={t.t("auto")}>
                    <Row><Col>{ cell("col") }</Col><Col>{ cell("col") }</Col><Col xs={Span::Auto}>{ cell("col-auto") }</Col><Col>{ cell("col") }</Col></Row>
                    <Row><Col md={4}>{ cell("md-4") }</Col><Col md={4} offset_md={4}>{ cell("md-4 offset-md-4") }</Col></Row>
                    <Row><Col md={6} offset_md={3}>{ cell("md-6 offset-md-3") }</Col></Row>
                    <Row>
                        <Col md={8}><div>{"md-8"}<Row class="nested-demo mt-3 mb-0"><Col xs={6}>{ cell("6") }</Col><Col xs={6}>{ cell("6") }</Col></Row></div></Col>
                        <Col md={4}>{ cell("md-4") }</Col>
                    </Row>
                </Demo>
                <Demo title={t.t("gutters")}>
                    <Row g={0}>{ for (0..3).map(|i| html! { <Col key={i} xs={4}>{ cell("g-0") }</Col> }) }</Row>
                    <Row g={3}>{ for (0..3).map(|i| html! { <Col key={i} xs={4}>{ cell("g-3") }</Col> }) }</Row>
                    <Row gx={5} gy={2}>{ for (0..4).map(|i| html! { <Col key={i} xs={6}>{ cell("gx-5 gy-2") }</Col> }) }</Row>
                </Demo>
            </div>
        </PageShell>
    }
}

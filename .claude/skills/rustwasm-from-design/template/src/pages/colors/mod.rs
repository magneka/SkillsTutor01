mod logic;

use crate::components::colors::{ScaleStrip, SurfaceSwatch, Swatch};
use crate::components::grid::{Col, Row};
use crate::components::table::{Cell, SimpleTable};
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use crate::theme::config;
use yew::prelude::*;

#[function_component]
pub fn ColorsPage() -> Html {
    let t = use_t("colors", &logic::TEXT);
    let swatches = |names: &[&'static str]| {
        html! {
            <div class="swatch-group">{ for names.iter().map(|n| html! { <Swatch key={*n} token={*n} label={t.t(&format!("n.{n}"))} /> }) }</div>
        }
    };
    let sources = logic::sources();
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <h3>{ t.t("brand") }</h3>
            { swatches(&logic::BRAND) }
            <h3>{ t.t("scales") }</h3>
            { for logic::SCALES.iter().map(|n| html! { <ScaleStrip key={*n} name={*n} /> }) }
            <h3>{ t.t("neutral") }</h3>
            { swatches(&logic::NEUTRALS) }
            { swatches(&logic::SEMANTIC) }
            if !logic::surfaces().is_empty() {
                <h3>{ t.t("surfaces") }</h3>
                <p class="text-muted">{ t.t("surfacesIntro") }</p>
                <Row g={3} class="mb-5">
                    { for logic::surfaces().iter().enumerate().map(|(i, s)| html! {
                        <Col key={s.class_name.clone()} xs={12} sm={6} lg={3}>
                            <SurfaceSwatch class_name={s.class_name.clone()} label={s.label.clone().unwrap_or_else(|| format!("{} {}", s.kind, i + 1))}
                                kind={s.kind.clone()} bg={s.bg.clone()} fg={s.fg.clone()} />
                        </Col>
                    }) }
                </Row>
            }
            if !sources.is_empty() {
                <h3>{ t.t("sources") }</h3>
                <SimpleTable variant="table-sm" caption={t.t("sources")} head={vec![t.t("token"), "Hex".into(), t.t("how")]}
                    rows={sources.iter().map(|(k, hex, how)| vec![Cell::Code(format!("--{k}")), Cell::from(hex.clone()), Cell::from(how.clone())]).collect::<Vec<_>>()} />
                if let Some(src) = &config().brand.source { <p class="text-muted small">{ src.clone() }</p> }
            }
            <Demo title={t.t("spacing")}>
                { for logic::SPACE.iter().enumerate().map(|(i, px)| html! {
                    <div class="space-row"><span style="width:90px">{ format!("--space-{}", i + 1) }</span><i style={format!("width:{px}px")}></i>{ format!("{px}px") }</div>
                }) }
            </Demo>
            <Demo title={t.t("radius")} row=true>
                { for logic::RADII.iter().map(|r| html! { <div class="radius-box" style={format!("border-radius:{r}")}>{ r.replace("var(", "").replace(')', "") }</div> }) }
            </Demo>
        </PageShell>
    }
}

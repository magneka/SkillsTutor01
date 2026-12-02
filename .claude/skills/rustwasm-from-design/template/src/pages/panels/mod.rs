mod logic;

use crate::components::buttons::{Button, Size, Variant};
use crate::components::dashboard::ProgressBar;
use crate::components::grid::{Col, Row};
use crate::components::icon::IconName;
use crate::components::panels::{Alert, AlertType, Jumbotron, JumbotronVariant, Panel, PanelVariant};
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use crate::stores::ui::use_toast;
use yew::prelude::*;

#[function_component]
pub fn PanelsPage() -> Html {
    let t = use_t("panels", &logic::TEXT);
    let toast = use_toast();
    let notify = |kind: &'static str| {
        let (toast, text) = (toast.clone(), t.t(&format!("t.{kind}")));
        Callback::from(move |_| {
            match kind {
                "success" => toast.success(text.clone()),
                "error" => toast.error(text.clone()),
                _ => toast.info(text.clone()),
            };
        })
    };
    let profile_footer = html! {
        <div class="d-flex justify-between align-center flex-wrap gap-2"><span>{ t.t("updated") }</span><Button size={Size::Sm}>{ t.t("edit") }</Button></div>
    };
    let cards = logic::site_surfaces("card");
    let bands = logic::site_surfaces("band");
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <Demo title={t.t("styles")}>
                <Row g={4}>
                    { for logic::VARIANTS.iter().map(|v| {
                        let plain = logic::plain(*v);
                        html! {
                            <Col key={v.name()} xs={12} md={6} lg={4}>
                                <Panel variant={*v} title={(!plain).then(|| AttrValue::from(v.name()))} footer={logic::has_footer(*v).then(|| html! { { t.t("footer") } })}>
                                    if plain { <h4>{ v.name() }</h4> }
                                    <p>{ t.t("body") }</p>
                                </Panel>
                            </Col>
                        }
                    }) }
                </Row>
            </Demo>
            <Demo title={t.t("gridIn")}>
                <Panel variant={PanelVariant::Thick} icon={IconName::User} title={t.t("profile")} footer={profile_footer}>
                    <Row g={4}>
                        <Col xs={12} md={4}><h4>{ t.t("contact") }</h4><p>{"Kari Nordmann"}<br />{"kari@example.com"}</p></Col>
                        <Col xs={12} md={4}><h4>{ t.t("plan") }</h4><p><span class="badge">{"Business"}</span></p></Col>
                        <Col xs={12} md={4}><h4>{ t.t("usage") }</h4><ProgressBar value={72} label={t.t("used")} /></Col>
                    </Row>
                </Panel>
            </Demo>
            if !cards.is_empty() {
                <Demo title={t.t("site")}>
                    <Row g={4}>
                        { for cards.iter().map(|(n, label)| html! {
                            <Col key={*n} xs={12} md={6} lg={4}>
                                <Panel surface={*n} title={label.clone().unwrap_or_else(|| format!("Card {n}"))}><p>{ t.t("siteText") }{" "}<code>{ format!(".surface-{n}") }</code></p></Panel>
                            </Col>
                        }) }
                    </Row>
                </Demo>
            }
            <Demo title={t.t("alerts")}>
                <Alert r#type={AlertType::Info} title={t.t("a.infoT")}>{ t.t("a.info") }</Alert>
                <Alert r#type={AlertType::Success} title={t.t("a.successT")}>{ t.t("a.success") }</Alert>
                <Alert r#type={AlertType::Warning} title={t.t("a.warningT")}>{ t.t("a.warning") }</Alert>
                <Alert r#type={AlertType::Danger} title={t.t("a.dangerT")} dismissible=true>{ t.t("a.danger") }</Alert>
                <Alert r#type={AlertType::Primary} dismissible=true>{ t.t("a.primary") }</Alert>
            </Demo>
            <Demo title={t.t("toasts")} row=true>
                <Button variant={Variant::Secondary} onclick={notify("info")}>{ t.t("b.info") }</Button>
                <Button variant={Variant::Success} onclick={notify("success")}>{ t.t("b.success") }</Button>
                <Button variant={Variant::Danger} onclick={notify("error")}>{ t.t("b.error") }</Button>
            </Demo>
            <Demo title={t.t("jumbos")}>
                <Jumbotron title={t.t("j.primary")} actions={html! { <Button size={Size::Lg} variant={Variant::Accent}>{ t.t("j.start") }</Button> }}>{ t.t("j.text") }</Jumbotron>
                <Jumbotron variant={JumbotronVariant::Secondary} title={t.t("j.secondary")}>{ t.t("j.text") }</Jumbotron>
                <Row g={4}>
                    <Col xs={12} md={6}><Jumbotron variant={JumbotronVariant::Accent} small=true class="mb-0" title={t.t("j.accent")} /></Col>
                    <Col xs={12} md={6}><Jumbotron variant={JumbotronVariant::Outline} small=true class="mb-0" title={t.t("j.outline")} /></Col>
                </Row>
                <Jumbotron variant={JumbotronVariant::Gradient} class="mt-4" title={t.t("j.gradient")}>{ t.t("j.text") }</Jumbotron>
            </Demo>
            if !bands.is_empty() {
                <Demo title={t.t("siteBands")}>
                    { for bands.iter().map(|(n, label)| html! {
                        <Jumbotron key={*n} small=true surface={*n} title={label.clone().unwrap_or_else(|| format!("Section {n}"))}>{ t.t("siteBandText") }</Jumbotron>
                    }) }
                </Demo>
            }
        </PageShell>
    }
}

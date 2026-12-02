mod logic;

use crate::components::buttons::{Appearance, Button, Size};
use crate::components::grid::{Col, Row};
use crate::components::icon::IconName;
use crate::components::panels::{Jumbotron, JumbotronVariant, Panel};
use crate::i18n::use_t;
use crate::router::{go, Link};
use crate::routes::Route;
use crate::theme::config;
use yew::prelude::*;
use yew_router::prelude::*;

#[function_component]
pub fn HomePage() -> Html {
    let t = use_t("home", &logic::TEXT);
    let navigator = use_navigator();
    let to = |r: Route| {
        let n = navigator.clone();
        Callback::from(move |_| {
            if let Some(n) = &n {
                go(n, r)
            }
        })
    };
    let brand = &config().brand;
    let actions = html! {
        <>
            <Button size={Size::Lg} icon_right={IconName::Arrow} onclick={to(Route::Colors)}>{ t.t("explore") }</Button>
            <Button size={Size::Lg} appearance={Appearance::Outline} onclick={to(Route::Buttons)}>{ t.t("components") }</Button>
        </>
    };
    html! {
        <>
            <Jumbotron full=true variant={JumbotronVariant::Soft} eyebrow={t.t("eyebrow")} title={t.f("title", &[("name", &brand.name)])} {actions}>
                { brand.tagline.clone() }
            </Jumbotron>
            <div class="container-xl page">
                <h2>{ t.t("overview") }</h2>
                <Row g={4} class="home-cards">
                    { for logic::cards().into_iter().map(|p| html! {
                        <Col key={p.key} xs={12} sm={6} lg={4}>
                            <Link to={p.route} current={false}><Panel title={t.t(&format!("common:menu.{}", p.key))}>{ t.t(&format!("desc.{}", p.key)) }</Panel></Link>
                        </Col>
                    }) }
                </Row>
            </div>
        </>
    }
}

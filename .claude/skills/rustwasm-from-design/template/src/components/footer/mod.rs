//! Footer with the site's own menu labels as link columns.
use crate::components::header::Logo;
use crate::i18n::use_common;
use crate::router::Link;
use crate::routes::Route;
use crate::theme::{config, NavItem};
use yew::prelude::*;

fn host_of(url: &str) -> Option<String> {
    let rest = url.split_once("://")?.1;
    let host = rest.split(['/', '?', '#']).next()?;
    (!host.is_empty()).then(|| host.to_string())
}

#[function_component]
pub fn Footer() -> Html {
    let t = use_common();
    let c = config();
    let groups: Vec<&NavItem> = c.nav.iter().filter(|n| !n.children.is_empty()).take(3).collect();
    let fallback = NavItem { label: c.brand.name.clone(), children: c.nav.iter().map(|n| n.label.clone()).collect() };
    let cols: Vec<&NavItem> = if groups.is_empty() { vec![&fallback] } else { groups.clone() };
    let lg = if groups.len() == 3 { 2 } else { 4 };
    let year = js_sys::Date::new_0().get_full_year();
    let host = c.brand.source.as_deref().and_then(host_of);
    html! {
        <footer class="site-footer">
            <div class="container-xl">
                <div class="row g-4">
                    <div class="col-12 col-lg-4">
                        <Link class={classes!("brand", c.brand.footer_logo_on_dark.then_some("logo-on-dark"))} to={Route::Home} current={false}><Logo footer=true /></Link>
                        <p class="mt-3">{ c.brand.tagline.clone() }</p>
                    </div>
                    { for cols.iter().map(|g| html! {
                        <div key={g.label.clone()} class={format!("col-6 col-md-4 col-lg-{lg}")}>
                            <h3>{ g.label.clone() }</h3>
                            <ul>{ for g.children.iter().take(6).map(|x| html! { <li key={x.clone()}><Link to={Route::Home} current={false}>{ x.clone() }</Link></li> }) }</ul>
                        </div>
                    }) }
                    <div class="col-12 col-md-4 col-lg-2"><h3>{ t.t("app.contact") }</h3><ul><li><a href="mailto:hello@example.com">{"hello@example.com"}</a></li></ul></div>
                </div>
                <div class="footer-bottom">
                    <span>{ t.f("app.copyright", &[("year", &year), ("name", &c.brand.name)]) }</span>
                    <span>{ match host { Some(h) => t.f("app.derived", &[("host", &h)]), None => t.t("app.original") } }</span>
                </div>
            </div>
        </footer>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::render;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn host_is_taken_from_the_source_url() {
        assert_eq!(host_of("https://www.uc.no/om-oss?x=1").as_deref(), Some("www.uc.no"));
        assert_eq!(host_of("nope"), None);
    }

    #[wasm_bindgen_test]
    async fn footer_shows_brand_columns_and_copyright() {
        let s = render(html! { <Footer /> }).await;
        assert!(s.contains("site-footer") && s.contains(&config().brand.name) && s.contains("mailto:"));
    }
}

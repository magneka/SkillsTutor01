//! One routed page per component family. Each folder: `mod.rs` renders, `logic.rs` holds the page's data,
//! state and rules (tested), and `nb/nn/en.json` its texts.
pub mod board;
pub mod buttons;
pub mod colors;
pub mod dashboard;
pub mod forms;
pub mod grid;
pub mod header_footer;
pub mod home;
pub mod media;
pub mod modals;
pub mod panels;
pub mod spinner;
pub mod table;
pub mod tabs;
pub mod typography;

use yew::prelude::*;

#[derive(Properties, PartialEq)]
pub struct PageShellProps {
    pub title: AttrValue,
    #[prop_or_default]
    pub intro: Option<AttrValue>,
    #[prop_or_default]
    pub children: Html,
}

/// Page wrapper in the design system's showcase style.
#[function_component]
pub fn PageShell(p: &PageShellProps) -> Html {
    html! {
        <div class="container-xl page">
            <section class="ds-section">
                <h1>{ p.title.clone() }</h1>
                if let Some(i) = &p.intro { <p class="lead page-intro">{ i.clone() }</p> }
                { p.children.clone() }
            </section>
        </div>
    }
}

#[derive(Properties, PartialEq)]
pub struct DemoProps {
    #[prop_or_default]
    pub title: Option<AttrValue>,
    /// Lay the children out in a wrapping row.
    #[prop_or_default]
    pub row: bool,
    #[prop_or_default]
    pub children: Html,
}

/// A demo block (optional heading + framed area) in the design system's showcase style.
#[function_component]
pub fn Demo(p: &DemoProps) -> Html {
    html! {
        <>
            if let Some(t) = &p.title { <h3>{ t.clone() }</h3> }
            <div class={classes!("demo", p.row.then_some("demo-row"), "mb-5")} style="border-radius:var(--radius-lg)">{ p.children.clone() }</div>
        </>
    }
}

#[cfg(test)]
mod tests {
    use crate::navigation::all_pages;
    use crate::routes::{switch, Route};
    use crate::stores::language::Language;
    use crate::test_util::render_with;
    use wasm_bindgen_test::wasm_bindgen_test;
    use yew_router::Routable;

    /// Every page renders a heading in every language, without missing texts.
    #[wasm_bindgen_test]
    async fn every_page_renders_in_every_language() {
        let mut routes: Vec<Route> = all_pages().into_iter().map(|p| p.route).collect();
        routes.push(Route::Home);
        for lang in [Language::Nb, Language::Nn, Language::En] {
            for r in &routes {
                let path: &'static str = Box::leak(r.to_path().into_boxed_str());
                let s = render_with(switch(*r), path, lang).await;
                assert!(s.contains("<h1"), "{path} ({lang:?}) has no h1");
                for raw in [">title<", ">intro<", ">c.name<", ">menu.", "common:"] {
                    assert!(!s.contains(raw), "{path} ({lang:?}) shows the raw key {raw}");
                }
            }
        }
    }
}

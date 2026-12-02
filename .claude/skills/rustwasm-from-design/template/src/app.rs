use crate::components::footer::Footer;
use crate::components::header::TopMenu;
use crate::components::icon::sprite;
use crate::components::panels::Toaster;
use crate::components::spinner::LoadingOverlay;
use crate::i18n::use_common;
use crate::routes::{switch, Route};
use crate::stores::StoreProvider;
use yew::prelude::*;
use yew_router::prelude::*;

#[function_component]
pub fn App() -> Html {
    html! {
        <BrowserRouter>
            <StoreProvider><Layout /></StoreProvider>
        </BrowserRouter>
    }
}

/// Header, routed page, footer, toasts and the loading overlay.
#[function_component]
pub fn Layout() -> Html {
    let t = use_common();
    // The skip link focuses <main> directly (a plain #main link would be resolved against <base href>).
    let skip = Callback::from(|e: MouseEvent| {
        e.prevent_default();
        if let Some(main) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.get_element_by_id("main")) {
            let _ = main.set_attribute("tabindex", "-1");
            if let Ok(el) = wasm_bindgen::JsCast::dyn_into::<web_sys::HtmlElement>(main) {
                let _ = el.focus();
            }
        }
    });
    html! {
        <>
            // One SVG sprite for every <Icon> (static markup from icons.rs)
            { sprite() }
            <a class="skip-link" href="#main" onclick={skip}>{ t.t("app.skip") }</a>
            <div id="page">
                <TopMenu />
                <main id="main"><Switch<Route> render={switch} /></main>
                <Footer />
            </div>
            <Toaster />
            <LoadingOverlay />
        </>
    }
}

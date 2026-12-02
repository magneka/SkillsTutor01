//! Design-system app (Rust + WebAssembly + Yew). Built and served by Trunk.
// A component library: not every variant/prop is used by the demo pages.
#![allow(dead_code)]
mod app;
mod components;
mod forms;
mod i18n;
mod intl;
mod navigation;
mod pages;
mod router;
mod routes;
mod stores;
#[cfg(test)]
mod test_util;
mod theme;

fn main() {
    // All colours, fonts and shapes come from src/design.config.json.
    theme::apply::apply_theme(theme::config());
    let root = web_sys::window().and_then(|w| w.document()).and_then(|d| d.get_element_by_id("app")).expect("#app in index.html");
    yew::Renderer::<app::App>::with_root(root).render();
}

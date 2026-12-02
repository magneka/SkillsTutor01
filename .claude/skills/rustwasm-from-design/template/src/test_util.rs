//! Test helpers: render markup to a string (Yew SSR) inside every store and a router, in Node.
use crate::stores::language::Language;
use crate::stores::StoreProvider;
use yew::prelude::*;
use yew_router::history::{AnyHistory, History, MemoryHistory};
use yew_router::Router;

#[derive(Properties, PartialEq)]
pub struct HarnessProps {
    pub children: Html,
    pub path: AttrValue,
    pub lang: Language,
}

#[function_component]
fn Harness(props: &HarnessProps) -> Html {
    let history = use_memo(props.path.clone(), |p| {
        let h = MemoryHistory::new();
        h.push(p.as_str());
        AnyHistory::from(h)
    });
    html! {
        <Router history={(*history).clone()}>
            <StoreProvider language={props.lang}>{ props.children.clone() }</StoreProvider>
        </Router>
    }
}

/// Renders `html` (bokmål, at "/") and returns the markup.
pub async fn render(html: Html) -> String {
    render_with(html, "/", Language::Nb).await
}

/// Node's setTimeout returns an object; Yew's scheduler (like browsers) expects a number. Installed once.
fn node_timers_return_numbers() {
    const SHIM: &str = "if (typeof window === 'undefined' && !globalThis.__numTimers) {
        const st = globalThis.setTimeout, ct = globalThis.clearTimeout, live = new Map(); let next = 1;
        globalThis.setTimeout = (f, ms, ...a) => { const id = next++; live.set(id, st(() => { live.delete(id); f(...a); }, ms)); return id; };
        globalThis.clearTimeout = (id) => { if (live.has(id)) { ct(live.get(id)); live.delete(id); } else ct(id); };
        globalThis.__numTimers = true;
    }";
    let _ = js_sys::Function::new_no_args(SHIM).call0(&wasm_bindgen::JsValue::NULL);
}

pub async fn render_with(html: Html, path: &'static str, lang: Language) -> String {
    node_timers_return_numbers();
    yew::LocalServerRenderer::<Harness>::with_props(HarnessProps { children: html, path: path.into(), lang }).hydratable(false).render().await
}

/// Number of times `needle` occurs in `hay`.
pub fn count(hay: &str, needle: &str) -> usize {
    hay.matches(needle).count()
}

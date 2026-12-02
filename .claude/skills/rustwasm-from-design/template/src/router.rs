//! Router link. Like NavLink: gets `aria-current="page"` when its page is open (set `current={false}` to turn that off).
use crate::routes::Route;
use yew::prelude::*;
use yew_router::prelude::*;

#[derive(Properties, PartialEq)]
pub struct LinkProps {
    pub to: Route,
    #[prop_or(true)]
    pub current: bool,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub aria_label: Option<AttrValue>,
    #[prop_or_default]
    pub children: Html,
}

/// The URL of a route, including the base path the app is served from.
pub fn href(navigator: Option<&Navigator>, to: Route) -> String {
    let base = navigator.and_then(|n| n.basename()).unwrap_or("").trim_end_matches('/');
    format!("{base}{}", to.to_path())
}

/// Navigates and scrolls to the top.
pub fn go(navigator: &Navigator, to: Route) {
    navigator.push(&to);
    if let Some(w) = web_sys::window() {
        w.scroll_to_with_x_and_y(0.0, 0.0);
    }
}

#[function_component]
pub fn Link(props: &LinkProps) -> Html {
    let navigator = use_navigator();
    let route = use_route::<Route>();
    let to = props.to;
    let active = props.current && route == Some(to);
    let onclick = {
        let navigator = navigator.clone();
        Callback::from(move |e: MouseEvent| {
            if e.default_prevented() || e.button() != 0 || e.meta_key() || e.ctrl_key() || e.shift_key() || e.alt_key() {
                return;
            }
            if let Some(n) = &navigator {
                e.prevent_default();
                go(n, to);
            }
        })
    };
    html! {
        <a href={href(navigator.as_ref(), to)} class={props.class.clone()} aria-label={props.aria_label.clone()}
            aria-current={active.then_some("page")} {onclick}>{ props.children.clone() }</a>
    }
}

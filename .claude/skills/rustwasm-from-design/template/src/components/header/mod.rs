//! Sticky header in the site's own menu style, with dropdown groups, language switcher, search and a mobile menu.
use crate::components::icon::{Icon, IconName};
use crate::i18n::use_common;
use crate::navigation::{NavEntry, NAV};
use crate::router::Link;
use crate::routes::Route;
use crate::stores::language::{use_language, Language, LanguageAction};
use crate::stores::ui::use_toast;
use crate::theme::config;
use wasm_bindgen::JsCast;
use web_sys::{HtmlInputElement, HtmlSelectElement};
use yew::prelude::*;
use yew_router::prelude::*;

#[derive(Properties, PartialEq)]
pub struct LogoProps {
    #[prop_or_default]
    pub footer: bool,
}

/// The brand logo from the design system (or the brand name as a wordmark).
#[function_component]
pub fn Logo(p: &LogoProps) -> Html {
    let b = &config().brand;
    let file = if p.footer { b.logo_footer.as_ref().or(b.logo.as_ref()) } else { b.logo.as_ref() };
    match file {
        // relative to <base href>, so it works under any public URL
        Some(f) => html! { <img src={format!("public/{f}")} alt={b.name.clone()} /> },
        None => html! { <span class="wordmark">{ b.name.clone() }</span> },
    }
}

/// Language select. The language lives in the language store; every translated text re-renders on change (no reload).
#[function_component]
pub fn LanguageSwitcher() -> Html {
    let t = use_common();
    let lang = use_language();
    let onchange = {
        let lang = lang.clone();
        Callback::from(move |e: Event| {
            if let Some(l) = e.target_dyn_into::<HtmlSelectElement>().and_then(|s| Language::from_code(&s.value())) {
                lang.dispatch(LanguageAction::Set(l));
            }
        })
    };
    html! {
        <label class="lang-switch">
            <Icon name={IconName::Globe} />
            <span class="sr-only">{ t.t("app.language") }</span>
            <select {onchange}>
                { for config().i18n.languages.iter().map(|l| html! {
                    <option key={l.code()} value={l.code()} selected={*l == lang.current}>{ t.t(&format!("lang.{}", l.code())) }</option>
                }) }
            </select>
        </label>
    }
}

#[derive(Properties, PartialEq)]
pub struct TopMenuProps {
    #[prop_or(NAV)]
    pub entries: &'static [NavEntry],
}

#[function_component]
pub fn TopMenu(p: &TopMenuProps) -> Html {
    let t = use_common();
    let toast = use_toast();
    let route = use_route::<Route>();
    let open = use_state(|| None::<&'static str>);
    let mobile = use_state(|| false);
    let nav = use_node_ref();

    // close menus on navigation
    {
        let (open, mobile) = (open.clone(), mobile.clone());
        use_effect_with(route, move |_| {
            open.set(None);
            mobile.set(false);
        });
    }
    // close the dropdown on outside click or Escape
    {
        let (open, nav) = (open.clone(), nav.clone());
        use_effect_with((), move |_| {
            let doc = web_sys::window().and_then(|w| w.document());
            let listeners = doc.map(|d| {
                let o = open.clone();
                let click = gloo_listener(&d, "click", move |e: &Event| {
                    let inside = nav.cast::<web_sys::Node>().zip(e.target().and_then(|t| t.dyn_into::<web_sys::Node>().ok())).is_some_and(|(n, t)| n.contains(Some(&t)));
                    if !inside {
                        o.set(None);
                    }
                });
                let esc = gloo_listener(&d, "keydown", move |e: &Event| {
                    if e.dyn_ref::<KeyboardEvent>().is_some_and(|k| k.key() == "Escape") {
                        open.set(None);
                    }
                });
                (click, esc)
            });
            move || drop(listeners)
        });
    }

    let search = {
        let (toast, t) = (toast.clone(), t.clone());
        Callback::from(move |e: SubmitEvent| {
            e.prevent_default();
            let q = e
                .target()
                .and_then(|f| f.dyn_into::<web_sys::HtmlFormElement>().ok())
                .and_then(|f| f.elements().named_item("q"))
                .and_then(|i| i.dyn_into::<HtmlInputElement>().ok())
                .map(|i| i.value())
                .unwrap_or_default();
            toast.info(t.f("app.searchToast", &[("q", &if q.is_empty() { "…".to_string() } else { q })]));
        })
    };
    let toggle_mobile = {
        let mobile = mobile.clone();
        Callback::from(move |_| mobile.set(!*mobile))
    };
    let brand = &config().brand;

    html! {
        <header class="site-header" id="top">
            <div class="container-xl header-inner">
                <Link class="brand" to={Route::Home} current={false} aria_label={format!("{} – {}", brand.name, t.t("app.home"))}><Logo /></Link>
                <button type="button" class="nav-toggle" aria-expanded={mobile.to_string()} aria-controls="main-nav" aria-label={t.t("app.openMenu")} onclick={toggle_mobile}>
                    <Icon name={IconName::Menu} />
                </button>
                <nav id="main-nav" ref={nav} class={classes!("main-nav", mobile.then_some("open"))} aria-label={t.t("app.designSystem")}>
                    <ul class="nav-list">
                        { for p.entries.iter().map(|e| match e {
                            NavEntry::Group { key, children } => {
                                let key: &'static str = key;
                                let is_open = *open == Some(key);
                                let current = children.iter().any(|c| route == Some(c.route));
                                let onclick = { let open = open.clone(); Callback::from(move |_| open.set(if is_open { None } else { Some(key) })) };
                                html! {
                                    <li key={key} class="nav-item has-sub">
                                        <button type="button" class="nav-link" aria-haspopup="true" aria-expanded={is_open.to_string()}
                                            aria-current={current.then_some("page")} {onclick}>
                                            { t.t(&format!("menu.{key}")) }<Icon name={IconName::Chevron} />
                                        </button>
                                        <ul class="sub-menu">
                                            { for children.iter().map(|c| html! { <li key={c.key}><Link to={c.route}>{ t.t(&format!("menu.{}", c.key)) }</Link></li> }) }
                                        </ul>
                                    </li>
                                }
                            }
                            NavEntry::Page(pg) => html! {
                                <li key={pg.key} class="nav-item"><Link class="nav-link" to={pg.route}>{ t.t(&format!("menu.{}", pg.key)) }</Link></li>
                            },
                        }) }
                    </ul>
                    <LanguageSwitcher />
                    <form class="nav-search" role="search" onsubmit={search}>
                        <input type="search" name="q" placeholder={t.t("app.search")} aria-label={t.t("app.search")} />
                        <button type="submit" aria-label={t.t("app.search")}><Icon name={IconName::Search} /></button>
                    </form>
                </nav>
            </div>
        </header>
    }
}

/// A DOM event listener that is removed when dropped.
pub struct Listener {
    target: web_sys::EventTarget,
    kind: &'static str,
    closure: wasm_bindgen::closure::Closure<dyn FnMut(Event)>,
}

impl Drop for Listener {
    fn drop(&mut self) {
        let _ = self.target.remove_event_listener_with_callback(self.kind, self.closure.as_ref().unchecked_ref());
    }
}

/// Adds `f` as a listener for `kind` on `target`; keep the returned value alive as long as you need it.
pub fn gloo_listener(target: &web_sys::EventTarget, kind: &'static str, mut f: impl FnMut(&Event) + 'static) -> Listener {
    let closure = wasm_bindgen::closure::Closure::<dyn FnMut(Event)>::new(move |e: Event| f(&e));
    let _ = target.add_event_listener_with_callback(kind, closure.as_ref().unchecked_ref());
    Listener { target: target.clone(), kind, closure }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::stores::language::Language;
    use crate::test_util::{count, render_with};
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    async fn menu_has_groups_pages_and_marks_the_active_page_and_group() {
        let s = render_with(html! { <TopMenu /> }, "/forms", Language::Nb).await;
        assert_eq!(count(&s, r#"class="nav-item has-sub""#), 3);
        assert!(s.contains(r#"href="/forms" aria-current="page""#), "{s}");
        assert_eq!(count(&s, r#"aria-current="page""#), 2, "the page and its group");
        assert!(s.contains("Skjema"), "bokmål labels");
    }

    #[wasm_bindgen_test]
    async fn labels_follow_the_language() {
        let s = render_with(html! { <TopMenu /> }, "/", Language::En).await;
        assert!(s.contains("Components") && s.contains(r#"value="en" selected"#), "{s}");
    }
}

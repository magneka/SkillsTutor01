//! WAI-ARIA tabs: arrow keys, Home/End, disabled tabs are skipped.
use crate::components::use_uid;
use wasm_bindgen::JsCast;
use yew::prelude::*;

#[derive(Clone, PartialEq, Debug)]
pub struct TabItem {
    pub id: &'static str,
    pub label: String,
    pub content: Option<Html>,
    pub disabled: bool,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum TabsVariant {
    #[default]
    Underline,
    Bordered,
    Pills,
    Filled,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum TabsColor {
    #[default]
    Default,
    Primary,
    Accent,
}

#[derive(Properties, PartialEq)]
pub struct TabsProps {
    pub items: Vec<TabItem>,
    pub label: AttrValue,
    #[prop_or_default]
    pub variant: TabsVariant,
    #[prop_or_default]
    pub color: TabsColor,
    #[prop_or_default]
    pub default_tab: Option<&'static str>,
    #[prop_or_default]
    pub on_change: Callback<&'static str>,
}

/// The tab to select after a key press (None = key not handled).
pub fn next_tab(enabled: &[&'static str], active: &str, key: &str) -> Option<&'static str> {
    if enabled.is_empty() {
        return None;
    }
    let i = enabled.iter().position(|x| *x == active).unwrap_or(0) as isize;
    let n = enabled.len() as isize;
    match key {
        "ArrowRight" | "ArrowDown" => Some(enabled[((i + 1).rem_euclid(n)) as usize]),
        "ArrowLeft" | "ArrowUp" => Some(enabled[((i - 1).rem_euclid(n)) as usize]),
        "Home" => Some(enabled[0]),
        "End" => Some(enabled[enabled.len() - 1]),
        _ => None,
    }
}

#[function_component]
pub fn Tabs(p: &TabsProps) -> Html {
    let uid = use_uid("tabs");
    let first = p.default_tab.or_else(|| p.items.iter().find(|i| !i.disabled).map(|i| i.id)).unwrap_or("");
    let active = use_state(|| first);
    let enabled: Vec<&'static str> = p.items.iter().filter(|i| !i.disabled).map(|i| i.id).collect();

    let select = {
        let (active, on_change, uid) = (active.clone(), p.on_change.clone(), uid.clone());
        Callback::from(move |id: &'static str| {
            active.set(id);
            on_change.emit(id);
            if let Some(el) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.get_element_by_id(&format!("{uid}-t-{id}"))) {
                let _ = el.unchecked_into::<web_sys::HtmlElement>().focus();
            }
        })
    };
    let onkeydown = {
        let (select, active) = (select.clone(), active.clone());
        Callback::from(move |e: KeyboardEvent| {
            if let Some(id) = next_tab(&enabled, *active, &e.key()) {
                e.prevent_default();
                select.emit(id);
            }
        })
    };
    let class = classes!(
        "tabs",
        match p.variant {
            TabsVariant::Underline => None,
            TabsVariant::Bordered => Some("tabs-bordered"),
            TabsVariant::Pills => Some("tabs-pills"),
            TabsVariant::Filled => Some("tabs-filled"),
        },
        match p.color {
            TabsColor::Default => None,
            TabsColor::Primary => Some("tabs-primary"),
            TabsColor::Accent => Some("tabs-accent"),
        }
    );
    html! {
        <div {class}>
            <div class="tab-list" role="tablist" tabindex="-1" aria-label={p.label.clone()} {onkeydown}>
                { for p.items.iter().map(|tab| {
                    let id = tab.id;
                    let selected = *active == id;
                    let onclick = { let (select, disabled) = (select.clone(), tab.disabled); Callback::from(move |_| if !disabled { select.emit(id) }) };
                    html! {
                        <button key={id} type="button" role="tab" class="tab" id={format!("{uid}-t-{id}")} aria-controls={format!("{uid}-p-{id}")}
                            aria-selected={selected.to_string()} aria-disabled={tab.disabled.then_some("true")} tabindex={if selected { "0" } else { "-1" }} {onclick}>
                            { tab.label.clone() }
                        </button>
                    }
                }) }
            </div>
            { for p.items.iter().map(|tab| {
                let selected = *active == tab.id;
                html! {
                    <div key={tab.id} class="tab-panel" role="tabpanel" id={format!("{uid}-p-{}", tab.id)} aria-labelledby={format!("{uid}-t-{}", tab.id)} hidden={!selected}>
                        if selected { if let Some(c) = &tab.content { { c.clone() } } }
                    </div>
                }
            }) }
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::{count, render};
    use wasm_bindgen_test::wasm_bindgen_test;

    fn items() -> Vec<TabItem> {
        vec![
            TabItem { id: "a", label: "A".into(), content: Some(html! { <p>{"Innhold A"}</p> }), disabled: false },
            TabItem { id: "b", label: "B".into(), content: Some(html! { <p>{"Innhold B"}</p> }), disabled: false },
            TabItem { id: "c", label: "C".into(), content: None, disabled: true },
        ]
    }

    #[wasm_bindgen_test]
    fn keyboard_moves_between_enabled_tabs_and_wraps() {
        let en = ["a", "b"];
        assert_eq!(next_tab(&en, "a", "ArrowRight"), Some("b"));
        assert_eq!(next_tab(&en, "b", "ArrowRight"), Some("a"));
        assert_eq!(next_tab(&en, "a", "ArrowLeft"), Some("b"));
        assert_eq!(next_tab(&en, "b", "Home"), Some("a"));
        assert_eq!(next_tab(&en, "a", "End"), Some("b"));
        assert_eq!(next_tab(&en, "a", "x"), None);
    }

    #[wasm_bindgen_test]
    async fn aria_roles_selection_and_disabled_tabs() {
        let s = render(html! { <Tabs label="Faner" items={items()} variant={TabsVariant::Pills} color={TabsColor::Accent} /> }).await;
        assert!(s.contains(r#"class="tabs tabs-pills tabs-accent""#) && s.contains(r#"role="tablist""#));
        assert_eq!(count(&s, r#"role="tab""#), 3);
        assert_eq!(count(&s, r#"aria-selected="true""#), 1);
        assert!(s.contains(r#"aria-disabled="true""#) && s.contains("Innhold A") && !s.contains("Innhold B"));
        let s = render(html! { <Tabs label="Faner" items={items()} default_tab="b" /> }).await;
        assert!(s.contains("Innhold B") && !s.contains("Innhold A"));
    }
}

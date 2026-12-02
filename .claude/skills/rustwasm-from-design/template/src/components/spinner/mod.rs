//! Spinners and the full-page loading overlay.
use crate::stores::ui::use_ui;
use yew::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum SpinnerSize {
    Sm,
    #[default]
    Md,
    Lg,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum SpinnerColor {
    #[default]
    Primary,
    Accent,
    Secondary,
}

#[derive(Properties, PartialEq)]
pub struct SpinnerProps {
    #[prop_or_default]
    pub size: SpinnerSize,
    #[prop_or_default]
    pub color: SpinnerColor,
    /// Three bouncing dots instead of a ring.
    #[prop_or_default]
    pub dots: bool,
    #[prop_or(AttrValue::Static("Loading"))]
    pub label: AttrValue,
}

#[function_component]
pub fn Spinner(p: &SpinnerProps) -> Html {
    if p.dots {
        return html! { <span class="dots" role="status" aria-label={p.label.clone()}><i></i><i></i><i></i></span> };
    }
    let class = classes!(
        "spinner",
        match p.size {
            SpinnerSize::Sm => Some("spinner-sm"),
            SpinnerSize::Md => None,
            SpinnerSize::Lg => Some("spinner-lg"),
        },
        match p.color {
            SpinnerColor::Primary => None,
            SpinnerColor::Accent => Some("spinner-accent"),
            SpinnerColor::Secondary => Some("spinner-secondary"),
        }
    );
    html! { <span {class} role="status" aria-label={p.label.clone()}></span> }
}

#[derive(Properties, PartialEq)]
pub struct LoadingOverlayProps {
    #[prop_or(AttrValue::Static("page"))]
    pub page_id: AttrValue,
}

/// Full-page overlay driven by the ui store; makes the page inert while visible.
#[function_component]
pub fn LoadingOverlay(p: &LoadingOverlayProps) -> Html {
    let ui = use_ui();
    let visible = ui.overlay.visible;
    use_effect_with((visible, p.page_id.clone()), |(visible, id)| {
        if let Some(page) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.get_element_by_id(id)) {
            if *visible {
                let _ = page.set_attribute("inert", "");
                let _ = page.set_attribute("aria-busy", "true");
            } else {
                let _ = page.remove_attribute("inert");
                let _ = page.remove_attribute("aria-busy");
            }
        }
    });
    html! {
        <div class={classes!("overlay", visible.then_some("show"))} role="alert" aria-live="assertive" aria-hidden={(!visible).to_string()}>
            if visible {
                <Spinner size={SpinnerSize::Lg} label={ui.overlay.text.clone()} />
                <span class="overlay-text">{ ui.overlay.text.clone() }</span>
            }
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::render;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    async fn spinner_sizes_colours_and_dots() {
        let s = render(html! { <Spinner size={SpinnerSize::Lg} color={SpinnerColor::Accent} label="Laster" /> }).await;
        assert!(s.contains(r#"class="spinner spinner-lg spinner-accent""#) && s.contains(r#"aria-label="Laster""#), "{s}");
        let s = render(html! { <Spinner dots=true /> }).await;
        assert!(s.contains(r#"class="dots""#) && s.matches("<i>").count() == 3);
    }

    #[wasm_bindgen_test]
    async fn overlay_is_hidden_until_shown() {
        let s = render(html! { <LoadingOverlay /> }).await;
        assert!(s.contains(r#"class="overlay""#) && s.contains(r#"aria-hidden="true""#) && !s.contains("spinner"));
    }
}

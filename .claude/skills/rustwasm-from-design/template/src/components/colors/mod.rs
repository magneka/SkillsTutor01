//! Colour swatches, 50–900 scale strips and site-surface samples.
use crate::theme::color::STEPS;
use wasm_bindgen::JsCast;
use yew::prelude::*;

#[derive(Properties, PartialEq)]
pub struct SwatchProps {
    /// CSS variable name without `--`.
    pub token: AttrValue,
    pub label: AttrValue,
}

/// Live swatch of a token (reads the current CSS variable, so config edits show up).
#[function_component]
pub fn Swatch(p: &SwatchProps) -> Html {
    let value = use_state(String::new);
    {
        let value = value.clone();
        use_effect_with(p.token.clone(), move |token| {
            let v = web_sys::window()
                .and_then(|w| {
                    let el = w.document()?.document_element()?;
                    w.get_computed_style(el.unchecked_ref()).ok().flatten()
                })
                .and_then(|s| s.get_property_value(&format!("--{token}")).ok())
                .unwrap_or_default();
            value.set(v.trim().to_uppercase());
        });
    }
    let token = &p.token;
    html! {
        <div class="swatch">
            <div class="swatch-chip" style={format!("background:var(--{token});color:var(--{token}-fg, inherit)")}>{"Aa"}</div>
            <div class="swatch-meta"><b>{ p.label.clone() }</b><code>{ format!("--{token}") }</code><br /><code>{ (*value).clone() }</code></div>
        </div>
    }
}

#[derive(Properties, PartialEq)]
pub struct ScaleStripProps {
    pub name: AttrValue,
}

#[function_component]
pub fn ScaleStrip(p: &ScaleStripProps) -> Html {
    let n = &p.name;
    html! {
        <div class="scale-strip" role="img" aria-label={format!("{n} 50–900")}>
            { for STEPS.iter().map(|s| {
                let fg = if *s < 500 { format!("var(--{n}-900)") } else { "#fff".to_string() };
                html! { <span key={*s} style={format!("background:var(--{n}-{s});color:{fg}")}>{ s }</span> }
            }) }
        </div>
    }
}

#[derive(Properties, PartialEq)]
pub struct SurfaceSwatchProps {
    pub class_name: AttrValue,
    pub label: AttrValue,
    pub kind: AttrValue,
    pub bg: AttrValue,
    pub fg: AttrValue,
}

#[function_component]
pub fn SurfaceSwatch(p: &SurfaceSwatchProps) -> Html {
    html! {
        <div class={classes!("surface-swatch", p.class_name.to_string())}>
            <b>{ p.label.clone() }</b>
            <span><code>{ format!(".{}", p.class_name) }</code>{ format!(" · {}", p.kind) }<br /><code>{ format!("{} / {}", p.bg, p.fg) }</code></span>
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::{count, render};
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    async fn swatch_scale_and_surface() {
        let s = render(html! { <Swatch token="primary" label="Primær" /> }).await;
        assert!(s.contains("var(--primary)") && s.contains("--primary") && s.contains("Primær"));
        let s = render(html! { <ScaleStrip name="accent" /> }).await;
        assert_eq!(count(&s, "<span"), 10);
        assert!(s.contains("var(--accent-50)") && s.contains("var(--accent-900)"));
        let s = render(html! { <SurfaceSwatch class_name="surface-1" label="Hero" kind="band" bg="#000" fg="#fff" /> }).await;
        assert!(s.contains(r#"class="surface-swatch surface-1""#) && s.contains(".surface-1"));
    }
}

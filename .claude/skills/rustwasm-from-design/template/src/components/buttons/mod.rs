//! Buttons in every variant the design system defines. Styles: buttons.css (generated from the design system).
use crate::components::icon::{Icon, IconName};
use yew::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum Variant {
    #[default]
    Primary,
    Secondary,
    Accent,
    Success,
    Warning,
    Danger,
    Info,
}

impl Variant {
    pub const ALL: [Variant; 7] = [Variant::Primary, Variant::Secondary, Variant::Accent, Variant::Success, Variant::Warning, Variant::Danger, Variant::Info];
    pub fn name(self) -> &'static str {
        match self {
            Variant::Primary => "primary",
            Variant::Secondary => "secondary",
            Variant::Accent => "accent",
            Variant::Success => "success",
            Variant::Warning => "warning",
            Variant::Danger => "danger",
            Variant::Info => "info",
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum Appearance {
    #[default]
    Solid,
    Outline,
    Ghost,
    Link,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum Size {
    Sm,
    #[default]
    Md,
    Lg,
}

#[derive(Properties, PartialEq)]
pub struct ButtonProps {
    #[prop_or_default]
    pub variant: Variant,
    #[prop_or_default]
    pub appearance: Appearance,
    #[prop_or_default]
    pub size: Size,
    #[prop_or_default]
    pub icon: Option<IconName>,
    #[prop_or_default]
    pub icon_right: Option<IconName>,
    /// Icon-only button: give it an aria_label.
    #[prop_or_default]
    pub icon_only: bool,
    #[prop_or_default]
    pub loading: bool,
    #[prop_or_default]
    pub block: bool,
    #[prop_or_default]
    pub disabled: bool,
    /// Hover message (tooltip).
    #[prop_or_default]
    pub tooltip: Option<AttrValue>,
    #[prop_or_default]
    pub aria_label: Option<AttrValue>,
    #[prop_or_default]
    pub pressed: Option<bool>,
    /// button | submit | reset
    #[prop_or(AttrValue::Static("button"))]
    pub r#type: AttrValue,
    /// `data-dl` marker (used by the dual list's action buttons).
    #[prop_or_default]
    pub data_dl: Option<AttrValue>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub onclick: Callback<MouseEvent>,
    #[prop_or_default]
    pub children: Html,
}

#[function_component]
pub fn Button(p: &ButtonProps) -> Html {
    let class = classes!(
        "btn",
        (p.variant != Variant::Primary).then(|| format!("btn-{}", p.variant.name())),
        match p.appearance {
            Appearance::Solid => None,
            Appearance::Outline => Some("btn-outline"),
            Appearance::Ghost => Some("btn-ghost"),
            Appearance::Link => Some("btn-link"),
        },
        match p.size {
            Size::Md => None,
            Size::Sm => Some("btn-sm"),
            Size::Lg => Some("btn-lg"),
        },
        p.icon_only.then_some("btn-icon"),
        p.block.then_some("btn-block"),
        p.loading.then_some("is-loading"),
        p.class.clone()
    );
    html! {
        <button type={p.r#type.clone()} {class} data-tip={p.tooltip.clone()} aria-busy={p.loading.then_some("true")}
            aria-label={p.aria_label.clone()} aria-pressed={p.pressed.map(|x| if x { "true" } else { "false" })}
            data-dl={p.data_dl.clone()} disabled={p.disabled} onclick={p.onclick.clone()}>
            if let Some(i) = p.icon { <Icon name={i} /> }
            { p.children.clone() }
            if let Some(i) = p.icon_right { <Icon name={i} /> }
        </button>
    }
}

#[derive(Properties, PartialEq)]
pub struct ButtonGroupProps {
    pub label: AttrValue,
    #[prop_or_default]
    pub children: Html,
}

#[function_component]
pub fn ButtonGroup(p: &ButtonGroupProps) -> Html {
    html! { <div class="btn-group" role="group" aria-label={p.label.clone()}>{ p.children.clone() }</div> }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::render;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    async fn primary_solid_is_the_plain_btn() {
        let s = render(html! { <Button>{"Lagre"}</Button> }).await;
        assert!(s.contains(r#"class="btn""#) && s.contains(r#"type="button""#) && s.contains("Lagre"));
    }

    #[wasm_bindgen_test]
    async fn variants_appearance_size_and_states_become_classes() {
        let s = render(html! {
            <Button variant={Variant::Danger} appearance={Appearance::Outline} size={Size::Lg} block=true loading=true tooltip="Slett">{"x"}</Button>
        })
        .await;
        for c in ["btn-danger", "btn-outline", "btn-lg", "btn-block", "is-loading"] {
            assert!(s.contains(c), "{c} missing in {s}");
        }
        assert!(s.contains(r#"data-tip="Slett""#) && s.contains(r#"aria-busy="true""#));
    }

    #[wasm_bindgen_test]
    async fn icon_only_buttons_have_a_label_and_groups_a_role() {
        let s = render(html! { <ButtonGroup label="Visning"><Button icon_only=true icon={IconName::Edit} aria_label="Rediger" /></ButtonGroup> }).await;
        assert!(s.contains("btn-icon") && s.contains(r#"aria-label="Rediger""#) && s.contains(r##"#i-edit"##));
        assert!(s.contains(r#"role="group""#) && s.contains(r#"aria-label="Visning""#));
    }
}

//! Panels, alerts, jumbotrons and the toast stack, in the design system's own styles.
use crate::components::icon::{Icon, IconName};
use crate::i18n::use_common;
use crate::stores::ui::{use_ui, ToastType, UiAction};
use yew::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum PanelVariant {
    #[default]
    Default,
    Primary,
    Secondary,
    Accent,
    Extra,
    Soft,
    SoftAccent,
    Edge,
    Dashed,
    Dark,
    Thick,
}

impl PanelVariant {
    pub fn name(self) -> &'static str {
        match self {
            PanelVariant::Default => "default",
            PanelVariant::Primary => "primary",
            PanelVariant::Secondary => "secondary",
            PanelVariant::Accent => "accent",
            PanelVariant::Extra => "extra",
            PanelVariant::Soft => "soft",
            PanelVariant::SoftAccent => "soft-accent",
            PanelVariant::Edge => "edge",
            PanelVariant::Dashed => "dashed",
            PanelVariant::Dark => "dark",
            PanelVariant::Thick => "thick",
        }
    }
}

#[derive(Properties, PartialEq)]
pub struct PanelProps {
    #[prop_or_default]
    pub variant: PanelVariant,
    /// Use one of the site's own surfaces (.surface-N from the design system).
    #[prop_or_default]
    pub surface: Option<usize>,
    #[prop_or_default]
    pub title: Option<AttrValue>,
    #[prop_or_default]
    pub icon: Option<IconName>,
    #[prop_or_default]
    pub footer: Option<Html>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub children: Html,
}

#[function_component]
pub fn Panel(p: &PanelProps) -> Html {
    let class = classes!("panel", (p.variant != PanelVariant::Default).then(|| format!("panel-{}", p.variant.name())), p.surface.map(|n| format!("surface-{n}")), p.class.clone());
    html! {
        <section {class}>
            if let Some(title) = &p.title {
                <div class="panel-header">if let Some(i) = p.icon { <Icon name={i} /> }{ title.clone() }</div>
            }
            <div class="panel-body">{ p.children.clone() }</div>
            if let Some(f) = &p.footer { <div class="panel-footer">{ f.clone() }</div> }
        </section>
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum AlertType {
    #[default]
    Info,
    Success,
    Warning,
    Danger,
    Primary,
}

impl AlertType {
    fn name(self) -> &'static str {
        match self {
            AlertType::Info => "info",
            AlertType::Success => "success",
            AlertType::Warning => "warning",
            AlertType::Danger => "danger",
            AlertType::Primary => "primary",
        }
    }
    fn icon(self) -> IconName {
        match self {
            AlertType::Info => IconName::Info,
            AlertType::Success => IconName::Check,
            AlertType::Warning | AlertType::Danger => IconName::Alert,
            AlertType::Primary => IconName::Bell,
        }
    }
}

#[derive(Properties, PartialEq)]
pub struct AlertProps {
    #[prop_or_default]
    pub r#type: AlertType,
    #[prop_or_default]
    pub title: Option<AttrValue>,
    #[prop_or_default]
    pub dismissible: bool,
    #[prop_or_default]
    pub on_dismiss: Callback<()>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub children: Html,
}

#[function_component]
pub fn Alert(p: &AlertProps) -> Html {
    let t = use_common();
    let open = use_state(|| true);
    if !*open {
        return html! {};
    }
    let dismiss = {
        let (open, cb) = (open.clone(), p.on_dismiss.clone());
        Callback::from(move |_| {
            open.set(false);
            cb.emit(());
        })
    };
    let has_body = p.children != Html::default();
    html! {
        <div class={classes!("alert", format!("alert-{}", p.r#type.name()), p.class.clone())} role={if p.r#type == AlertType::Danger { "alert" } else { "status" }}>
            <Icon name={p.r#type.icon()} />
            <div>
                if let Some(title) = &p.title { <span class="alert-title">{ title.clone() }</span> }
                if has_body { <p>{ p.children.clone() }</p> }
            </div>
            if p.dismissible {
                <button type="button" class="alert-close" aria-label={t.t("actions.dismiss")} onclick={dismiss}><Icon name={IconName::X} /></button>
            }
        </div>
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum JumbotronVariant {
    #[default]
    Primary,
    Secondary,
    Accent,
    Soft,
    Outline,
    Gradient,
}

impl JumbotronVariant {
    fn name(self) -> &'static str {
        match self {
            JumbotronVariant::Primary => "primary",
            JumbotronVariant::Secondary => "secondary",
            JumbotronVariant::Accent => "accent",
            JumbotronVariant::Soft => "soft",
            JumbotronVariant::Outline => "outline",
            JumbotronVariant::Gradient => "gradient",
        }
    }
}

#[derive(Properties, PartialEq)]
pub struct JumbotronProps {
    #[prop_or_default]
    pub variant: JumbotronVariant,
    #[prop_or_default]
    pub small: bool,
    /// Full page width (the hero).
    #[prop_or_default]
    pub full: bool,
    #[prop_or_default]
    pub surface: Option<usize>,
    pub title: AttrValue,
    #[prop_or_default]
    pub eyebrow: Option<AttrValue>,
    #[prop_or_default]
    pub actions: Option<Html>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub children: Html,
}

#[function_component]
pub fn Jumbotron(p: &JumbotronProps) -> Html {
    let class = classes!(
        "jumbotron",
        (p.variant != JumbotronVariant::Primary).then(|| format!("jumbotron-{}", p.variant.name())),
        p.small.then_some("jumbotron-sm"),
        p.full.then_some("jumbotron-full"),
        p.surface.map(|n| format!("surface-{n}")),
        p.class.clone()
    );
    let has_body = p.children != Html::default();
    let body = html! {
        <>
            if let Some(e) = &p.eyebrow { <p class="eyebrow">{ e.clone() }</p> }
            if p.full { <h1>{ p.title.clone() }</h1> } else { <h2>{ p.title.clone() }</h2> }
            if has_body { <p>{ p.children.clone() }</p> }
            if let Some(a) = &p.actions { <div class="demo-row mt-4">{ a.clone() }</div> }
        </>
    };
    html! {
        <section {class}>
            if p.full { <div class="container-xl">{ body }</div> } else { { body } }
        </section>
    }
}

/// Toast stack in the design system's own `.toast` styles. Show one with `use_toast().success("…")`.
#[function_component]
pub fn Toaster() -> Html {
    let ui = use_ui();
    let t = use_common();
    html! {
        <div class="toast-stack" role="status" aria-live="polite">
            { for ui.toasts.iter().map(|item| {
                let id = item.id;
                let close = { let ui = ui.clone(); Callback::from(move |_| ui.dispatch(UiAction::Dismiss(id))) };
                let icon = match item.kind { ToastType::Danger => IconName::Alert, ToastType::Success => IconName::Check, _ => IconName::Bell };
                html! {
                    <div key={id} class={classes!("toast", item.kind.class())}>
                        <Icon name={icon} />
                        <div style="flex:1">{ item.text.clone() }</div>
                        <button type="button" class="alert-close" aria-label={t.t("actions.close")} onclick={close}><Icon name={IconName::X} /></button>
                    </div>
                }
            }) }
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::render;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    async fn panel_variants_surfaces_header_and_footer() {
        let s = render(html! { <Panel variant={PanelVariant::SoftAccent} surface={2} title="Profil" icon={IconName::User} footer={html!{"Bunn"}}>{"Innhold"}</Panel> }).await;
        assert!(s.contains(r#"class="panel panel-soft-accent surface-2""#), "{s}");
        assert!(s.contains("panel-header") && s.contains("#i-user") && s.contains(r#"<div class="panel-footer">Bunn</div>"#));
    }

    #[wasm_bindgen_test]
    async fn alerts_have_roles_and_a_translated_dismiss_button() {
        let s = render(html! { <Alert r#type={AlertType::Danger} title="Feil" dismissible=true>{"Noe gikk galt"}</Alert> }).await;
        assert!(s.contains(r#"role="alert""#) && s.contains("alert-danger") && s.contains("alert-close") && s.contains("Noe gikk galt"));
        let s = render(html! { <Alert>{"Til info"}</Alert> }).await;
        assert!(s.contains(r#"role="status""#) && !s.contains("alert-close"));
    }

    #[wasm_bindgen_test]
    async fn jumbotron_full_uses_h1_in_a_container() {
        let s = render(html! { <Jumbotron full=true variant={JumbotronVariant::Soft} title="Hei" eyebrow="Design" /> }).await;
        assert!(s.contains("jumbotron jumbotron-soft jumbotron-full") && s.contains("<h1>Hei</h1>") && s.contains("container-xl"), "{s}");
        let s = render(html! { <Jumbotron small=true title="Liten" /> }).await;
        assert!(s.contains("jumbotron-sm") && s.contains("<h2>Liten</h2>"));
    }

    #[wasm_bindgen_test]
    async fn toaster_starts_empty() {
        let s = render(html! { <Toaster /> }).await;
        assert!(s.contains("toast-stack") && !s.contains(r#"class="toast""#) && !s.contains("toast-success"));
    }
}

//! Modal dialogs on the native `<dialog>`: focus trap, Esc to close, focus returns to the opener.
use crate::components::buttons::{Appearance, Button, Variant};
use crate::components::icon::{Icon, IconName};
use crate::i18n::use_common;
use web_sys::HtmlDialogElement;
use yew::prelude::*;

/// Opens/closes a `<dialog>` as a modal when `open` changes.
#[hook]
pub fn use_dialog(open: bool) -> NodeRef {
    let dialog = use_node_ref();
    {
        let dialog = dialog.clone();
        use_effect_with(open, move |open| {
            if let Some(d) = dialog.cast::<HtmlDialogElement>() {
                if *open && !d.open() {
                    let _ = d.show_modal();
                } else if !*open && d.open() {
                    d.close();
                }
            }
        });
    }
    dialog
}

#[derive(Properties, PartialEq)]
pub struct ModalProps {
    pub open: bool,
    pub title: AttrValue,
    pub on_close: Callback<()>,
    #[prop_or_default]
    pub large: bool,
    #[prop_or_default]
    pub footer: Option<Html>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub children: Html,
}

#[function_component]
pub fn Modal(p: &ModalProps) -> Html {
    let t = use_common();
    let dialog = use_dialog(p.open);
    let oncancel = {
        let cb = p.on_close.clone();
        Callback::from(move |e: Event| {
            e.prevent_default();
            cb.emit(());
        })
    };
    // a click on the backdrop (the dialog itself, not its content) closes it
    let onclick = {
        let (cb, dialog) = (p.on_close.clone(), dialog.clone());
        Callback::from(move |e: MouseEvent| {
            let on_backdrop = e.target().zip(dialog.get()).is_some_and(|(t, d)| AsRef::<wasm_bindgen::JsValue>::as_ref(&t) == AsRef::<wasm_bindgen::JsValue>::as_ref(&d));
            if on_backdrop {
                cb.emit(());
            }
        })
    };
    let close = p.on_close.reform(|_| ());
    html! {
        <dialog ref={dialog} class={classes!("modal", p.large.then_some("modal-lg"), p.class.clone())} aria-label={p.title.clone()} {oncancel} {onclick}>
            <div class="modal-header">
                <h2>{ p.title.clone() }</h2>
                <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label={t.t("actions.close")} onclick={close}><Icon name={IconName::X} /></button>
            </div>
            <div class="modal-body">{ p.children.clone() }</div>
            if let Some(f) = &p.footer { <div class="modal-footer">{ f.clone() }</div> }
        </dialog>
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum DialogKind {
    #[default]
    Primary,
    Info,
    Danger,
}

#[derive(Properties, PartialEq)]
pub struct ConfirmDialogProps {
    pub open: bool,
    pub title: AttrValue,
    pub message: AttrValue,
    #[prop_or_default]
    pub kind: DialogKind,
    #[prop_or(IconName::Info)]
    pub icon: IconName,
    #[prop_or_default]
    pub confirm_label: Option<AttrValue>,
    #[prop_or_default]
    pub cancel_label: Option<AttrValue>,
    /// Alert style: only one button.
    #[prop_or_default]
    pub alert: bool,
    pub on_confirm: Callback<()>,
    pub on_cancel: Callback<()>,
}

/// OK/Cancel, confirm and alert dialogs.
#[function_component]
pub fn ConfirmDialog(p: &ConfirmDialogProps) -> Html {
    let t = use_common();
    let (variant, kind) = match p.kind {
        DialogKind::Danger => (Variant::Danger, "danger"),
        DialogKind::Info => (Variant::Info, "info"),
        DialogKind::Primary => (Variant::Primary, "primary"),
    };
    let footer = html! {
        <>
            if !p.alert {
                <Button appearance={Appearance::Outline} onclick={p.on_cancel.reform(|_| ())}>{ p.cancel_label.clone().unwrap_or_else(|| t.t("actions.cancel").into()) }</Button>
            }
            <Button {variant} onclick={p.on_confirm.reform(|_| ())}>{ p.confirm_label.clone().unwrap_or_else(|| t.t("actions.ok").into()) }</Button>
        </>
    };
    html! {
        <Modal open={p.open} title={p.title.clone()} on_close={p.on_cancel.clone()} footer={footer}>
            <div class={classes!("modal-icon", kind)}><Icon name={p.icon} /></div>
            <p>{ p.message.clone() }</p>
        </Modal>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::{count, render};
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    async fn modal_is_a_labelled_dialog_with_close_button() {
        let s = render(html! { <Modal open=false title="Inviter" large=true on_close={Callback::noop()} footer={html!{"F"}}>{"Body"}</Modal> }).await;
        assert!(s.contains("<dialog") && s.contains("modal modal-lg") && s.contains(r#"aria-label="Inviter""#));
        assert!(s.contains(r#"aria-label="Lukk""#) && s.contains(r#"<div class="modal-footer">F</div>"#), "{s}");
    }

    #[wasm_bindgen_test]
    async fn confirm_has_two_buttons_and_alert_one() {
        let s =
            render(html! { <ConfirmDialog open=false title="Slette?" message="Sikker?" kind={DialogKind::Danger} on_confirm={Callback::noop()} on_cancel={Callback::noop()} /> })
                .await;
        assert_eq!(count(&s, r#"class="btn"#), 3, "close + cancel + confirm: {s}");
        assert!(s.contains("btn-danger") && s.contains("modal-icon danger"));
        let s = render(html! { <ConfirmDialog open=false alert=true title="OBS" message="!" on_confirm={Callback::noop()} on_cancel={Callback::noop()} /> }).await;
        assert_eq!(count(&s, r#"class="btn"#), 2, "close + ok");
    }
}

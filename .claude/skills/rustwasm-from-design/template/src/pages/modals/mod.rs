mod logic;

use logic::DialogKind;

use crate::components::buttons::{Appearance, Button, Variant};
use crate::components::forms::{FormAlert, SelectField, SelectOption, TextField};
use crate::components::grid::{Col, Row};
use crate::components::icon::IconName;
use crate::components::modal::{ConfirmDialog, DialogKind as Kind, Modal};
use crate::forms::use_form;
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use crate::stores::forms::FieldValue;
use crate::stores::ui::use_toast;
use yew::prelude::*;

#[function_component]
pub fn ModalsPage() -> Html {
    let t = use_t("modals", &logic::TEXT);
    let toast = use_toast();
    let open = use_state(|| None::<DialogKind>);
    let form = use_form("invite", logic::initial, logic::validate);

    let set_open = |k: DialogKind| {
        let open = open.clone();
        Callback::from(move |_| open.set(Some(k)))
    };
    let close = |result: &'static str| {
        let (open, toast, t) = (open.clone(), toast.clone(), t.clone());
        Callback::from(move |_| {
            open.set(None);
            toast.info(t.f("closed", &[("r", &result)]));
        })
    };
    let cancel_form = {
        let (open, toast, t, form) = (open.clone(), toast.clone(), t.clone(), form.clone());
        Callback::from(move |_: ()| {
            form.cancel();
            open.set(None);
            toast.info(t.t("common:form.cancelled"));
        })
    };
    let onsubmit = {
        let (open, toast, t, form) = (open.clone(), toast.clone(), t.clone(), form.clone());
        Callback::from(move |e: SubmitEvent| {
            e.prevent_default();
            if !form.is_valid() {
                form.touch_all();
                return;
            }
            form.save();
            open.set(None);
            toast.success(t.t("common:form.saved"));
        })
    };
    let reset = {
        let f = form.clone();
        Callback::from(move |_| f.reset())
    };
    let is = |k: DialogKind| *open == Some(k);
    let err = |k: &str| form.error_text(k, &t);
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <Demo row=true>
                <Button onclick={set_open(DialogKind::OkCancel)}>{ t.t("okcancel") }</Button>
                <Button variant={Variant::Danger} onclick={set_open(DialogKind::Confirm)}>{ t.t("confirm") }</Button>
                <Button variant={Variant::Info} onclick={set_open(DialogKind::Alert)}>{ t.t("alert") }</Button>
                <Button appearance={Appearance::Outline} onclick={set_open(DialogKind::Form)}>{ t.t("form") }</Button>
            </Demo>
            <ConfirmDialog open={is(DialogKind::OkCancel)} title={t.t("saveT")} message={t.t("saveM")} on_confirm={close("ok")} on_cancel={close("cancel")} />
            <ConfirmDialog open={is(DialogKind::Confirm)} kind={Kind::Danger} icon={IconName::Trash} title={t.t("deleteT")} message={t.t("deleteM")}
                confirm_label={t.t("common:actions.delete")} on_confirm={close("delete")} on_cancel={close("cancel")} />
            <ConfirmDialog open={is(DialogKind::Alert)} alert=true kind={Kind::Info} icon={IconName::Alert} title={t.t("alertT")} message={t.t("alertM")}
                on_confirm={close("ok")} on_cancel={close("escape")} />
            <Modal open={is(DialogKind::Form)} large=true title={t.t("inviteT")} on_close={cancel_form.clone()}>
                <form novalidate=true {onsubmit}>
                    <FormAlert count={form.error_count()} />
                    <Row>
                        <Col xs={12} md={6}><TextField label={t.t("name")} required=true help={t.t("nameH")} error={err("name")} value={form.text("name")} on_change={form.on::<String>("name")} /></Col>
                        <Col xs={12} md={6}><TextField label={t.t("email")} r#type="email" required=true help={t.t("emailH")} error={err("email")} value={form.text("email")} on_change={form.on::<String>("email")} /></Col>
                        <Col xs={12}>
                            <SelectField label={t.t("role")} required=true placeholder={t.t("choose")} help={t.t("roleH")} error={err("role")} value={FieldValue::Text(form.text("role"))}
                                on_change={form.on::<FieldValue>("role")} options={logic::ROLES.iter().map(|r| SelectOption::new(*r, t.t(&format!("r.{r}")))).collect::<Vec<_>>()} />
                        </Col>
                    </Row>
                    <div class="modal-footer" style="margin:0 calc(-1 * var(--space-5)) calc(-1 * var(--space-5))">
                        <Button appearance={Appearance::Ghost} onclick={cancel_form.reform(|_| ())}>{ t.t("common:actions.cancel") }</Button>
                        <Button appearance={Appearance::Outline} onclick={reset}>{ t.t("common:actions.reset") }</Button>
                        <Button r#type="submit" disabled={!form.is_valid()}>{ t.t("common:actions.save") }</Button>
                    </div>
                </form>
            </Modal>
        </PageShell>
    }
}

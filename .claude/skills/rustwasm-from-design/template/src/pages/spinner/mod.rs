mod logic;

use crate::components::buttons::{Appearance, Button};
use crate::components::spinner::{Spinner, SpinnerColor, SpinnerSize};
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use crate::stores::ui::{use_toast, use_ui, UiAction};
use gloo_timers::callback::Timeout;
use yew::prelude::*;

#[function_component]
pub fn SpinnerPage() -> Html {
    let t = use_t("spinner", &logic::TEXT);
    let ui = use_ui();
    let toast = use_toast();
    let busy = use_state(|| false);
    let l = t.t("common:loading");
    let overlay = {
        let (ui, toast, t) = (ui.dispatcher(), toast.clone(), t.clone());
        Callback::from(move |_| {
            ui.dispatch(UiAction::ShowOverlay(t.t("overlayText")));
            let (ui, toast, done) = (ui.clone(), toast.clone(), t.t("done"));
            Timeout::new(logic::OVERLAY_MS, move || {
                ui.dispatch(UiAction::HideOverlay);
                toast.success(done);
            })
            .forget();
        })
    };
    let button_load = {
        let busy = busy.clone();
        Callback::from(move |_| {
            busy.set(true);
            let b = busy.clone();
            Timeout::new(logic::BUSY_MS, move || b.set(false)).forget();
        })
    };
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <Demo title={t.t("inline")} row=true>
                <Spinner size={SpinnerSize::Sm} label={l.clone()} />
                <Spinner label={l.clone()} />
                <Spinner size={SpinnerSize::Lg} label={l.clone()} />
                <Spinner color={SpinnerColor::Accent} label={l.clone()} />
                <Spinner color={SpinnerColor::Secondary} label={l.clone()} />
                <Spinner dots=true label={l.clone()} />
            </Demo>
            <Demo row=true>
                <Button onclick={overlay}>{ t.t("overlay") }</Button>
                <Button appearance={Appearance::Outline} loading={*busy} onclick={button_load}>{ t.t("button") }</Button>
            </Demo>
        </PageShell>
    }
}

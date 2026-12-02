mod logic;

use crate::components::buttons::{Appearance, Button, ButtonGroup, Size, Variant};
use crate::components::icon::IconName;
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use gloo_timers::callback::Timeout;
use yew::prelude::*;

#[function_component]
pub fn ButtonsPage() -> Html {
    let t = use_t("buttons", &logic::TEXT);
    let loading = use_state(|| false);
    let view = use_state(|| "week");
    let fake_save = {
        let loading = loading.clone();
        Callback::from(move |_| {
            loading.set(true);
            let l = loading.clone();
            Timeout::new(logic::FAKE_SAVE_MS, move || l.set(false)).forget();
        })
    };
    let ol = t.t("outlineL");
    let del = t.t("common:actions.delete");
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <Demo title={t.t("variants")} row=true>
                { for logic::VARIANTS.iter().map(|v| html! { <Button key={v.name()} variant={*v} tooltip={t.f("tip", &[("name", &v.name())])}>{ v.name() }</Button> }) }
            </Demo>
            <Demo title={t.t("outline")} row=true>
                <Button appearance={Appearance::Outline} tooltip={ol.clone()}>{ ol.clone() }</Button>
                <Button appearance={Appearance::Outline} variant={Variant::Secondary} tooltip={format!("{ol} secondary")}>{ format!("{ol} secondary") }</Button>
                <Button appearance={Appearance::Outline} variant={Variant::Danger} tooltip={format!("{ol} danger")}>{ format!("{ol} danger") }</Button>
                <Button appearance={Appearance::Ghost} tooltip={t.t("ghost")}>{ t.t("ghost") }</Button>
                <Button appearance={Appearance::Link} tooltip={t.t("link")}>{ t.t("link") }</Button>
            </Demo>
            <Demo title={t.t("sizes")} row=true>
                <Button size={Size::Sm} tooltip={t.t("small")}>{ t.t("small") }</Button>
                <Button tooltip={t.t("default")}>{ t.t("default") }</Button>
                <Button size={Size::Lg} tooltip={t.t("large")}>{ t.t("large") }</Button>
                <Button icon={IconName::Plus} tooltip={t.t("new")}>{ t.t("new") }</Button>
                <Button appearance={Appearance::Outline} icon_right={IconName::Download} tooltip={t.t("download")}>{ t.t("download") }</Button>
                <Button icon_only=true icon={IconName::Edit} aria_label={t.t("edit")} tooltip={t.t("edit")} />
                <Button icon_only=true icon={IconName::Trash} appearance={Appearance::Outline} variant={Variant::Danger} aria_label={del.clone()} tooltip={del.clone()} />
                <Button icon_only=true icon={IconName::Heart} appearance={Appearance::Ghost} aria_label={t.t("fav")} tooltip={t.t("fav")} />
                <Button disabled=true>{ t.t("disabled") }</Button>
                <Button variant={Variant::Secondary} loading={*loading} onclick={fake_save} tooltip={t.t("loading")}>{ t.t("loading") }</Button>
            </Demo>
            <Demo title={t.t("group")}>
                <ButtonGroup label={t.t("view")}>
                    { for logic::VIEWS.iter().map(|v| {
                        let on = *view == *v;
                        let onclick = { let (view, v) = (view.clone(), *v); Callback::from(move |_| view.set(v)) };
                        html! { <Button key={*v} appearance={if on { Appearance::Solid } else { Appearance::Outline }} pressed={Some(on)} {onclick} tooltip={t.t(v)}>{ t.t(v) }</Button> }
                    }) }
                </ButtonGroup>
                <Button block=true class="mt-4" tooltip={t.t("full")}>{ t.t("full") }</Button>
            </Demo>
        </PageShell>
    }
}

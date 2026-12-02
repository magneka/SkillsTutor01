mod logic;

use crate::components::tabs::{Tabs, TabsColor, TabsVariant};
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use yew::prelude::*;

#[function_component]
pub fn TabsPage() -> Html {
    let t = use_t("tabs", &logic::TEXT);
    let items = logic::items(&t);
    let demo = |key: &str, variant: TabsVariant, color: TabsColor| {
        html! {
            <Demo title={t.t(key)}><Tabs label={t.t(key)} items={items.clone()} {variant} {color} /></Demo>
        }
    };
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            { demo("underline", TabsVariant::Underline, TabsColor::Default) }
            { demo("bordered", TabsVariant::Bordered, TabsColor::Default) }
            { demo("primary", TabsVariant::Bordered, TabsColor::Primary) }
            { demo("filled", TabsVariant::Filled, TabsColor::Default) }
            { demo("pills", TabsVariant::Pills, TabsColor::Default) }
        </PageShell>
    }
}

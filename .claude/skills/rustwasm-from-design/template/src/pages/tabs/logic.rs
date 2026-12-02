use crate::components::tabs::TabItem;
use crate::i18n::{Bundle, T};
use yew::prelude::*;

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

/// The demo tabs (labels follow the language).
pub fn items(t: &T) -> Vec<TabItem> {
    let tab = |id: &'static str, text: &str| TabItem { id, label: t.t(id), content: Some(html! { <p>{ t.t(text) }</p> }), disabled: false };
    vec![
        tab("overview", "overviewText"),
        tab("details", "detailsText"),
        tab("history", "historyText"),
        TabItem { id: "disabled", label: t.t("disabled"), content: None, disabled: true },
    ]
}

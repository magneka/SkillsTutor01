mod logic;

use crate::components::typography::FontSpecimen;
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use crate::theme::config;
use yew::prelude::*;

#[function_component]
pub fn TypographyPage() -> Html {
    let t = use_t("typography", &logic::TEXT);
    let note = config().fonts.note.clone();
    html! {
        <PageShell title={t.t("title")} intro={(!note.is_empty()).then_some(AttrValue::from(note))}>
            { for logic::fonts().into_iter().map(|f| {
                let role = f.roles.iter().map(|r| t.t(&format!("r.{r}"))).collect::<Vec<_>>().join(" · ");
                let sample = if f.mono { AttrValue::Static("let x = fetch(url).await?; // 0O 1lI {}") } else { AttrValue::Static("The quick brown fox jumps over the lazy dog") };
                html! { <FontSpecimen key={f.family.clone()} family={f.family.clone()} weights={f.weights.clone()} {role} {sample} /> }
            }) }
            <Demo title={t.t("headings")}>
                { for logic::HEADINGS.iter().map(|h| html! { <@{h.to_string()}>{ t.t(h) }</@> }) }
                <p class="lead">{ t.t("lead") }</p>
                // translation text with <strong>/<a> markup, not user input
                <p>{ Html::from_html_unchecked(t.t("body").into()) }</p>
                <blockquote>{ t.t("quote") }</blockquote>
            </Demo>
            <Demo title={t.t("code")}>
                <pre><code>{ logic::code(&t.t("code")) }</code></pre>
            </Demo>
        </PageShell>
    }
}

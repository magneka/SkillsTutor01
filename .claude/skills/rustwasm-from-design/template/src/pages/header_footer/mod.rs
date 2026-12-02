mod logic;

use crate::components::header::Logo;
use crate::components::icon::{Icon, IconName};
use crate::i18n::use_t;
use crate::pages::PageShell;
use yew::prelude::*;

/// The site's original menu items, rendered with the same header styles (static example).
#[function_component]
pub fn HeaderFooterPage() -> Html {
    let t = use_t("headerFooter", &logic::TEXT);
    let open = use_state(|| None::<usize>);
    let noop = Callback::from(|e: MouseEvent| e.prevent_default());
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <h3>{ t.t("original") }</h3>
            <div class="site-header site-header-demo" role="presentation">
                <div class="header-inner">
                    <span class="brand"><Logo /></span>
                    <nav class="main-nav" aria-label={t.t("original")}>
                        <ul class="nav-list">
                            { for logic::site_nav().iter().enumerate().map(|(i, n)| {
                                let current = (i == 0).then_some("page");
                                if n.children.is_empty() {
                                    html! { <li key={i} class="nav-item"><a class="nav-link" href="#top" aria-current={current} onclick={noop.clone()}>{ n.label.clone() }</a></li> }
                                } else {
                                    let is_open = *open == Some(i);
                                    let onclick = { let open = open.clone(); Callback::from(move |_| open.set(if is_open { None } else { Some(i) })) };
                                    html! {
                                        <li key={i} class="nav-item has-sub">
                                            <button type="button" class="nav-link" aria-haspopup="true" aria-expanded={is_open.to_string()} aria-current={current} {onclick}>
                                                { n.label.clone() }<Icon name={IconName::Chevron} />
                                            </button>
                                            <ul class="sub-menu">{ for n.children.iter().map(|c| html! { <li><a href="#top" onclick={noop.clone()}>{ c.clone() }</a></li> }) }</ul>
                                        </li>
                                    }
                                }
                            }) }
                        </ul>
                    </nav>
                </div>
            </div>
        </PageShell>
    }
}

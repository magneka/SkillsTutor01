mod logic;

use crate::components::grid::{Col, Row, Spans};
use crate::components::media::{ContextMenu, Lightbox, LightboxLabels, MediaCard};
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use crate::stores::ui::use_toast;
use wasm_bindgen::JsCast;
use yew::prelude::*;

#[function_component]
pub fn MediaPage() -> Html {
    let t = use_t("media", &logic::TEXT);
    let toast = use_toast();
    let cards = logic::cards();
    let srcs = use_memo((), |_| logic::sources(logic::cards().len()));
    let index = use_state(|| None::<usize>);
    let menu = use_state(|| None::<(i32, i32, usize)>);
    let images = logic::images(&t, &srcs);

    let on_select = {
        let (menu, index, images, toast, t) = (menu.clone(), index.clone(), images.clone(), toast.clone(), t.clone());
        Callback::from(move |id: &'static str| {
            let Some((_, _, i)) = *menu else { return };
            let img = &images[i];
            match id {
                "open" => index.set(Some(i)),
                "download" => {
                    if let Some(a) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.create_element("a").ok()) {
                        let _ = a.set_attribute("href", &img.src);
                        let _ = a.set_attribute("download", "image.svg");
                        a.unchecked_into::<web_sys::HtmlElement>().click();
                    }
                }
                "copy" => {
                    if let Some(w) = web_sys::window() {
                        let _ = w.navigator().clipboard().write_text(&img.title);
                    }
                    toast.info(t.t("copied"));
                }
                _ => {
                    toast.info(format!("{} · SVG", img.title));
                }
            }
        })
    };
    let labels = LightboxLabels { previous: t.t("prev"), next: t.t("next"), close: t.t("common:actions.close"), viewer: t.t("viewer") };
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <Demo>
                <Row g={4}>
                    { for cards.iter().enumerate().map(|(i, c)| {
                        let on_open = { let index = index.clone(); Callback::from(move |_| index.set(Some(i))) };
                        let on_menu = { let menu = menu.clone(); Callback::from(move |(x, y): (i32, i32)| menu.set(Some((x, y, i)))) };
                        html! {
                            <Col key={c.key} spans={c.span}>
                                <MediaCard src={srcs[i].clone()} alt={t.t(c.key)} title={t.t(c.key)} caption={t.t(c.caption)} ratio={c.ratio.map(AttrValue::Static)}
                                    variant={c.variant} open_label={t.t("openImage")} {on_open} on_menu={Some(on_menu)} />
                            </Col>
                        }
                    }) }
                    <Col spans={Spans::xs(12).lg(6)}>
                        <figure class="media-card">
                            <div class="ratio-16x9">
                                <video controls=true preload="none" poster={srcs[3].clone()}>
                                    <source src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" type="video/mp4" />
                                    <track kind="captions" />
                                </video>
                            </div>
                            <figcaption><b>{ t.t("video") }</b>{ t.t("videoC") }</figcaption>
                        </figure>
                    </Col>
                </Row>
            </Demo>
            <Lightbox {images} index={*index} on_index={{ let index = index.clone(); Callback::from(move |i| index.set(Some(i))) }}
                on_close={{ let index = index.clone(); Callback::from(move |_| index.set(None)) }} {labels} />
            <ContextMenu at={menu.map(|(x, y, _)| (x, y))} items={logic::menu_items(&t)} {on_select} on_close={{ let menu = menu.clone(); Callback::from(move |_| menu.set(None)) }} />
        </PageShell>
    }
}

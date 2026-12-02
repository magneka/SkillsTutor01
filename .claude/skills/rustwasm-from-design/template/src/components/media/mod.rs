//! Images and video: media cards with hover zoom, a lightbox and a context menu.
use crate::components::icon::{Icon, IconName};
use crate::components::modal::use_dialog;
use wasm_bindgen::JsCast;
use web_sys::{HtmlElement, KeyboardEvent};
use yew::prelude::*;

/// On-brand placeholder images as self-contained SVG data URIs, coloured with the live theme tokens.
pub fn art(i: usize, w: u32, h: u32) -> String {
    let style = web_sys::window().and_then(|win| {
        let el = win.document()?.document_element()?;
        win.get_computed_style(&el).ok().flatten()
    });
    let css = |n: &str| style.as_ref().and_then(|s| s.get_property_value(n).ok()).map(|v| v.trim().to_string()).filter(|v| !v.is_empty()).unwrap_or_else(|| "#888888".into());
    let c: Vec<String> = ["--primary", "--secondary", "--accent", "--extra1", "--extra2", "--primary-300", "--accent-300"].iter().map(|n| css(n)).collect();
    let (a, b, d) = (&c[i % 5], &c[(i + 2) % 7], &c[(i + 4) % 7]);
    let (w, h) = (f64::from(w), f64::from(h));
    let svg = format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs><rect width="{w}" height="{h}" fill="url(#g)"/><circle cx="{}" cy="{}" r="{}" fill="{d}" opacity=".9"/><path d="M0 {h} L{} {} L{} {} L{} {} L{w} {} V{h}Z" fill="{}" opacity=".55"/><path d="M0 {h} L{} {} L{} {} L{w} {} V{h}Z" fill="{}" opacity=".8"/></svg>"#,
        w * (0.2 + (i % 3) as f64 * 0.25),
        h * 0.32,
        h * 0.14,
        w * 0.3,
        h * (0.45 + (i % 2) as f64 * 0.1),
        w * 0.55,
        h * 0.75,
        w * 0.75,
        h * 0.5,
        h * 0.8,
        c[1],
        w * 0.25,
        h * 0.7,
        w * 0.6,
        h * 0.9,
        h * 0.65,
        c[1]
    );
    format!("data:image/svg+xml,{}", String::from(js_sys::encode_uri_component(&svg)))
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum MediaVariant {
    #[default]
    Default,
    Framed,
    Overlay,
    Rounded,
}

#[derive(Properties, PartialEq)]
pub struct MediaCardProps {
    pub src: AttrValue,
    pub alt: AttrValue,
    pub title: AttrValue,
    #[prop_or_default]
    pub caption: Option<AttrValue>,
    /// CSS aspect ratio, e.g. "16/9", "4/5", "1"
    #[prop_or_default]
    pub ratio: Option<AttrValue>,
    #[prop_or_default]
    pub variant: MediaVariant,
    #[prop_or_default]
    pub on_open: Callback<()>,
    /// Right click, ContextMenu key or Shift+F10: x/y in viewport pixels.
    #[prop_or_default]
    pub on_menu: Option<Callback<(i32, i32)>>,
    #[prop_or(AttrValue::Static("Open image"))]
    pub open_label: AttrValue,
}

/// Image with caption, hover zoom, click-to-open (lightbox) and a context menu.
#[function_component]
pub fn MediaCard(p: &MediaCardProps) -> Html {
    let oncontextmenu = p.on_menu.clone().map(|cb| {
        Callback::from(move |e: MouseEvent| {
            e.prevent_default();
            cb.emit((e.client_x(), e.client_y()));
        })
    });
    let onkeydown = p.on_menu.clone().map(|cb| {
        Callback::from(move |e: KeyboardEvent| {
            if e.key() == "ContextMenu" || (e.shift_key() && e.key() == "F10") {
                e.prevent_default();
                if let Some(el) = e.current_target().and_then(|t| t.dyn_into::<HtmlElement>().ok()) {
                    let r = el.get_bounding_client_rect();
                    cb.emit((r.left() as i32 + 20, r.top() as i32 + 20));
                }
            }
        })
    });
    let class = classes!(
        "media-card",
        match p.variant {
            MediaVariant::Default => None,
            MediaVariant::Framed => Some("media-framed"),
            MediaVariant::Overlay => Some("media-overlay"),
            MediaVariant::Rounded => Some("media-rounded"),
        }
    );
    html! {
        <figure {class} style={p.ratio.as_ref().map(|r| format!("--ar:{r}"))}>
            <button type="button" class="media-frame" aria-label={format!("{}: {}", p.open_label, p.title)} onclick={p.on_open.reform(|_| ())} {oncontextmenu} {onkeydown}>
                <img src={p.src.clone()} alt={p.alt.clone()} />
            </button>
            <figcaption><b>{ p.title.clone() }</b>{ p.caption.clone().unwrap_or_default() }</figcaption>
        </figure>
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct LightboxImage {
    pub src: String,
    pub alt: String,
    pub title: String,
}

#[derive(Clone, PartialEq, Debug)]
pub struct LightboxLabels {
    pub previous: String,
    pub next: String,
    pub close: String,
    pub viewer: String,
}

impl Default for LightboxLabels {
    fn default() -> Self {
        Self { previous: "Previous image".into(), next: "Next image".into(), close: "Close".into(), viewer: "Image viewer".into() }
    }
}

#[derive(Properties, PartialEq)]
pub struct LightboxProps {
    pub images: Vec<LightboxImage>,
    pub index: Option<usize>,
    pub on_index: Callback<usize>,
    pub on_close: Callback<()>,
    #[prop_or_default]
    pub labels: LightboxLabels,
}

#[function_component]
pub fn Lightbox(p: &LightboxProps) -> Html {
    let dialog = use_dialog(p.index.is_some());
    let n = p.images.len().max(1);
    let go = {
        let (index, on_index) = (p.index, p.on_index.clone());
        move |step: isize| {
            let on_index = on_index.clone();
            Callback::from(move |_: ()| {
                if let Some(i) = index {
                    on_index.emit(((i as isize + step).rem_euclid(n as isize)) as usize);
                }
            })
        }
    };
    let (prev, next) = (go(-1), go(1));
    let onkeydown = {
        let (prev, next) = (prev.clone(), next.clone());
        Callback::from(move |e: KeyboardEvent| match e.key().as_str() {
            "ArrowLeft" => prev.emit(()),
            "ArrowRight" => next.emit(()),
            _ => {}
        })
    };
    let oncancel = p.on_close.reform(|e: Event| e.prevent_default());
    let onclick = {
        let (cb, dialog) = (p.on_close.clone(), dialog.clone());
        Callback::from(move |e: MouseEvent| {
            if e.target().zip(dialog.get()).is_some_and(|(t, d)| AsRef::<wasm_bindgen::JsValue>::as_ref(&t) == AsRef::<wasm_bindgen::JsValue>::as_ref(&d)) {
                cb.emit(());
            }
        })
    };
    let img = p.index.and_then(|i| p.images.get(i));
    html! {
        <dialog ref={dialog} class="modal lightbox" aria-label={p.labels.viewer.clone()} {oncancel} {onkeydown} {onclick}>
            if let Some(img) = img { <img src={img.src.clone()} alt={img.alt.clone()} /><p>{ img.title.clone() }</p> }
            <button type="button" class="lb-btn lb-prev" aria-label={p.labels.previous.clone()} onclick={prev.reform(|_| ())}><Icon name={IconName::Arrow} style="transform:rotate(180deg)" /></button>
            <button type="button" class="lb-btn lb-next" aria-label={p.labels.next.clone()} onclick={next.reform(|_| ())}><Icon name={IconName::Arrow} /></button>
            <button type="button" class="lb-btn lb-close" aria-label={p.labels.close.clone()} onclick={p.on_close.reform(|_| ())}><Icon name={IconName::X} /></button>
        </dialog>
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct MenuItem {
    pub id: &'static str,
    pub label: String,
    pub icon: Option<IconName>,
}

#[derive(Properties, PartialEq)]
pub struct ContextMenuProps {
    pub at: Option<(i32, i32)>,
    pub items: Vec<MenuItem>,
    pub on_select: Callback<&'static str>,
    pub on_close: Callback<()>,
    #[prop_or(AttrValue::Static("Image menu"))]
    pub label: AttrValue,
}

/// Positioned menu with arrow-key navigation; closes on Escape or outside click.
#[function_component]
pub fn ContextMenu(p: &ContextMenuProps) -> Html {
    let menu = use_node_ref();
    let pos = use_state(|| (0, 0));
    {
        let (menu, pos, on_close) = (menu.clone(), pos.clone(), p.on_close.clone());
        use_effect_with(p.at, move |at| {
            let mut keep = None;
            if let (Some((x, y)), Some(win)) = (*at, web_sys::window()) {
                if let Some(el) = menu.cast::<HtmlElement>() {
                    let r = el.get_bounding_client_rect();
                    let (iw, ih) = (win.inner_width().ok().and_then(|v| v.as_f64()).unwrap_or(1e4), win.inner_height().ok().and_then(|v| v.as_f64()).unwrap_or(1e4));
                    pos.set(((x as f64).min(iw - r.width() - 8.0) as i32, (y as f64).min(ih - r.height() - 8.0) as i32));
                    if let Some(b) = el.query_selector("button").ok().flatten() {
                        let _ = b.unchecked_into::<HtmlElement>().focus();
                    }
                }
                if let Some(doc) = win.document() {
                    let (m, c1, c2) = (menu.clone(), on_close.clone(), on_close.clone());
                    let off = crate::components::header::gloo_listener(&doc, "mousedown", move |e: &Event| {
                        let inside = m.cast::<web_sys::Node>().zip(e.target().and_then(|t| t.dyn_into::<web_sys::Node>().ok())).is_some_and(|(n, t)| n.contains(Some(&t)));
                        if !inside {
                            c1.emit(());
                        }
                    });
                    let esc = crate::components::header::gloo_listener(&doc, "keydown", move |e: &Event| {
                        if e.dyn_ref::<KeyboardEvent>().is_some_and(|k| k.key() == "Escape") {
                            c2.emit(());
                        }
                    });
                    keep = Some((off, esc));
                }
            }
            move || drop(keep)
        });
    }
    let onkeydown = {
        let menu = menu.clone();
        Callback::from(move |e: KeyboardEvent| {
            let Some(el) = menu.cast::<HtmlElement>() else { return };
            let Ok(list) = el.query_selector_all("button") else { return };
            let buttons: Vec<HtmlElement> = (0..list.length()).filter_map(|i| list.item(i)).filter_map(|n| n.dyn_into::<HtmlElement>().ok()).collect();
            let active = web_sys::window().and_then(|w| w.document()).and_then(|d| d.active_element());
            let i = buttons.iter().position(|b| active.as_ref().is_some_and(|a| AsRef::<web_sys::Element>::as_ref(b) == a)).map(|i| i as isize).unwrap_or(-1);
            let n = buttons.len() as isize;
            let step = match e.key().as_str() {
                "ArrowDown" => 1,
                "ArrowUp" => -1,
                _ => return,
            };
            e.prevent_default();
            if n > 0 {
                let _ = buttons[((i + step).rem_euclid(n)) as usize].focus();
            }
        })
    };
    if p.at.is_none() {
        return html! {};
    }
    html! {
        <ul ref={menu} class="ctx-menu" role="menu" tabindex="-1" aria-label={p.label.clone()} style={format!("left:{}px;top:{}px", pos.0, pos.1)} {onkeydown}>
            { for p.items.iter().map(|it| {
                let onclick = { let (sel, close, id) = (p.on_select.clone(), p.on_close.clone(), it.id); Callback::from(move |_| { sel.emit(id); close.emit(()); }) };
                html! { <li key={it.id} role="none"><button type="button" role="menuitem" {onclick}>if let Some(i) = it.icon { <Icon name={i} /> }{ it.label.clone() }</button></li> }
            }) }
        </ul>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::{count, render};
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn art_is_an_svg_data_uri() {
        let a = art(2, 800, 600);
        assert!(a.starts_with("data:image/svg+xml,") && a.contains("%3Csvg"));
        assert_ne!(art(0, 80, 60), art(1, 80, 60));
    }

    #[wasm_bindgen_test]
    async fn media_card_variant_ratio_and_open_button() {
        let s = render(html! { <MediaCard src="x.svg" alt="Fjell" title="Fjell" caption="Bilde" ratio="16/9" variant={MediaVariant::Overlay} open_label="Åpne" /> }).await;
        assert!(s.contains(r#"class="media-card media-overlay""#) && s.contains("--ar:16/9") && s.contains(r#"aria-label="Åpne: Fjell""#), "{s}");
    }

    #[wasm_bindgen_test]
    async fn lightbox_and_menu() {
        let images = vec![LightboxImage { src: "a".into(), alt: "A".into(), title: "Bilde A".into() }];
        let s = render(html! { <Lightbox {images} index={Some(0)} on_index={Callback::noop()} on_close={Callback::noop()} /> }).await;
        assert!(s.contains("modal lightbox") && s.contains("Bilde A") && count(&s, "lb-btn") == 3);
        let items = vec![MenuItem { id: "open", label: "Åpne".into(), icon: Some(IconName::External) }, MenuItem { id: "copy", label: "Kopier".into(), icon: None }];
        assert_eq!(render(html! { <ContextMenu at={None::<(i32, i32)>} items={items.clone()} on_select={Callback::noop()} on_close={Callback::noop()} /> }).await, "");
        let s = render(html! { <ContextMenu at={Some((10, 20))} {items} on_select={Callback::noop()} on_close={Callback::noop()} /> }).await;
        assert!(s.contains(r#"role="menu""#) && count(&s, r#"role="menuitem""#) == 2);
    }
}

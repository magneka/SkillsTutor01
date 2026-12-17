//! Icons: one hidden SVG sprite (rendered once in the layout) + `<Icon name={IconName::Search} />`.
use yew::prelude::*;

macro_rules! icons {
    ($($variant:ident = $id:literal : $path:literal,)*) => {
        /// Icon paths (24x24, stroke). Add a line here and the icon is in the sprite and in IconName.
        #[derive(Clone, Copy, PartialEq, Eq, Debug)]
        pub enum IconName { $($variant,)* }
        impl IconName {
            pub const ALL: &'static [IconName] = &[$(IconName::$variant,)*];
            pub fn id(self) -> &'static str { match self { $(IconName::$variant => $id,)* } }
            pub fn path(self) -> &'static str { match self { $(IconName::$variant => $path,)* } }
        }
    };
}

icons! {
    Search = "search": r#"<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>"#,
    Menu = "menu": r#"<path d="M3 6h18M3 12h18M3 18h18"/>"#,
    Chevron = "chevron": r#"<path d="m6 9 6 6 6-6"/>"#,
    Chevrons = "chevrons": r#"<path d="m7 6 5 5 5-5M7 13l5 5 5-5"/>"#,
    X = "x": r#"<path d="M18 6 6 18M6 6l12 12"/>"#,
    Check = "check": r#"<path d="M20 6 9 17l-5-5"/>"#,
    Info = "info": r#"<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>"#,
    Alert = "alert": r#"<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>"#,
    Plus = "plus": r#"<path d="M12 5v14M5 12h14"/>"#,
    Trash = "trash": r#"<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>"#,
    Edit = "edit": r#"<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>"#,
    Download = "download": r#"<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>"#,
    User = "user": r#"<circle cx="12" cy="7" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/>"#,
    Heart = "heart": r#"<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>"#,
    Star = "star": r#"<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>"#,
    Arrow = "arrow": r#"<path d="M5 12h14M12 5l7 7-7 7"/>"#,
    Bell = "bell": r#"<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>"#,
    Image = "image": r#"<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>"#,
    Copy = "copy": r#"<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>"#,
    External = "external": r#"<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>"#,
    Chart = "chart": r#"<path d="M18 20V10M12 20V4M6 20v-6"/>"#,
    Mail = "mail": r#"<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>"#,
    Sort = "sort": r#"<path d="m7 9 5-5 5 5"/><path d="m7 15 5 5 5-5" opacity=".35"/>"#,
    Bookmark = "bookmark": r#"<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>"#,
    Bug = "bug": r#"<circle cx="12" cy="12" r="5"/>"#,
    Equal = "equal": r#"<path d="M5 9h14M5 15h14"/>"#,
    Globe = "globe": r#"<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>"#,
}

/// The sprite markup (static, from the table above).
pub fn sprite_markup() -> String {
    let symbols: String = IconName::ALL.iter().map(|i| format!(r#"<symbol id="i-{}" viewBox="0 0 24 24">{}</symbol>"#, i.id(), i.path())).collect();
    format!(r#"<svg class="icon-sprite" width="0" height="0" aria-hidden="true">{symbols}</svg>"#)
}

/// One hidden SVG sprite for the whole app.
pub fn sprite() -> Html {
    Html::from_html_unchecked(AttrValue::from(sprite_markup()))
}

#[derive(Properties, PartialEq)]
pub struct IconProps {
    pub name: IconName,
    /// Accessible name; without it the icon is decorative (aria-hidden).
    #[prop_or_default]
    pub label: Option<AttrValue>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub style: Option<AttrValue>,
}

#[function_component]
pub fn Icon(props: &IconProps) -> Html {
    let labelled = props.label.is_some();
    html! {
        <svg class={classes!("icon", props.class.clone())} style={props.style.clone()} role={labelled.then_some("img")}
            aria-label={props.label.clone()} aria-hidden={(!labelled).then_some("true")}>
            <use href={format!("#i-{}", props.name.id())} />
        </svg>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::render;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn sprite_has_a_symbol_per_icon() {
        assert_eq!(sprite_markup().matches("<symbol").count(), IconName::ALL.len());
    }

    #[wasm_bindgen_test]
    async fn decorative_icons_are_hidden_and_labelled_icons_are_images() {
        let s = render(html! { <Icon name={IconName::Search} /> }).await;
        assert!(s.contains(r##"href="#i-search""##) && s.contains(r#"aria-hidden="true""#));
        let s = render(html! { <Icon name={IconName::Star} label="Favoritt" /> }).await;
        assert!(s.contains(r#"role="img""#) && s.contains(r#"aria-label="Favoritt""#) && !s.contains("aria-hidden"));
    }
}

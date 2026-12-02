use crate::components::grid::Spans;
use crate::components::icon::IconName;
use crate::components::media::{art, LightboxImage, MediaVariant, MenuItem};
use crate::i18n::{Bundle, T};

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

pub struct Card {
    pub key: &'static str,
    pub caption: &'static str,
    pub ratio: Option<&'static str>,
    pub variant: MediaVariant,
    pub span: Spans,
}

pub fn cards() -> Vec<Card> {
    let c = |key, caption, ratio, variant, span| Card { key, caption, ratio, variant, span };
    vec![
        c("feature", "featureC", Some("16/9"), MediaVariant::Default, Spans::xs(12).lg(8)),
        c("portrait", "portraitC", Some("4/5"), MediaVariant::Default, Spans::xs(12).sm(6).lg(4)),
        c("standard", "standardC", None, MediaVariant::Default, Spans::xs(12).sm(6).lg(4)),
        c("framed", "framedC", None, MediaVariant::Framed, Spans::xs(12).sm(6).lg(4)),
        c("overlay", "overlayC", None, MediaVariant::Overlay, Spans::xs(12).sm(6).lg(4)),
        c("square", "small", Some("1"), MediaVariant::Rounded, Spans::xs(6).lg(3)),
        c("thumb", "small", Some("1"), MediaVariant::Default, Spans::xs(6).lg(3)),
    ]
}

/// Placeholder images generated once from the live theme colours.
pub fn sources(n: usize) -> Vec<String> {
    (0..n).map(|i| art(i, 800, 600)).collect()
}

pub fn images(t: &T, srcs: &[String]) -> Vec<LightboxImage> {
    cards().iter().zip(srcs).map(|(c, src)| LightboxImage { src: src.clone(), alt: t.t(c.key), title: t.t(c.key) }).collect()
}

pub fn menu_items(t: &T) -> Vec<MenuItem> {
    [("open", IconName::External), ("download", IconName::Download), ("copy", IconName::Copy), ("info", IconName::Info)]
        .into_iter()
        .map(|(id, icon)| MenuItem { id, label: t.t(id), icon: Some(icon) })
        .collect()
}

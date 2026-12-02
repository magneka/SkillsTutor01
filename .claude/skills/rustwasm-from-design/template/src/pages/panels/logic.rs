use crate::components::panels::PanelVariant;
use crate::i18n::Bundle;
use crate::theme::config;

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

pub const VARIANTS: [PanelVariant; 9] = [
    PanelVariant::Default,
    PanelVariant::Primary,
    PanelVariant::Secondary,
    PanelVariant::Accent,
    PanelVariant::Soft,
    PanelVariant::SoftAccent,
    PanelVariant::Edge,
    PanelVariant::Dashed,
    PanelVariant::Dark,
];

/// Edge and dashed panels show their name as a heading in the body instead of a header bar.
pub fn plain(v: PanelVariant) -> bool {
    matches!(v, PanelVariant::Edge | PanelVariant::Dashed)
}

pub fn has_footer(v: PanelVariant) -> bool {
    matches!(v, PanelVariant::Default | PanelVariant::Dark)
}

/// The site's own surfaces of one kind ("card" or "band"), numbered like their .surface-N class.
pub fn site_surfaces(kind: &str) -> Vec<(usize, Option<String>)> {
    config().surfaces.iter().enumerate().filter(|(_, s)| s.kind == kind).map(|(i, s)| (i + 1, s.label.clone())).collect()
}

use crate::i18n::Bundle;
use crate::theme::{config, NavItem};

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

/// The site's original menu items (from the design system).
pub fn site_nav() -> &'static [NavItem] {
    &config().nav
}

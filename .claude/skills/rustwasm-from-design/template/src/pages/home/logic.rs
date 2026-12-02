use crate::i18n::Bundle;
use crate::navigation::{all_pages, NavPage};

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

/// The cards on the home page: every page in menu order.
pub fn cards() -> Vec<NavPage> {
    all_pages()
}

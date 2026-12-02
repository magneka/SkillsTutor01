use crate::components::table::Cell;
use crate::i18n::Bundle;

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

/// Breakpoint tiers: name, min width, class prefix, container width.
pub fn tiers() -> Vec<Vec<Cell>> {
    [
        ["xs", "<576px", ".col-* / .col-xs-*", "100%"],
        ["sm", "576px", ".col-sm-*", "540px"],
        ["md", "768px", ".col-md-*", "720px"],
        ["lg", "992px", ".col-lg-*", "960px"],
        ["xl", "1200px", ".col-xl-*", "1140px"],
        ["xxl", "1400px", ".col-xxl-*", "1320px"],
    ]
    .iter()
    .map(|r| r.iter().map(|c| Cell::from(*c)).collect())
    .collect()
}

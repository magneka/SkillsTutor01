use crate::i18n::Bundle;
use crate::theme::{config, Surface};

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

pub const BRAND: [&str; 5] = ["primary", "secondary", "accent", "extra1", "extra2"];
pub const SCALES: [&str; 3] = ["primary", "secondary", "accent"];
pub const NEUTRALS: [&str; 6] = ["bg", "surface", "surface-2", "text", "muted", "border"];
pub const SEMANTIC: [&str; 4] = ["success", "warning", "danger", "info"];
pub const SPACE: [u32; 8] = [4, 8, 12, 16, 24, 32, 48, 64];
pub const RADII: [&str; 5] = ["0", "var(--radius-sm)", "var(--radius)", "var(--radius-lg)", "var(--radius-pill)"];

pub fn surfaces() -> &'static [Surface] {
    &config().surfaces
}

/// (token, hex, how it was derived) for the "sources" table.
pub fn sources() -> Vec<(String, String, String)> {
    let c = config();
    c.sources.iter().map(|(k, how)| (k.clone(), c.colors.get(k).unwrap_or("").to_string(), how.as_str().unwrap_or("").to_string())).collect()
}

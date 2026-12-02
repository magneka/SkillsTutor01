use crate::i18n::Bundle;

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

/// How long the overlay demo runs.
pub const OVERLAY_MS: u32 = 2500;
/// How long the busy-button demo runs.
pub const BUSY_MS: u32 = 1800;

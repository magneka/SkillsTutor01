use crate::components::buttons::Variant;
use crate::i18n::Bundle;

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

pub const VARIANTS: [Variant; 7] = Variant::ALL;
pub const VIEWS: [&str; 3] = ["day", "week", "month"];
/// How long the demo "save" keeps the button busy.
pub const FAKE_SAVE_MS: u32 = 1800;

//! Design configuration: the one place to change colours, fonts, shape, table page sizes and languages
//! is `src/design.config.json`. It is compiled in and applied at startup by [`apply::apply_theme`].
pub mod apply;
pub mod color;

use crate::stores::language::Language;
use serde::Deserialize;
use serde_json::{Map, Value};
use std::sync::OnceLock;

#[derive(Deserialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Brand {
    pub name: String,
    pub slug: String,
    #[serde(default)]
    pub tagline: String,
    pub source: Option<String>,
    pub logo: Option<String>,
    pub logo_footer: Option<String>,
    #[serde(default)]
    pub footer_logo_on_dark: bool,
}

#[derive(Deserialize, Clone, PartialEq, Debug)]
pub struct Colors {
    pub primary: String,
    pub secondary: String,
    pub accent: String,
    pub extra1: String,
    pub extra2: String,
    pub success: String,
    pub warning: String,
    pub danger: String,
    pub info: String,
    pub bg: String,
    pub surface: String,
    pub text: String,
    pub muted: String,
    pub border: String,
}

impl Colors {
    /// Colour by token name (`primary`, `bg`, …).
    pub fn get(&self, name: &str) -> Option<&str> {
        Some(match name {
            "primary" => &self.primary,
            "secondary" => &self.secondary,
            "accent" => &self.accent,
            "extra1" => &self.extra1,
            "extra2" => &self.extra2,
            "success" => &self.success,
            "warning" => &self.warning,
            "danger" => &self.danger,
            "info" => &self.info,
            "bg" => &self.bg,
            "surface" => &self.surface,
            "text" => &self.text,
            "muted" => &self.muted,
            "border" => &self.border,
            _ => return None,
        })
    }
}

#[derive(Deserialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Fonts {
    pub body: String,
    pub heading: String,
    pub nav: String,
    pub mono: String,
    pub accent: Option<String>,
    pub body_weight: u32,
    pub heading_weight: u32,
    #[serde(default)]
    pub note: String,
    /// Font family → available weights (insertion order kept).
    #[serde(default)]
    pub weights: Map<String, Value>,
}

impl Fonts {
    pub fn weights_of(&self, family: &str) -> Vec<u32> {
        self.weights.get(family).and_then(Value::as_array).map(|a| a.iter().filter_map(|w| w.as_u64().map(|w| w as u32)).collect()).unwrap_or_default()
    }
}

#[derive(Deserialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Shape {
    pub radius: String,
    pub radius_lg: String,
    pub btn_radius: String,
    pub input_radius: String,
}

#[derive(Deserialize, Clone, PartialEq, Debug)]
pub struct Header {
    /// bar | underline | pill | box | none
    pub indicator: String,
}

#[derive(Deserialize, Clone, PartialEq, Debug)]
pub struct NavItem {
    pub label: String,
    #[serde(default)]
    pub children: Vec<String>,
}

#[derive(Deserialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Surface {
    /// band | card
    pub kind: String,
    pub label: Option<String>,
    pub class_name: String,
    pub bg: String,
    #[serde(default)]
    pub fg: String,
}

#[derive(Deserialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub struct TableConfig {
    pub page_sizes: Vec<usize>,
    pub default_page_size: usize,
    pub demo_rows: usize,
}

#[derive(Deserialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub struct I18nConfig {
    pub default_language: Language,
    pub languages: Vec<Language>,
}

#[derive(Deserialize, Clone, PartialEq, Debug)]
pub struct DesignConfig {
    pub brand: Brand,
    pub colors: Colors,
    pub fonts: Fonts,
    pub shape: Shape,
    pub header: Header,
    #[serde(default)]
    pub nav: Vec<NavItem>,
    #[serde(default)]
    pub surfaces: Vec<Surface>,
    /// Colour token → how it was derived from the source site.
    #[serde(default)]
    pub sources: Map<String, Value>,
    pub table: TableConfig,
    pub i18n: I18nConfig,
    /// Every CSS custom property of the design system.
    #[serde(default)]
    pub vars: Map<String, Value>,
}

/// The parsed `src/design.config.json` (compiled into the app).
pub fn config() -> &'static DesignConfig {
    static CONFIG: OnceLock<DesignConfig> = OnceLock::new();
    CONFIG.get_or_init(|| serde_json::from_str(include_str!("../design.config.json")).expect("src/design.config.json is invalid"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn config_parses_and_has_the_brand() {
        let c = config();
        assert!(!c.brand.name.is_empty());
        assert!(c.colors.primary.starts_with('#') || c.colors.primary.starts_with("rgb"));
        assert!(c.table.page_sizes.contains(&c.table.default_page_size));
        assert!(c.i18n.languages.contains(&c.i18n.default_language));
    }
}

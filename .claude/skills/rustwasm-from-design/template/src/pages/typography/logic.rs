use crate::i18n::Bundle;
use crate::theme::config;

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

pub struct FontCard {
    pub family: String,
    pub roles: Vec<&'static str>,
    pub weights: Vec<u32>,
    pub mono: bool,
}

/// One card per distinct font family, with its roles (body, heading, nav, accent, mono).
pub fn fonts() -> Vec<FontCard> {
    let f = &config().fonts;
    let mut out: Vec<FontCard> = Vec::new();
    for (role, fam) in [("body", Some(&f.body)), ("heading", Some(&f.heading)), ("nav", Some(&f.nav)), ("accent", f.accent.as_ref()), ("mono", Some(&f.mono))] {
        let Some(fam) = fam.filter(|x| !x.is_empty()) else { continue };
        match out.iter_mut().find(|c| &c.family == fam) {
            Some(c) => c.roles.push(role),
            None => out.push(FontCard { family: fam.clone(), roles: vec![role], weights: vec![], mono: false }),
        }
    }
    for c in &mut out {
        c.weights = f.weights_of(&c.family);
        if c.weights.is_empty() {
            c.weights = vec![300, 400, 500, 600, 700];
        }
        c.mono = c.roles.contains(&"mono");
    }
    out
}

pub const HEADINGS: [&str; 6] = ["h1", "h2", "h3", "h4", "h5", "h6"];

pub fn code(title: &str) -> String {
    format!("// {title}\nlet primary = theme::config().colors.primary.clone();\ntoast.success(format!(\"Primary: {{primary}}\"));")
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn every_role_has_a_font_card() {
        let cards = fonts();
        let roles: usize = cards.iter().map(|c| c.roles.len()).sum();
        assert!(roles >= 4 && cards.iter().all(|c| !c.weights.is_empty()));
        assert!(code("Kode").starts_with("// Kode"));
    }
}

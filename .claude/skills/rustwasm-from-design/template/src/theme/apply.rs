//! Turns `design.config.json` into CSS variables on `<html>` (same algorithm as the design-system build).
use super::color::{ensure_contrast, is_dark, mix, on_color, scale, step, STEPS};
use super::DesignConfig;
use std::collections::BTreeMap;
use wasm_bindgen::JsCast;

const FAMILIES: [&str; 9] = ["primary", "secondary", "accent", "extra1", "extra2", "success", "warning", "danger", "info"];

fn stack(f: Option<&str>, mono: bool) -> String {
    let lf = f.unwrap_or("").to_lowercase();
    let serif = ["serif", "slab", "garamond", "playfair", "merriweather", "lora", "bitter", "georgia"].iter().any(|x| lf.contains(x)) && !lf.contains("sans");
    let fall = if mono {
        "ui-monospace, 'Cascadia Code', Consolas, monospace"
    } else if serif {
        "Georgia, serif"
    } else {
        "system-ui, -apple-system, 'Segoe UI', sans-serif"
    };
    match f {
        Some(f) if !f.is_empty() => format!("'{}', {fall}", f.replace('\'', "")),
        _ => fall.to_string(),
    }
}

/// encodeURIComponent with spaces as `+` (Google Fonts style).
fn encode(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        match b {
            b' ' => out.push('+'),
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'!' | b'~' | b'*' | b'\'' | b'(' | b')' => out.push(b as char),
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

/// Google Fonts URL for the configured families (weights from the design system when known).
pub fn fonts_url(c: &DesignConfig) -> String {
    let f = &c.fonts;
    let mut fams: Vec<&str> = Vec::new();
    for x in [Some(f.body.as_str()), Some(f.heading.as_str()), Some(f.nav.as_str()), f.accent.as_deref(), Some(f.mono.as_str())].into_iter().flatten() {
        if !x.is_empty() && !fams.contains(&x) {
            fams.push(x);
        }
    }
    let parts: Vec<String> = fams
        .iter()
        .map(|fam| {
            let mut w = f.weights_of(fam);
            if w.is_empty() {
                w = vec![300, 400, 500, 600, 700];
            }
            let list: Vec<String> = w.iter().map(|x| x.to_string()).chain(w.iter().map(|x| format!("{x}i"))).collect();
            format!("{}:{}", encode(fam), list.join(","))
        })
        .collect();
    format!("https://fonts.googleapis.com/css?family={}&display=swap", parts.join("|"))
}

/// Every CSS variable from the config: raw design-system vars first, then scales from the base colours.
pub fn theme_vars(c: &DesignConfig) -> BTreeMap<String, String> {
    let mut v: BTreeMap<String, String> = c.vars.iter().filter_map(|(k, val)| val.as_str().map(|s| (k.clone(), s.to_string()))).collect();
    let col = &c.colors;
    let text_dark = if is_dark(&col.text) { col.text.as_str() } else { "#111111" };
    for n in FAMILIES {
        let sc = scale(col.get(n).unwrap_or("#888888"));
        v.insert(format!("--{n}"), step(&sc, 500).to_string());
        for k in STEPS {
            if k != 500 {
                v.insert(format!("--{n}-{k}"), step(&sc, k).to_string());
            }
        }
        v.insert(format!("--{n}-fg"), on_color(step(&sc, 500), text_dark, "#FFFFFF"));
        v.insert(format!("--{n}-700"), ensure_contrast(step(&sc, 700), step(&sc, 50), 4.5));
    }
    let r = &c.shape.radius;
    let primary700 = scale(&col.primary).into_iter().find(|(k, _)| *k == 700).map(|(_, x)| x).unwrap_or_default();
    let set = [
        ("--bg", col.bg.clone()),
        ("--surface", col.surface.clone()),
        ("--surface-2", mix(&col.surface, &col.text, 0.04)),
        ("--text", col.text.clone()),
        ("--muted", ensure_contrast(&col.muted, &col.surface, 4.5)),
        ("--border", col.border.clone()),
        ("--link", ensure_contrast(&col.primary, &col.bg, 4.5)),
        ("--link-hover", ensure_contrast(&primary700, &col.bg, 4.5)),
        ("--primary-text", ensure_contrast(&col.primary, &col.surface, 4.5)),
        ("--focus", ensure_contrast(&col.primary, &col.bg, 3.0)),
        ("--focus-ring", mix(&col.primary, &col.bg, 0.75)),
        ("--font-body", stack(Some(&c.fonts.body), false)),
        ("--font-heading", stack(Some(&c.fonts.heading), false)),
        ("--font-nav", stack(Some(&c.fonts.nav), false)),
        ("--font-mono", stack(Some(&c.fonts.mono), true)),
        ("--font-accent", stack(Some(c.fonts.accent.as_deref().unwrap_or(&c.fonts.heading)), false)),
        ("--body-weight", c.fonts.body_weight.to_string()),
        ("--heading-weight", c.fonts.heading_weight.to_string()),
        ("--radius", format!("min({r}, 20px)")),
        ("--radius-sm", format!("calc(min({r}, 20px) * .5)")),
        ("--radius-lg", format!("min({}, 28px)", c.shape.radius_lg)),
        ("--btn-radius", c.shape.btn_radius.clone()),
        ("--input-radius", c.shape.input_radius.clone()),
    ];
    for (k, val) in set {
        v.insert(k.to_string(), val);
    }
    v
}

/// Applies the theme to the document: CSS variables, header indicator, web fonts and title.
pub fn apply_theme(c: &DesignConfig) {
    let Some(doc) = web_sys::window().and_then(|w| w.document()) else { return };
    if let Some(root) = doc.document_element().and_then(|e| e.dyn_into::<web_sys::HtmlElement>().ok()) {
        let style = root.style();
        for (k, val) in theme_vars(c) {
            let _ = style.set_property(&k, &val);
        }
    }
    if let Some(body) = doc.body() {
        let _ = body.set_attribute("data-indicator", &c.header.indicator);
    }
    let link = match doc.get_element_by_id("ds-fonts") {
        Some(l) => l,
        None => {
            let l = doc.create_element("link").expect("link");
            l.set_id("ds-fonts");
            let _ = l.set_attribute("rel", "stylesheet");
            if let Some(head) = doc.head() {
                let _ = head.append_child(&l);
            }
            l
        }
    };
    let _ = link.set_attribute("href", &fonts_url(c));
    doc.set_title(&format!("{} Design System", c.brand.name));
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::theme::config;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn theme_vars_cover_scales_fonts_and_shape() {
        let v = theme_vars(config());
        assert_eq!(v["--primary"], crate::theme::color::hex(&config().colors.primary));
        assert!(v.contains_key("--accent-50") && v.contains_key("--danger-900"));
        assert!(v["--font-body"].contains(&config().fonts.body));
        assert!(v["--radius"].starts_with("min("));
    }

    #[wasm_bindgen_test]
    fn fonts_url_lists_every_family_once() {
        let url = fonts_url(config());
        assert!(url.starts_with("https://fonts.googleapis.com/css?family="));
        assert!(url.ends_with("&display=swap"));
        assert_eq!(encode("Open Sans"), "Open+Sans");
    }
}

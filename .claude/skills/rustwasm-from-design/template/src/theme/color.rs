//! Colour math: same algorithm as the design-system build, so edited config colours give identical scales.

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Rgb {
    pub r: f64,
    pub g: f64,
    pub b: f64,
    pub a: f64,
}

/// Parses `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb(…)` and `rgba(…)`.
pub fn parse(c: &str) -> Option<Rgb> {
    let s = c.trim();
    if let Some(h) = s.strip_prefix('#') {
        if !(3..=8).contains(&h.len()) || !h.chars().all(|c| c.is_ascii_hexdigit()) {
            return None;
        }
        let h: String = if h.len() <= 4 { h.chars().flat_map(|c| [c, c]).collect() } else { h.to_string() };
        let byte = |i: usize| h.get(i..i + 2).and_then(|x| u8::from_str_radix(x, 16).ok()).map(f64::from);
        return Some(Rgb { r: byte(0)?, g: byte(2)?, b: byte(4)?, a: if h.len() == 8 { byte(6)? / 255.0 } else { 1.0 } });
    }
    let lower = s.to_ascii_lowercase();
    let inner = lower.strip_prefix("rgba(").or_else(|| lower.strip_prefix("rgb("))?.strip_suffix(')')?;
    let p: Vec<f64> = inner
        .split(|c: char| c == ',' || c == '/' || c.is_whitespace())
        .filter(|x| !x.is_empty())
        .map(|v| match v.strip_suffix('%') {
            Some(pct) => pct.parse::<f64>().unwrap_or(0.0) * 2.55,
            None => v.parse::<f64>().unwrap_or(0.0),
        })
        .collect();
    if p.len() < 3 {
        return None;
    }
    let a = match p.get(3) {
        None => 1.0,
        Some(&a) if a > 1.0 => a / 255.0,
        Some(&a) => a,
    };
    Some(Rgb { r: p[0], g: p[1], b: p[2], a })
}

fn h2(v: f64) -> String {
    format!("{:02X}", v.clamp(0.0, 255.0).round() as u8)
}

pub fn to_hex(c: Rgb) -> String {
    format!("#{}{}{}", h2(c.r), h2(c.g), h2(c.b))
}

/// Normalises any parsable colour to `#RRGGBB` (unparsable values are returned unchanged).
pub fn hex(c: &str) -> String {
    parse(c).map(to_hex).unwrap_or_else(|| c.to_string())
}

pub fn mix(a: &str, b: &str, t: f64) -> String {
    match (parse(a), parse(b)) {
        (Some(x), Some(y)) => to_hex(Rgb { r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t, a: 1.0 }),
        _ => a.to_string(),
    }
}

/// Relative luminance (WCAG).
pub fn lum(c: &str) -> f64 {
    let Some(p) = parse(c) else { return 0.0 };
    let f = |v: f64| {
        let v = v / 255.0;
        if v <= 0.03928 {
            v / 12.92
        } else {
            ((v + 0.055) / 1.055).powf(2.4)
        }
    };
    0.2126 * f(p.r) + 0.7152 * f(p.g) + 0.0722 * f(p.b)
}

pub fn contrast(a: &str, b: &str) -> f64 {
    let (x, y) = (lum(a), lum(b));
    (x.max(y) + 0.05) / (x.min(y) + 0.05)
}

pub fn is_dark(c: &str) -> bool {
    lum(c) < 0.18
}

/// Text colour (dark or light) with the best contrast on `bg`.
pub fn on_color(bg: &str, dark: &str, light: &str) -> String {
    if contrast(bg, light) >= contrast(bg, dark) {
        light.to_string()
    } else {
        dark.to_string()
    }
}

/// Darkens/lightens `fg` until it reaches `min` contrast on `bg`.
pub fn ensure_contrast(fg: &str, bg: &str, min: f64) -> String {
    if contrast(fg, bg) >= min {
        return hex(fg);
    }
    let target = if is_dark(bg) { "#FFFFFF" } else { "#000000" };
    let mut t = 0.05;
    while t <= 1.0 {
        let c = mix(fg, target, t);
        if contrast(&c, bg) >= min {
            return c;
        }
        t += 0.05;
    }
    target.to_string()
}

pub const STEPS: [u16; 10] = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

/// 50–900 scale of a base colour (500 = the colour itself).
pub fn scale(c: &str) -> Vec<(u16, String)> {
    STEPS
        .iter()
        .map(|&k| {
            let v = match k {
                50 => mix(c, "#fff", 0.92),
                100 => mix(c, "#fff", 0.84),
                200 => mix(c, "#fff", 0.68),
                300 => mix(c, "#fff", 0.48),
                400 => mix(c, "#fff", 0.24),
                600 => mix(c, "#000", 0.14),
                700 => mix(c, "#000", 0.3),
                800 => mix(c, "#000", 0.46),
                900 => mix(c, "#000", 0.62),
                _ => hex(c),
            };
            (k, v)
        })
        .collect()
}

pub fn step(scale: &[(u16, String)], k: u16) -> &str {
    scale.iter().find(|(s, _)| *s == k).map(|(_, v)| v.as_str()).unwrap_or("#888888")
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn parses_hex_and_rgb() {
        assert_eq!(hex("#abc"), "#AABBCC");
        assert_eq!(hex("rgb(255, 0, 128)"), "#FF0080");
        assert_eq!(parse("#11223380").unwrap().a, 128.0 / 255.0);
        assert!(parse("nonsense").is_none());
    }

    #[wasm_bindgen_test]
    fn scale_has_ten_steps_with_the_base_at_500() {
        let s = scale("#0066CC");
        assert_eq!(s.len(), 10);
        assert_eq!(step(&s, 500), "#0066CC");
        assert!(lum(step(&s, 50)) > lum(step(&s, 900)));
    }

    #[wasm_bindgen_test]
    fn ensure_contrast_reaches_the_target() {
        let c = ensure_contrast("#FFCC00", "#FFFFFF", 4.5);
        assert!(contrast(&c, "#FFFFFF") >= 4.5);
        assert_eq!(on_color("#000000", "#111111", "#FFFFFF"), "#FFFFFF");
    }
}

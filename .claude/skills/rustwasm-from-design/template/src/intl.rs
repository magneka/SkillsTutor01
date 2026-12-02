//! Thin wrappers around the browser's `Intl` (ICU): locale-aware sorting, number and date formatting.
//! Create a formatter once and reuse it; every call crosses into JavaScript.
use js_sys::{Array, Date, Function, Intl, Object, Reflect};
use std::cmp::Ordering;
use wasm_bindgen::JsValue;

/// Build an options object: `opts(&[("minimumFractionDigits", 2.into())])`.
pub fn opts(pairs: &[(&str, JsValue)]) -> Object {
    let o = Object::new();
    for (k, v) in pairs {
        let _ = Reflect::set(&o, &JsValue::from_str(k), v);
    }
    o
}

fn locales(locale: &str) -> Array {
    Array::of1(&JsValue::from_str(locale))
}

/// `Intl.Collator(locale, { sensitivity: 'base', numeric: true })`: nb/nn put Æ Ø Å after Z, en sorts Å with A.
pub struct Collator(Function);

impl Collator {
    pub fn new(locale: &str) -> Self {
        let c = Intl::Collator::new(&locales(locale), &opts(&[("sensitivity", "base".into()), ("numeric", true.into())]));
        Self(c.compare())
    }
    pub fn compare(&self, a: &str, b: &str) -> Ordering {
        let r = self.0.call2(&JsValue::NULL, &JsValue::from_str(a), &JsValue::from_str(b)).ok().and_then(|v| v.as_f64()).unwrap_or(0.0);
        r.partial_cmp(&0.0).unwrap_or(Ordering::Equal)
    }
}

/// `Intl.NumberFormat`.
pub struct NumberFormat(Function);

impl NumberFormat {
    pub fn new(locale: &str, options: &[(&str, JsValue)]) -> Self {
        Self(Intl::NumberFormat::new(&locales(locale), &opts(options)).format())
    }
    /// Plain number with the locale's grouping (1 284 / 1,284).
    pub fn plain(locale: &str) -> Self {
        Self::new(locale, &[])
    }
    /// Always two decimals (money).
    pub fn money(locale: &str) -> Self {
        Self::new(locale, &[("minimumFractionDigits", 2.into()), ("maximumFractionDigits", 2.into())])
    }
    pub fn format(&self, v: f64) -> String {
        self.0.call1(&JsValue::NULL, &JsValue::from_f64(v)).ok().and_then(|s| s.as_string()).unwrap_or_else(|| v.to_string())
    }
}

/// `Intl.DateTimeFormat`.
pub struct DateFormat(Function);

impl DateFormat {
    pub fn new(locale: &str, options: &[(&str, JsValue)]) -> Self {
        Self(Intl::DateTimeFormat::new(&locales(locale), &opts(options)).format())
    }
    /// Formats an ISO date (`2024-05-17`).
    pub fn format_iso(&self, iso: &str) -> String {
        self.format_date(&Date::new(&JsValue::from_str(iso)))
    }
    pub fn format_date(&self, d: &Date) -> String {
        self.0.call1(&JsValue::NULL, d).ok().and_then(|s| s.as_string()).unwrap_or_default()
    }
}

/// Narrow month names (J F M …) for chart axes.
pub fn narrow_months(locale: &str) -> Vec<String> {
    let f = DateFormat::new(locale, &[("month", "narrow".into())]);
    (0..12).map(|m| f.format_date(&Date::new_with_year_month_day(2025, m, 1))).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn collation_follows_the_language() {
        let nb = Collator::new("nb-NO");
        assert_eq!(nb.compare("Åse", "Zara"), Ordering::Greater);
        assert_eq!(nb.compare("Ærlend", "Øystein"), Ordering::Less);
        assert_eq!(Collator::new("en-GB").compare("Åse", "Zara"), Ordering::Less);
        assert_eq!(nb.compare("item 2", "item 10"), Ordering::Less, "numeric collation");
    }

    #[wasm_bindgen_test]
    fn numbers_and_dates_use_the_locale() {
        assert_eq!(NumberFormat::money("nb-NO").format(2001.0), "2\u{a0}001,00");
        assert_eq!(NumberFormat::money("en-GB").format(2001.0), "2,001.00");
        assert_eq!(narrow_months("en-GB").len(), 12);
    }
}

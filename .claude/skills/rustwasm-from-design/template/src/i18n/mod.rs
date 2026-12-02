//! i18next-style translations: all text lives in JSON.
//! Shared texts: `src/i18n/locales/<lang>.json` (namespace "common").
//! Each page has its own namespace from the `nb/nn/en.json` files in its folder (see [`use_t`]).
//! Supports nested keys (`a.b`), `{{name}}` interpolation, `_one`/`_other` plurals (by `count`)
//! and `ns:key` to read another namespace. Fallback order: chosen language, nb, en.
use crate::stores::language::{use_language, Language};
use serde_json::Value;
use std::cell::RefCell;
use std::collections::HashMap;
use std::fmt::Display;
use std::rc::Rc;
use yew::prelude::*;

/// The JSON files of one namespace: `[nb, nn, en]`.
pub type Bundle = [&'static str; 3];

const COMMON: Bundle = [include_str!("locales/nb.json"), include_str!("locales/nn.json"), include_str!("locales/en.json")];

thread_local! {
    static RESOURCES: RefCell<HashMap<(Language, String), Rc<Value>>> = RefCell::new(HashMap::new());
}

/// Registers a namespace (parsed once).
pub fn register(ns: &str, bundle: &Bundle) {
    RESOURCES.with(|r| {
        let mut r = r.borrow_mut();
        for (lang, json) in [Language::Nb, Language::Nn, Language::En].into_iter().zip(bundle.iter()) {
            r.entry((lang, ns.to_string())).or_insert_with(|| Rc::new(serde_json::from_str(json).unwrap_or_else(|e| panic!("invalid {ns} {} json: {e}", lang.code()))));
        }
    });
}

fn lookup(lang: Language, ns: &str, key: &str) -> Option<String> {
    let root = RESOURCES.with(|r| r.borrow().get(&(lang, ns.to_string())).cloned())?;
    let mut v: &Value = &root;
    for part in key.split('.') {
        v = v.get(part)?;
    }
    v.as_str().map(str::to_string)
}

fn interpolate(s: &str, args: &[(&str, String)]) -> String {
    let mut out = s.to_string();
    for (k, v) in args {
        out = out.replace(&format!("{{{{{k}}}}}"), v);
    }
    out
}

/// Translate `key` (or `ns:key`) for `lang`, searching `namespaces` in order.
pub fn translate(lang: Language, namespaces: &[&str], key: &str, args: &[(&str, String)]) -> String {
    register("common", &COMMON);
    let (nss, key): (Vec<&str>, &str) = match key.split_once(':') {
        Some((ns, k)) => (vec![ns], k),
        None => (namespaces.to_vec(), key),
    };
    let plural = args.iter().find(|(k, _)| *k == "count").map(|(_, v)| if v.trim() == "1" { "_one" } else { "_other" });
    let mut langs = vec![lang];
    for l in [Language::Nb, Language::En] {
        if !langs.contains(&l) {
            langs.push(l);
        }
    }
    // like i18next: namespaces first, then fallback languages
    for ns in &nss {
        for l in &langs {
            if let Some(p) = plural {
                if let Some(s) = lookup(*l, ns, &format!("{key}{p}")) {
                    return interpolate(&s, args);
                }
            }
            if let Some(s) = lookup(*l, ns, key) {
                return interpolate(&s, args);
            }
        }
    }
    key.to_string()
}

/// A translator bound to a language and a namespace (page namespace first, then "common").
#[derive(Clone, PartialEq, Debug)]
pub struct T {
    pub lang: Language,
    ns: &'static str,
}

impl T {
    pub fn new(lang: Language, ns: &'static str) -> Self {
        Self { lang, ns }
    }
    fn namespaces(&self) -> Vec<&'static str> {
        if self.ns == "common" {
            vec!["common"]
        } else {
            vec![self.ns, "common"]
        }
    }
    /// `t.t("title")`, `t.t("common:actions.save")`
    pub fn t(&self, key: &str) -> String {
        translate(self.lang, &self.namespaces(), key, &[])
    }
    /// With values: `t.f("form.minLength", &[("n", &3)])`
    pub fn f(&self, key: &str, args: &[(&str, &dyn Display)]) -> String {
        let args: Vec<(&str, String)> = args.iter().map(|(k, v)| (*k, v.to_string())).collect();
        translate(self.lang, &self.namespaces(), key, &args)
    }
    /// With owned string values (e.g. a form error's parameters).
    pub fn with(&self, key: &str, args: &[(&str, String)]) -> String {
        translate(self.lang, &self.namespaces(), key, args)
    }
    /// The Intl locale of the language (nb-NO, nn-NO, en-GB).
    pub fn locale(&self) -> &'static str {
        self.lang.locale()
    }
}

/// Translator for a page: registers its JSON files and re-renders the component when the language changes.
#[hook]
pub fn use_t(ns: &'static str, bundle: &'static Bundle) -> T {
    register(ns, bundle);
    T::new(use_language().current, ns)
}

/// Translator for the shared ("common") texts.
#[hook]
pub fn use_common() -> T {
    T::new(use_language().current, "common")
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasm_bindgen_test::wasm_bindgen_test;

    const PAGE: Bundle = [r#"{"title":"Tittel","n":{"x":"{{a}} og {{b}}"}}"#, r#"{"title":"Tittel nn"}"#, r#"{"title":"Title"}"#];

    #[wasm_bindgen_test]
    fn nested_keys_interpolation_and_namespaces() {
        register("demo", &PAGE);
        let nb = T::new(Language::Nb, "demo");
        assert_eq!(nb.t("title"), "Tittel");
        assert_eq!(nb.f("n.x", &[("a", &1), ("b", &"to")]), "1 og to");
        assert_eq!(nb.t("common:actions.save"), translate(Language::Nb, &["common"], "actions.save", &[]));
        assert_eq!(nb.t("actions.save"), nb.t("common:actions.save"), "falls back to common");
    }

    #[wasm_bindgen_test]
    fn plurals_and_language_fallback() {
        register("demo", &PAGE);
        let en = T::new(Language::En, "demo");
        assert_eq!(en.f("table.rowsCount", &[("count", &1)]), "1 row");
        assert_eq!(en.f("table.rowsCount", &[("count", &5)]), "5 rows");
        assert_eq!(T::new(Language::En, "demo").t("n.x"), "{{a}} og {{b}}", "missing en text falls back to nb");
        assert_eq!(en.t("no.such.key"), "no.such.key");
    }

    #[wasm_bindgen_test]
    fn every_language_file_has_the_same_keys() {
        fn keys(v: &Value, p: &str, out: &mut Vec<String>) {
            if let Some(o) = v.as_object() {
                for (k, x) in o {
                    keys(x, &format!("{p}{k}."), out);
                }
            } else {
                out.push(p.trim_end_matches('.').to_string());
            }
        }
        let all: Vec<Vec<String>> = COMMON
            .iter()
            .map(|j| {
                let mut k = vec![];
                keys(&serde_json::from_str(j).unwrap(), "", &mut k);
                k.sort();
                k
            })
            .collect();
        assert_eq!(all[0], all[1]);
        assert_eq!(all[0], all[2]);
    }
}

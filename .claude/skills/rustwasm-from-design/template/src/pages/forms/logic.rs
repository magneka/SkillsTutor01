use crate::forms::{is_email, values, ErrorMsg, FormErrors};
use crate::i18n::Bundle;
use crate::stores::forms::{FieldValue, FormValues};

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

pub const PEOPLE: [&str; 10] =
    ["Ada Lovelace", "Alan Turing", "Grace Hopper", "Margaret Hamilton", "Barbara Liskov", "Dennis Ritchie", "Radia Perlman", "Katherine Johnson", "Donald Knuth", "Hedy Lamarr"];
pub const COLUMNS: [&str; 9] = ["id", "name", "role", "status", "projects", "joined", "email", "phone", "location"];
pub const COUNTRIES: [&str; 4] = ["no", "se", "dk", "fi"];
pub const SKILLS: [&str; 5] = ["Design", "Frontend", "Backend", "Data", "DevOps"];
pub const PERMS: [&str; 5] = ["read", "write", "delete", "share", "admin"];

pub fn initial() -> FormValues {
    let text = |k: &str, v: &str| (k.to_string(), FieldValue::Text(v.into()));
    let list = |k: &str| (k.to_string(), FieldValue::List(vec![]));
    let mut v = values(&[]);
    v.extend([
        text("name", ""),
        text("email", ""),
        text("password", ""),
        text("phone", ""),
        text("team", "5"),
        text("start", ""),
        text("website", ""),
        text("country", ""),
        text("message", ""),
        text("contact", ""),
    ]);
    v.extend([list("skills"), list("members"), list("interests"), list("prefs"), list("terms")]);
    v
}

/// Returns i18n keys (common:form.*) for each invalid field.
pub fn validate(v: &FormValues) -> FormErrors {
    let s = |k: &str| v.get(k).map(|x| x.as_text().to_string()).unwrap_or_default();
    let l = |k: &str| v.get(k).map(FieldValue::as_list).unwrap_or_default();
    let mut e = FormErrors::new();
    let name = s("name");
    if name.trim().is_empty() {
        e.insert("name", ErrorMsg::new("form.required"));
    } else if name.trim().chars().count() < 2 {
        e.insert("name", ErrorMsg::with("form.minLength", &[("n", &2)]));
    }
    let email = s("email");
    if email.trim().is_empty() {
        e.insert("email", ErrorMsg::new("form.required"));
    } else if !is_email(&email) {
        e.insert("email", ErrorMsg::new("form.email"));
    }
    let pw = s("password");
    if pw.is_empty() {
        e.insert("password", ErrorMsg::new("form.required"));
    } else if pw.chars().count() < 8 {
        e.insert("password", ErrorMsg::with("form.minLength", &[("n", &8)]));
    }
    let phone = s("phone");
    if !phone.is_empty() && !(phone.chars().count() >= 8 && phone.chars().all(|c| c.is_ascii_digit() || c == ' ' || c == '+')) {
        e.insert("phone", ErrorMsg::new("form.pattern"));
    }
    if !s("team").trim().parse::<f64>().is_ok_and(|n| (1.0..=500.0).contains(&n)) {
        e.insert("team", ErrorMsg::with("form.range", &[("min", &1), ("max", &500)]));
    }
    if s("start").is_empty() {
        e.insert("start", ErrorMsg::new("form.required"));
    }
    let web = s("website");
    let valid_url = web
        .strip_prefix("https://")
        .or_else(|| web.strip_prefix("http://"))
        .is_some_and(|rest| !rest.contains(char::is_whitespace) && rest.split_once('.').is_some_and(|(a, b)| !a.is_empty() && !b.is_empty()));
    if !web.is_empty() && !valid_url {
        e.insert("website", ErrorMsg::new("form.pattern"));
    }
    if s("country").is_empty() {
        e.insert("country", ErrorMsg::new("form.choose"));
    }
    if l("members").is_empty() {
        e.insert("members", ErrorMsg::new("form.chooseOne"));
    }
    let msg = s("message");
    if msg.trim().chars().count() < 10 {
        e.insert("message", if msg.is_empty() { ErrorMsg::new("form.required") } else { ErrorMsg::with("form.minLength", &[("n", &10)]) });
    }
    if s("contact").is_empty() {
        e.insert("contact", ErrorMsg::new("form.choose"));
    }
    if !l("terms").iter().any(|x| x == "yes") {
        e.insert("terms", ErrorMsg::new("form.terms"));
    }
    e
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasm_bindgen_test::wasm_bindgen_test;

    fn valid() -> FormValues {
        let mut v = initial();
        for (k, x) in [
            ("name", "Kari Nordmann"),
            ("email", "kari@example.com"),
            ("password", "hemmelig1"),
            ("start", "2025-01-01"),
            ("country", "no"),
            ("message", "Hei, dette er en melding."),
            ("contact", "email"),
        ] {
            v.insert(k.into(), x.into());
        }
        v.insert("members".into(), FieldValue::List(vec!["Ada Lovelace".into()]));
        v.insert("terms".into(), FieldValue::List(vec!["yes".into()]));
        v
    }

    #[wasm_bindgen_test]
    fn the_empty_form_is_invalid_and_a_filled_one_valid() {
        let e = validate(&initial());
        for k in ["name", "email", "password", "start", "country", "members", "message", "contact", "terms"] {
            assert!(e.contains_key(k), "{k} should be required");
        }
        assert!(!e.contains_key("team") && !e.contains_key("phone") && !e.contains_key("website"));
        assert_eq!(validate(&valid()), FormErrors::new());
    }

    #[wasm_bindgen_test]
    fn field_rules() {
        let check = |k: &str, val: &str| {
            let mut v = valid();
            v.insert(k.into(), val.into());
            validate(&v).get(k).map(|e| e.key)
        };
        assert_eq!(check("name", "K"), Some("form.minLength"));
        assert_eq!(check("email", "kari@"), Some("form.email"));
        assert_eq!(check("password", "kort"), Some("form.minLength"));
        assert_eq!(check("phone", "12ab5678"), Some("form.pattern"));
        assert_eq!(check("phone", "+47 123 45 678"), None);
        assert_eq!(check("team", "501"), Some("form.range"));
        assert_eq!(check("website", "www.uc.no"), Some("form.pattern"));
        assert_eq!(check("website", "https://www.uc.no"), None);
    }
}

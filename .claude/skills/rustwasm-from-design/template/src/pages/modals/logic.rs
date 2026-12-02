use crate::forms::{is_email, values, ErrorMsg, FormErrors};
use crate::i18n::Bundle;
use crate::stores::forms::FormValues;

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum DialogKind {
    OkCancel,
    Confirm,
    Alert,
    Form,
}

pub const ROLES: [&str; 3] = ["viewer", "editor", "admin"];

pub fn initial() -> FormValues {
    values(&[("name", "".into()), ("email", "".into()), ("role", "".into())])
}

pub fn validate(v: &FormValues) -> FormErrors {
    let s = |k: &str| v.get(k).map(|x| x.as_text().to_string()).unwrap_or_default();
    let mut e = FormErrors::new();
    let name = s("name");
    if name.trim().chars().count() < 2 {
        e.insert("name", if name.is_empty() { ErrorMsg::new("form.required") } else { ErrorMsg::with("form.minLength", &[("n", &2)]) });
    }
    let email = s("email");
    if !is_email(&email) {
        e.insert("email", ErrorMsg::new(if email.is_empty() { "form.required" } else { "form.email" }));
    }
    if s("role").is_empty() {
        e.insert("role", ErrorMsg::new("form.choose"));
    }
    e
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn invite_form_rules() {
        assert_eq!(validate(&initial()).len(), 3);
        let v = values(&[("name", "Ada".into()), ("email", "ada@example.com".into()), ("role", "admin".into())]);
        assert!(validate(&v).is_empty());
        let v = values(&[("name", "A".into()), ("email", "ada@".into()), ("role", "admin".into())]);
        let e = validate(&v);
        assert_eq!((e["name"].key, e["email"].key), ("form.minLength", "form.email"));
    }
}

//! Form state lives in the forms store while you type, so a half-filled form is still there when you come back.
//! Errors are only shown for touched fields; `is_valid()` drives the disabled state of the save button.
use crate::i18n::T;
use crate::stores::forms::{use_forms, FieldValue, FormValues, FormsAction};
use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;
use yew::prelude::*;

/// An i18n key (in "common") plus its parameters, e.g. `form.minLength` with `n = 8`.
#[derive(Clone, PartialEq, Debug)]
pub struct ErrorMsg {
    pub key: &'static str,
    pub args: Vec<(&'static str, String)>,
}

impl ErrorMsg {
    pub fn new(key: &'static str) -> Self {
        Self { key, args: vec![] }
    }
    pub fn with(key: &'static str, args: &[(&'static str, &dyn std::fmt::Display)]) -> Self {
        Self { key, args: args.iter().map(|(k, v)| (*k, v.to_string())).collect() }
    }
    /// The translated message.
    pub fn text(&self, t: &T) -> String {
        t.with(&format!("common:{}", self.key), &self.args)
    }
}

/// field → error, for every invalid field.
pub type FormErrors = BTreeMap<&'static str, ErrorMsg>;
pub type Validate = fn(&FormValues) -> FormErrors;

#[derive(Clone, PartialEq, Debug, Default)]
struct Touched(BTreeSet<String>);

enum TouchAction {
    Touch(String),
    All(Vec<String>),
    Clear,
}

impl Reducible for Touched {
    type Action = TouchAction;
    fn reduce(self: Rc<Self>, action: TouchAction) -> Rc<Self> {
        let mut s = (*self).clone();
        match action {
            TouchAction::Touch(k) => {
                s.0.insert(k);
            }
            TouchAction::All(keys) => s.0.extend(keys),
            TouchAction::Clear => s.0.clear(),
        }
        Rc::new(s)
    }
}

#[derive(Clone)]
pub struct Form {
    id: &'static str,
    initial: FormValues,
    pub values: FormValues,
    pub errors: Rc<FormErrors>,
    touched: UseReducerHandle<Touched>,
    store: UseReducerDispatcher<crate::stores::forms::FormsState>,
}

impl Form {
    pub fn text(&self, key: &str) -> String {
        self.values.get(key).map(|v| v.as_text().to_string()).unwrap_or_default()
    }
    pub fn list(&self, key: &str) -> Vec<String> {
        self.values.get(key).map(FieldValue::as_list).unwrap_or_default()
    }
    pub fn is_valid(&self) -> bool {
        self.errors.is_empty()
    }
    /// The error of a field, once it has been touched.
    pub fn visible_error(&self, key: &str) -> Option<&ErrorMsg> {
        if self.touched.0.contains(key) {
            self.errors.get(key)
        } else {
            None
        }
    }
    /// Translated error for a field (only once touched).
    pub fn error_text(&self, key: &str, t: &T) -> Option<AttrValue> {
        self.visible_error(key).map(|e| AttrValue::from(e.text(t)))
    }
    /// Number of visible (touched) errors.
    pub fn error_count(&self) -> usize {
        self.errors.keys().filter(|k| self.touched.0.contains(**k)).count()
    }
    pub fn set_value(&self, key: &str, value: impl Into<FieldValue>) {
        self.store.dispatch(FormsAction::SetField { form: self.id.into(), key: key.into(), value: value.into(), base: self.initial.clone() });
        self.touched.dispatch(TouchAction::Touch(key.into()));
    }
    /// onChange callback for a field.
    pub fn on<V: Into<FieldValue> + 'static>(&self, key: &'static str) -> Callback<V> {
        let f = self.clone();
        Callback::from(move |v: V| f.set_value(key, v))
    }
    pub fn touch(&self, key: &str) {
        self.touched.dispatch(TouchAction::Touch(key.into()));
    }
    pub fn touch_all(&self) {
        self.touched.dispatch(TouchAction::All(self.values.keys().cloned().collect()));
    }
    /// Back to the initial values.
    pub fn reset(&self) {
        self.store.dispatch(FormsAction::ResetDraft(self.id.into()));
        self.touched.dispatch(TouchAction::Clear);
    }
    /// Back to the last saved values.
    pub fn cancel(&self) {
        self.store.dispatch(FormsAction::DiscardDraft(self.id.into()));
        self.touched.dispatch(TouchAction::Clear);
    }
    pub fn save(&self) {
        self.store.dispatch(FormsAction::Save(self.id.into(), self.values.clone()));
        self.touched.dispatch(TouchAction::Clear);
    }
}

/// `let form = use_form("profile", initial, validate);`
#[hook]
pub fn use_form(id: &'static str, initial: fn() -> FormValues, validate: Validate) -> Form {
    let store = use_forms();
    let touched = use_reducer(Touched::default);
    let initial = initial();
    let mut values = initial.clone();
    if let Some(d) = store.drafts.get(id) {
        values.extend(d.iter().map(|(k, v)| (k.clone(), v.clone())));
    }
    let errors = Rc::new(validate(&values));
    Form { id, initial, values, errors, touched, store: store.dispatcher() }
}

/// Builds form values: `values(&[("name", "".into()), ("skills", FieldValue::List(vec![]))])`
pub fn values(pairs: &[(&str, FieldValue)]) -> FormValues {
    pairs.iter().map(|(k, v)| (k.to_string(), v.clone())).collect()
}

/// Simple email check (something@something.tld, no spaces).
pub fn is_email(s: &str) -> bool {
    let Some((user, domain)) = s.split_once('@') else { return false };
    !user.is_empty()
        && !s.contains(char::is_whitespace)
        && !domain.contains('@')
        && domain.split_once('.').is_some_and(|(a, b)| !a.is_empty() && !b.is_empty() && !b.ends_with('.'))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::stores::forms::FormsState;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    fn email_check() {
        assert!(is_email("kari@example.com"));
        assert!(!is_email("kari@example"));
        assert!(!is_email("ka ri@example.com"));
        assert!(!is_email("@example.com"));
    }

    #[wasm_bindgen_test]
    fn drafts_are_kept_cancel_goes_back_to_saved_and_reset_to_initial() {
        let base = values(&[("name", "".into())]);
        let set = |v: &str| FormsAction::SetField { form: "f".into(), key: "name".into(), value: v.into(), base: base.clone() };
        let s = Rc::new(FormsState::default()).reduce(set("Kari"));
        assert_eq!(s.drafts["f"]["name"], "Kari".into());
        let s = s.clone().reduce(FormsAction::Save("f".into(), s.drafts["f"].clone())).reduce(set("Ola"));
        let cancelled = s.clone().reduce(FormsAction::DiscardDraft("f".into()));
        assert_eq!(cancelled.drafts["f"]["name"], "Kari".into());
        assert!(!s.reduce(FormsAction::ResetDraft("f".into())).drafts.contains_key("f"));
    }

    #[wasm_bindgen_test]
    fn error_messages_are_translated_with_parameters() {
        let t = T::new(crate::stores::language::Language::En, "common");
        assert_eq!(ErrorMsg::with("form.minLength", &[("n", &3)]).text(&t), "Enter at least 3 characters.");
    }
}

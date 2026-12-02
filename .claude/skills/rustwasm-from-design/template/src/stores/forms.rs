//! Form drafts and saved values per form id.
//! Drafts survive leaving the page and coming back; cancel = back to last saved, reset = back to initial.
use std::collections::{BTreeMap, HashMap};
use std::rc::Rc;
use yew::prelude::*;

/// A field value: text (inputs, radio, single select) or a list (checkboxes, multi select, dual list).
#[derive(Clone, PartialEq, Debug)]
pub enum FieldValue {
    Text(String),
    List(Vec<String>),
}

impl FieldValue {
    pub fn as_text(&self) -> &str {
        match self {
            FieldValue::Text(s) => s,
            FieldValue::List(_) => "",
        }
    }
    pub fn as_list(&self) -> Vec<String> {
        match self {
            FieldValue::List(v) => v.clone(),
            FieldValue::Text(s) if s.is_empty() => vec![],
            FieldValue::Text(s) => vec![s.clone()],
        }
    }
}

impl From<&str> for FieldValue {
    fn from(s: &str) -> Self {
        FieldValue::Text(s.to_string())
    }
}
impl From<String> for FieldValue {
    fn from(s: String) -> Self {
        FieldValue::Text(s)
    }
}
impl From<Vec<String>> for FieldValue {
    fn from(v: Vec<String>) -> Self {
        FieldValue::List(v)
    }
}

pub type FormValues = BTreeMap<String, FieldValue>;

#[derive(Clone, PartialEq, Debug, Default)]
pub struct FormsState {
    /// What the user is typing, kept per form.
    pub drafts: HashMap<String, FormValues>,
    /// Last saved values per form.
    pub saved: HashMap<String, FormValues>,
}

pub enum FormsAction {
    /// Set one field; `base` (the initial values) is used when the form has no draft yet.
    SetField {
        form: String,
        key: String,
        value: FieldValue,
        base: FormValues,
    },
    Save(String, FormValues),
    /// Back to the initial values (reset button).
    ResetDraft(String),
    /// Throw away unsaved typing, back to the last saved values (cancel button).
    DiscardDraft(String),
}

impl Reducible for FormsState {
    type Action = FormsAction;
    fn reduce(self: Rc<Self>, action: Self::Action) -> Rc<Self> {
        let mut s = (*self).clone();
        match action {
            FormsAction::SetField { form, key, value, base } => {
                s.drafts.entry(form).or_insert(base).insert(key, value);
            }
            FormsAction::Save(form, values) => {
                s.saved.insert(form.clone(), values.clone());
                s.drafts.insert(form, values);
            }
            FormsAction::ResetDraft(form) => {
                s.drafts.remove(&form);
            }
            FormsAction::DiscardDraft(form) => match s.saved.get(&form).cloned() {
                Some(saved) => {
                    s.drafts.insert(form, saved);
                }
                None => {
                    s.drafts.remove(&form);
                }
            },
        }
        Rc::new(s)
    }
}

pub type FormsStore = UseReducerHandle<FormsState>;

#[hook]
pub fn use_forms() -> FormsStore {
    use_context::<FormsStore>().expect("wrap the app in <StoreProvider>")
}

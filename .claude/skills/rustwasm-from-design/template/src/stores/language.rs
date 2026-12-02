//! The chosen language (nb default). Changing it re-renders every translated text without a reload.
use serde::Deserialize;
use std::rc::Rc;
use yew::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Language {
    Nb,
    Nn,
    En,
}

impl Language {
    pub fn code(self) -> &'static str {
        match self {
            Language::Nb => "nb",
            Language::Nn => "nn",
            Language::En => "en",
        }
    }
    /// Intl locale for number, date and sorting rules.
    pub fn locale(self) -> &'static str {
        match self {
            Language::Nb => "nb-NO",
            Language::Nn => "nn-NO",
            Language::En => "en-GB",
        }
    }
    pub fn from_code(code: &str) -> Option<Self> {
        match code {
            "nb" => Some(Language::Nb),
            "nn" => Some(Language::Nn),
            "en" => Some(Language::En),
            _ => None,
        }
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct LanguageState {
    pub current: Language,
}

pub enum LanguageAction {
    Set(Language),
}

impl Reducible for LanguageState {
    type Action = LanguageAction;
    fn reduce(self: Rc<Self>, action: Self::Action) -> Rc<Self> {
        match action {
            LanguageAction::Set(l) if l != self.current => Rc::new(LanguageState { current: l }),
            _ => self,
        }
    }
}

pub type LanguageStore = UseReducerHandle<LanguageState>;

#[hook]
pub fn use_language() -> LanguageStore {
    use_context::<LanguageStore>().expect("wrap the app in <StoreProvider>")
}

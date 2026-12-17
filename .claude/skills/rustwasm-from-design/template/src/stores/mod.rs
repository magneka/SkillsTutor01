//! Shared state, one file per slice. Each slice is a `Reducible` provided as a context by [`StoreProvider`].
pub mod board;
pub mod demo_data;
pub mod forms;
pub mod language;
pub mod table;
pub mod ui;

use crate::theme::config;
use board::{BoardState, BoardStore};
use forms::{FormsState, FormsStore};
use language::{LanguageState, LanguageStore};
use table::{TableAction, TableState, TableStore};
use ui::{UiState, UiStore};
use yew::prelude::*;

#[derive(Properties, PartialEq)]
pub struct StoreProviderProps {
    #[prop_or_default]
    pub children: Html,
    /// Start language (default: from design.config.json).
    #[prop_or_default]
    pub language: Option<language::Language>,
}

/// Provides every store to the app (and to tests). Keeps `<html lang>` and the table's locale in step with the language.
#[function_component]
pub fn StoreProvider(props: &StoreProviderProps) -> Html {
    let language = use_reducer(|| LanguageState { current: props.language.unwrap_or(config().i18n.default_language) });
    let ui = use_reducer(UiState::default);
    let forms = use_reducer(FormsState::default);
    let table = use_reducer(TableState::default);
    let board = use_reducer(BoardState::default);
    {
        let table = table.dispatcher();
        use_effect_with(language.current, move |lang| {
            if let Some(html) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.document_element()) {
                let _ = html.set_attribute("lang", lang.code());
            }
            table.dispatch(TableAction::SetLocale(lang.locale().to_string()));
        });
    }
    html! {
        <ContextProvider<LanguageStore> context={language}>
            <ContextProvider<UiStore> context={ui}>
                <ContextProvider<FormsStore> context={forms}>
                    <ContextProvider<TableStore> context={table}>
                        <ContextProvider<BoardStore> context={board}>
                            { props.children.clone() }
                        </ContextProvider<BoardStore>>
                    </ContextProvider<TableStore>>
                </ContextProvider<FormsStore>>
            </ContextProvider<UiStore>>
        </ContextProvider<LanguageStore>>
    }
}

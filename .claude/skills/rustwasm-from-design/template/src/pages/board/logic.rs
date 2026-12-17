use crate::i18n::{Bundle, T};
use crate::stores::board::{BoardCard, BoardColumn};

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];

/// The status columns, with work-in-progress limits on "in progress" and "in review".
pub fn columns(t: &T) -> Vec<BoardColumn> {
    vec![
        BoardColumn::new("todo", t.t("col.todo"), None),
        BoardColumn::new("progress", t.t("col.progress"), Some(3)),
        BoardColumn::new("review", t.t("col.review"), Some(3)),
        BoardColumn::new("done", t.t("col.done"), None),
    ]
}

/// Card titles live in the page's language files, so the demo is translated too.
pub fn with_titles(cards: &[BoardCard], t: &T) -> Vec<BoardCard> {
    cards.iter().map(|c| BoardCard { title: c.title.clone().or_else(|| Some(t.t(&format!("cards.{}", c.id)))), ..c.clone() }).collect()
}

/// Esc after a keyboard move: the cards to put back in the store, without the translated titles.
pub fn without_titles(cards: Vec<BoardCard>) -> Vec<BoardCard> {
    cards.into_iter().map(|c| BoardCard { title: None, ..c }).collect()
}

/// Display name of an epic key (the key itself when there is no text for it).
pub fn epic_name(t: &T, e: &str) -> String {
    let key = format!("epics.{e}");
    let s = t.t(&key);
    if s == key {
        e.to_string()
    } else {
        s
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::i18n::register;
    use crate::stores::board::demo_cards;
    use crate::stores::language::Language;
    use wasm_bindgen_test::wasm_bindgen_test;

    fn t(lang: Language) -> T {
        register("board", &TEXT);
        T::new(lang, "board")
    }

    #[wasm_bindgen_test]
    fn every_demo_card_and_epic_has_a_title_in_every_language() {
        for lang in [Language::Nb, Language::Nn, Language::En] {
            let t = t(lang);
            for c in with_titles(&demo_cards(), &t) {
                assert!(!c.title.as_deref().unwrap_or("cards.").starts_with("cards."), "{} ({lang:?})", c.id);
                let e = c.epic.unwrap_or_else(|| "search".into());
                assert_ne!(epic_name(&t, &e), format!("epics.{e}"));
            }
        }
        assert_eq!(epic_name(&t(Language::En), "unknown"), "unknown");
        assert_eq!(epic_name(&t(Language::Nb), "search"), "Søk");
    }

    #[wasm_bindgen_test]
    fn columns_have_wip_limits_and_titles_are_not_stored() {
        let c = columns(&t(Language::En));
        assert_eq!(c.iter().map(|c| c.limit).collect::<Vec<_>>(), [None, Some(3), Some(3), None]);
        assert_eq!(c[1].label, "In progress");
        assert!(without_titles(with_titles(&demo_cards(), &t(Language::En))).iter().all(|c| c.title.is_none()));
    }
}

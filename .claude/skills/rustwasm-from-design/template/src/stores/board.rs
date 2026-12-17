//! Board state: cards, grouping, collapsed lanes and filter. Provided by `StoreProvider`, so moves are kept when you
//! leave the page. The `Board` component is presentational.
pub use crate::components::board::model::*;
use std::rc::Rc;
use yew::prelude::*;

/// Demo issues. Titles come from the page's language files (pages/board/*.json → cards.<id>), epics are keys (epics.<key>).
pub fn demo_cards() -> Vec<BoardCard> {
    use IssueType::*;
    use Priority::*;
    type Row = (&'static str, &'static str, IssueType, Priority, Option<&'static str>, Option<&'static str>, u32, &'static [&'static str]);
    const ROWS: [Row; 12] = [
        ("DS-101", "todo", Story, High, Some("Ada Lovelace"), Some("checkout"), 5, &["ux"]),
        ("DS-102", "progress", Bug, Highest, Some("Ada Lovelace"), Some("checkout"), 3, &[]),
        ("DS-103", "review", Task, Medium, Some("Ada Lovelace"), Some("checkout"), 2, &[]),
        ("DS-104", "progress", Story, Medium, Some("Alan Turing"), Some("onboarding"), 3, &["email"]),
        ("DS-105", "todo", Bug, High, Some("Alan Turing"), Some("onboarding"), 1, &[]),
        ("DS-106", "done", Story, Low, Some("Alan Turing"), Some("onboarding"), 8, &[]),
        ("DS-107", "progress", Story, High, Some("Grace Hopper"), Some("search"), 5, &["i18n"]),
        ("DS-108", "progress", Task, Medium, Some("Grace Hopper"), Some("search"), 3, &[]),
        ("DS-109", "done", Bug, Medium, Some("Grace Hopper"), Some("search"), 1, &[]),
        ("DS-110", "todo", Task, Low, None, None, 2, &["tech debt"]),
        ("DS-111", "todo", Story, Medium, None, Some("search"), 5, &[]),
        ("DS-112", "review", Task, High, Some("Margaret Hamilton"), Some("checkout"), 3, &["a11y"]),
    ];
    ROWS.iter()
        .map(|&(id, status, kind, priority, assignee, epic, points, labels)| BoardCard {
            priority: Some(priority),
            assignee: assignee.map(str::to_string),
            epic: epic.map(str::to_string),
            points: Some(points),
            labels: labels.iter().map(|l| l.to_string()).collect(),
            ..BoardCard::new(id, status, kind)
        })
        .collect()
}

#[derive(Clone, PartialEq, Debug)]
pub struct BoardState {
    pub cards: Rc<Vec<BoardCard>>,
    pub group_by: GroupBy,
    /// Lane values that are collapsed.
    pub collapsed: Vec<String>,
    pub filter: String,
}

impl Default for BoardState {
    fn default() -> Self {
        Self { cards: Rc::new(demo_cards()), group_by: GroupBy::Assignee, collapsed: vec![], filter: String::new() }
    }
}

pub enum BoardAction {
    MoveCard(BoardMove),
    /// Put the cards back (Esc while moving with the keyboard).
    RestoreCards(Vec<BoardCard>),
    SetGroupBy(GroupBy),
    ToggleLane(String),
    SetCollapsed(Vec<String>),
    SetFilter(String),
}

impl Reducible for BoardState {
    type Action = BoardAction;
    fn reduce(self: Rc<Self>, action: Self::Action) -> Rc<Self> {
        let mut s = (*self).clone();
        match action {
            BoardAction::MoveCard(m) => s.cards = Rc::new(moved(&s.cards, &m, s.group_by)),
            BoardAction::RestoreCards(cards) => s.cards = Rc::new(cards),
            BoardAction::SetGroupBy(g) => {
                s.group_by = g;
                s.collapsed.clear();
            }
            BoardAction::ToggleLane(v) => {
                if let Some(i) = s.collapsed.iter().position(|x| *x == v) {
                    s.collapsed.remove(i);
                } else {
                    s.collapsed.push(v);
                }
            }
            BoardAction::SetCollapsed(lanes) => s.collapsed = lanes,
            BoardAction::SetFilter(f) => s.filter = f,
        }
        Rc::new(s)
    }
}

pub type BoardStore = UseReducerHandle<BoardState>;

#[hook]
pub fn use_board() -> BoardStore {
    use_context::<BoardStore>().expect("wrap the app in <StoreProvider>")
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasm_bindgen_test::wasm_bindgen_test;

    fn status(s: &BoardState, id: &str) -> String {
        s.cards.iter().find(|c| c.id == id).map(|c| c.status.clone()).unwrap_or_default()
    }

    #[wasm_bindgen_test]
    fn moves_restores_regroups_and_collapses() {
        let before = Rc::new(BoardState::default());
        let s = before.clone().reduce(BoardAction::MoveCard(BoardMove { id: "DS-101".into(), status: "done".into(), lane: None, before_id: None }));
        assert_eq!(status(&s, "DS-101"), "done");
        assert_eq!(status(&before, "DS-101"), "todo", "the old state is untouched");
        let s = s.reduce(BoardAction::RestoreCards(before.cards.to_vec()));
        assert_eq!(status(&s, "DS-101"), "todo");
        let s = s.reduce(BoardAction::ToggleLane("Ada Lovelace".into()));
        assert_eq!(s.collapsed, ["Ada Lovelace"]);
        let s = s.reduce(BoardAction::SetGroupBy(GroupBy::Epic));
        assert_eq!((s.group_by, s.collapsed.len()), (GroupBy::Epic, 0));
        let s = s.reduce(BoardAction::SetFilter("søk".into())).reduce(BoardAction::SetCollapsed(vec!["search".into()]));
        assert_eq!((s.filter.as_str(), s.collapsed.clone()), ("søk", vec!["search".to_string()]));
    }

    #[wasm_bindgen_test]
    fn demo_cards_have_unique_ids_and_no_titles() {
        let c = demo_cards();
        assert_eq!(c.len(), 12);
        assert!(c.iter().all(|x| x.title.is_none()));
        let mut ids: Vec<&str> = c.iter().map(|x| x.id.as_str()).collect();
        ids.dedup();
        assert_eq!(ids.len(), 12);
    }
}

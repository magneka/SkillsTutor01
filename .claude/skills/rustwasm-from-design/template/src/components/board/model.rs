//! Board model: types and pure helpers (lane order, moves, keyboard), shared by the `Board` component and the board store.
use crate::intl::Collator;
use std::cmp::Ordering;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum IssueType {
    Story,
    Bug,
    Task,
}

impl IssueType {
    pub fn key(self) -> &'static str {
        match self {
            IssueType::Story => "story",
            IssueType::Bug => "bug",
            IssueType::Task => "task",
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Priority {
    Highest,
    High,
    Medium,
    Low,
}

impl Priority {
    /// Highest → low (the lane order).
    pub const ALL: [Priority; 4] = [Priority::Highest, Priority::High, Priority::Medium, Priority::Low];
    pub fn key(self) -> &'static str {
        match self {
            Priority::Highest => "highest",
            Priority::High => "high",
            Priority::Medium => "medium",
            Priority::Low => "low",
        }
    }
    pub fn parse(s: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|p| p.key() == s)
    }
}

/// The field the swimlanes are grouped by (`None`: one lane with every card).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum GroupBy {
    #[default]
    Assignee,
    Epic,
    Priority,
    None,
}

impl GroupBy {
    /// In the order of the toolbar's select.
    pub const ALL: [GroupBy; 4] = [GroupBy::Assignee, GroupBy::Epic, GroupBy::Priority, GroupBy::None];
    /// "" for none (also the select's option value).
    pub fn key(self) -> &'static str {
        match self {
            GroupBy::Assignee => "assignee",
            GroupBy::Epic => "epic",
            GroupBy::Priority => "priority",
            GroupBy::None => "",
        }
    }
    pub fn parse(s: &str) -> Self {
        Self::ALL.into_iter().find(|g| g.key() == s).unwrap_or(GroupBy::None)
    }
    pub fn is_none(self) -> bool {
        self == GroupBy::None
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct BoardCard {
    pub id: String,
    /// Column key.
    pub status: String,
    pub kind: IssueType,
    pub priority: Option<Priority>,
    pub assignee: Option<String>,
    pub epic: Option<String>,
    pub points: Option<u32>,
    pub labels: Vec<String>,
    /// Shown as is.
    pub title: Option<String>,
}

impl BoardCard {
    pub fn new(id: &str, status: &str, kind: IssueType) -> Self {
        Self { id: id.into(), status: status.into(), kind, priority: None, assignee: None, epic: None, points: None, labels: vec![], title: None }
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct BoardColumn {
    pub key: String,
    pub label: String,
    /// Work-in-progress limit.
    pub limit: Option<usize>,
}

impl BoardColumn {
    pub fn new(key: &str, label: impl Into<String>, limit: Option<usize>) -> Self {
        Self { key: key.into(), label: label.into(), limit }
    }
}

/// Move a card to a column (`status`) and lane, before another card or last.
#[derive(Clone, PartialEq, Debug)]
pub struct BoardMove {
    pub id: String,
    pub status: String,
    pub lane: Option<String>,
    pub before_id: Option<String>,
}

/// The value a card has for the grouped field ("" = none: Unassigned, No epic, ...).
pub fn lane_of(c: &BoardCard, g: GroupBy) -> String {
    match g {
        GroupBy::Assignee => c.assignee.clone().unwrap_or_default(),
        GroupBy::Epic => c.epic.clone().unwrap_or_default(),
        GroupBy::Priority => c.priority.map(|p| p.key().to_string()).unwrap_or_default(),
        GroupBy::None => String::new(),
    }
}

/// Lane values in display order: priorities highest → low, otherwise sorted for the locale (`Intl.Collator`), "none" last.
pub fn lanes_for(cards: &[BoardCard], g: GroupBy, locale: &str) -> Vec<String> {
    let mut vals: Vec<String> = vec![];
    for c in cards {
        let v = lane_of(c, g);
        if !vals.contains(&v) {
            vals.push(v);
        }
    }
    if g == GroupBy::Priority {
        let rank = |v: &str| Priority::parse(v).map(|p| p as usize).unwrap_or(9);
        vals.sort_by_key(|v| rank(v));
    } else {
        let coll = Collator::new(locale);
        vals.sort_by(|a, b| a.is_empty().cmp(&b.is_empty()).then_with(|| if a.is_empty() { Ordering::Equal } else { coll.compare(a, b) }));
    }
    vals
}

/// Moves a card to a column and lane (changing the grouped field), before another card or last.
pub fn apply_move(cards: &mut Vec<BoardCard>, m: &BoardMove, g: GroupBy) {
    let Some(i) = cards.iter().position(|c| c.id == m.id) else { return };
    let mut c = cards.remove(i);
    c.status = m.status.clone();
    if let Some(lane) = m.lane.as_ref().filter(|l| !g.is_none() && lane_of(&c, g) != **l) {
        let v = (!lane.is_empty()).then(|| lane.clone());
        match g {
            GroupBy::Assignee => c.assignee = v,
            GroupBy::Epic => c.epic = v,
            GroupBy::Priority => c.priority = v.as_deref().and_then(Priority::parse),
            GroupBy::None => {}
        }
    }
    match m.before_id.as_ref().and_then(|b| cards.iter().position(|x| &x.id == b)) {
        Some(j) => cards.insert(j, c),
        None => cards.push(c),
    }
}

/// A copy of `cards` with the move applied.
pub fn moved(cards: &[BoardCard], m: &BoardMove, g: GroupBy) -> Vec<BoardCard> {
    let mut next = cards.to_vec();
    apply_move(&mut next, m, g);
    next
}

/// Does a card match the filter (`term` lower-cased and trimmed)? Searches key, title, epic name, assignee and labels.
pub fn matches(c: &BoardCard, term: &str, epic_name: &dyn Fn(&str) -> String) -> bool {
    if term.is_empty() {
        return true;
    }
    let has = |v: &str| v.to_lowercase().contains(term);
    has(&c.id)
        || c.title.as_deref().is_some_and(has)
        || c.epic.as_deref().is_some_and(|e| has(&epic_name(e)))
        || c.assignee.as_deref().is_some_and(has)
        || c.labels.iter().any(|l| has(l))
}

/// Ids of the (shown) cards in one cell, in order.
pub fn cell_ids(shown: &[BoardCard], g: GroupBy, lane: &str, col: &str) -> Vec<String> {
    shown.iter().filter(|c| lane_of(c, g) == lane && c.status == col).map(|c| c.id.clone()).collect()
}

/// What a key press on a card does.
#[derive(Clone, PartialEq, Debug)]
pub enum KeyOutcome {
    PickUp,
    Drop,
    Cancel,
    Open,
    /// Move focus to another card.
    Focus(String),
    Move(BoardMove),
}

/// Keyboard on a card. Not grabbed: arrows move focus, Space picks up, Enter opens.
/// Grabbed: left/right change the column; up/down change the order in the cell, then the lane; Space/Enter/Tab drop; Esc cancels.
/// `shown` = the filtered cards in display order, `open_lanes` = the lanes that are not collapsed. `None` = nothing to do.
pub fn on_key(key: &str, c: &BoardCard, grabbed: bool, shown: &[BoardCard], columns: &[BoardColumn], g: GroupBy, open_lanes: &[String]) -> Option<KeyOutcome> {
    let lane = lane_of(c, g);
    let ci = columns.iter().position(|x| x.key == c.status).unwrap_or(0);
    let ids = |l: &str, col: &str| cell_ids(shown, g, l, col);
    let here = ids(&lane, &c.status);
    let idx = here.iter().position(|x| *x == c.id).unwrap_or(0);
    let li = open_lanes.iter().position(|x| *x == lane);
    if !grabbed {
        return match key {
            " " => Some(KeyOutcome::PickUp),
            "Enter" => Some(KeyOutcome::Open),
            "ArrowUp" | "ArrowDown" => {
                // previous / next card in this column, across open lanes
                let col: Vec<String> = open_lanes.iter().flat_map(|v| ids(v, &c.status)).collect();
                let at = col.iter().position(|x| *x == c.id)? as isize + if key == "ArrowUp" { -1 } else { 1 };
                usize::try_from(at).ok().and_then(|i| col.get(i)).map(|n| KeyOutcome::Focus(n.clone()))
            }
            "ArrowLeft" | "ArrowRight" => {
                // nearest card in the next non-empty column of this lane
                let range: Box<dyn Iterator<Item = usize>> = if key == "ArrowLeft" { Box::new((0..ci).rev()) } else { Box::new(ci + 1..columns.len()) };
                range.map(|i| ids(&lane, &columns[i].key)).find(|o| !o.is_empty()).map(|o| KeyOutcome::Focus(o[idx.min(o.len() - 1)].clone()))
            }
            _ => None,
        };
    }
    let others = |l: &str, col: &str| -> Vec<String> { ids(l, col).into_iter().filter(|x| *x != c.id).collect() };
    let mv =
        |status: &str, lane: &str, before_id: Option<String>| Some(KeyOutcome::Move(BoardMove { id: c.id.clone(), status: status.into(), lane: Some(lane.into()), before_id }));
    match key {
        " " | "Enter" | "Tab" => Some(KeyOutcome::Drop),
        "Escape" => Some(KeyOutcome::Cancel),
        "ArrowLeft" if ci > 0 => {
            let col = &columns[ci - 1].key;
            mv(col, &lane, others(&lane, col).get(idx).cloned())
        }
        "ArrowRight" if ci + 1 < columns.len() => {
            let col = &columns[ci + 1].key;
            mv(col, &lane, others(&lane, col).get(idx).cloned())
        }
        "ArrowUp" if idx > 0 => mv(&c.status, &lane, Some(here[idx - 1].clone())),
        "ArrowUp" => match li {
            Some(li) if li > 0 => mv(&c.status, &open_lanes[li - 1], None),
            _ => None,
        },
        "ArrowDown" if idx + 1 < here.len() => mv(&c.status, &lane, others(&lane, &c.status).get(idx + 1).cloned()),
        "ArrowDown" => match li {
            Some(li) if li + 1 < open_lanes.len() => {
                let next = &open_lanes[li + 1];
                mv(&c.status, next, ids(next, &c.status).first().cloned())
            }
            _ => None,
        },
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasm_bindgen_test::wasm_bindgen_test;

    fn card(id: &str, status: &str, assignee: Option<&str>, p: Option<Priority>) -> BoardCard {
        BoardCard { assignee: assignee.map(str::to_string), priority: p, ..BoardCard::new(id, status, IssueType::Task) }
    }
    fn cards() -> Vec<BoardCard> {
        vec![card("A", "todo", Some("Øyvind"), Some(Priority::Low)), card("B", "todo", Some("Anne"), Some(Priority::Highest)), card("C", "done", None, Some(Priority::Medium))]
    }
    fn ids(c: &[BoardCard]) -> Vec<&str> {
        c.iter().map(|x| x.id.as_str()).collect()
    }
    fn cols() -> Vec<BoardColumn> {
        vec![BoardColumn::new("todo", "To do", None), BoardColumn::new("doing", "Doing", Some(1)), BoardColumn::new("done", "Done", None)]
    }

    #[wasm_bindgen_test]
    fn orders_lanes_by_locale_with_none_last_and_priorities_highest_to_low() {
        assert_eq!(lanes_for(&cards(), GroupBy::Assignee, "nb-NO"), ["Anne", "Øyvind", ""]);
        let mut c = cards();
        c.push(card("D", "todo", Some("Zara"), None));
        assert_eq!(lanes_for(&c, GroupBy::Assignee, "nb-NO"), ["Anne", "Zara", "Øyvind", ""], "Ø after Z in Norwegian");
        assert_eq!(lanes_for(&c, GroupBy::Priority, "nb-NO"), ["highest", "medium", "low", ""]);
        assert_eq!(lanes_for(&c, GroupBy::None, "nb-NO"), [""]);
    }

    #[wasm_bindgen_test]
    fn moves_a_card_to_another_column_and_lane_before_a_given_card() {
        let mut c = cards();
        apply_move(&mut c, &BoardMove { id: "C".into(), status: "todo".into(), lane: Some("Anne".into()), before_id: Some("B".into()) }, GroupBy::Assignee);
        assert_eq!(ids(&c), ["A", "C", "B"]);
        assert_eq!((c[1].status.as_str(), c[1].assignee.as_deref()), ("todo", Some("Anne")));
    }

    #[wasm_bindgen_test]
    fn clears_the_grouped_field_in_the_none_lane_and_appends_without_before_id() {
        let c = moved(&cards(), &BoardMove { id: "B".into(), status: "done".into(), lane: Some(String::new()), before_id: None }, GroupBy::Priority);
        assert_eq!(ids(&c), ["A", "C", "B"]);
        assert_eq!(c[2].priority, None);
    }

    #[wasm_bindgen_test]
    fn keyboard_moves_change_column_then_order_then_lane() {
        let shown = vec![card("K-1", "todo", Some("Ada"), None), card("K-2", "doing", Some("Ada"), None), card("K-3", "doing", Some("Alan"), None)];
        let lanes = vec!["Ada".to_string(), "Alan".to_string()];
        let key = |k: &str, id: &str, grabbed: bool, cards: &[BoardCard]| on_key(k, cards.iter().find(|c| c.id == id).unwrap(), grabbed, cards, &cols(), GroupBy::Assignee, &lanes);
        assert_eq!(key(" ", "K-1", false, &shown), Some(KeyOutcome::PickUp));
        let Some(KeyOutcome::Move(m)) = key("ArrowRight", "K-1", true, &shown) else { panic!() };
        assert_eq!((m.status.as_str(), m.lane.as_deref(), m.before_id.as_deref()), ("doing", Some("Ada"), Some("K-2")));
        let s = moved(&shown, &m, GroupBy::Assignee);
        let Some(KeyOutcome::Move(m)) = key("ArrowDown", "K-1", true, &s) else { panic!() };
        assert_eq!((m.lane.as_deref(), m.before_id.as_deref()), (Some("Ada"), None), "first down within the cell (last)");
        let s = moved(&s, &m, GroupBy::Assignee);
        let Some(KeyOutcome::Move(m)) = key("ArrowDown", "K-1", true, &s) else { panic!() };
        assert_eq!((m.lane.as_deref(), m.before_id.as_deref()), (Some("Alan"), Some("K-3")), "then to the next lane, first in the cell");
        assert_eq!(key("Escape", "K-1", true, &s), Some(KeyOutcome::Cancel));
        assert_eq!(key("Tab", "K-1", true, &s), Some(KeyOutcome::Drop));
        assert_eq!(key("ArrowLeft", "K-1", true, &shown), None, "already in the first column");
    }

    #[wasm_bindgen_test]
    fn arrows_move_focus_when_not_grabbed() {
        let shown = vec![card("K-1", "todo", Some("Ada"), None), card("K-2", "doing", Some("Ada"), None), card("K-3", "doing", Some("Alan"), None)];
        let lanes = vec!["Ada".to_string(), "Alan".to_string()];
        let key = |k: &str, id: &str| on_key(k, shown.iter().find(|c| c.id == id).unwrap(), false, &shown, &cols(), GroupBy::Assignee, &lanes);
        assert_eq!(key("ArrowRight", "K-1"), Some(KeyOutcome::Focus("K-2".into())));
        assert_eq!(key("ArrowDown", "K-2"), Some(KeyOutcome::Focus("K-3".into())), "down crosses lanes");
        assert_eq!(key("ArrowUp", "K-2"), None);
        assert_eq!(key("Enter", "K-2"), Some(KeyOutcome::Open));
        assert_eq!(key("x", "K-2"), None);
    }

    #[wasm_bindgen_test]
    fn filter_searches_key_title_epic_name_assignee_and_labels() {
        let mut c = card("DS-1", "todo", Some("Ada"), None);
        c.epic = Some("search".into());
        c.labels = vec!["i18n".into()];
        let name = |e: &str| if e == "search" { "Søk".to_string() } else { e.to_string() };
        for t in ["ds-1", "ada", "søk", "i18n", ""] {
            assert!(matches(&c, t, &name), "{t}");
        }
        assert!(!matches(&c, "grace", &name));
    }
}

//! Task board with swimlanes: status columns with WIP limits, lanes grouped by assignee, epic or priority.
//! Drag and drop between columns and lanes; keyboard: arrows move focus, Space picks up / drops, arrows move, Esc cancels,
//! Enter or click opens the card (with move buttons for touch). Controlled: the state lives in the caller (the board store).
//! The rules (lane order, moves, keys) are pure and tested in [`model`]; the component only renders.
pub mod model;

use crate::components::icon::{Icon, IconName};
use crate::components::modal::Modal;
use crate::components::use_uid;
use crate::i18n::{use_common, T};
use model::{cell_ids, lane_of, lanes_for, matches, moved, on_key, BoardCard, BoardColumn, BoardMove, GroupBy, IssueType, KeyOutcome, Priority};
use std::rc::Rc;
use wasm_bindgen::JsCast;
use web_sys::{DragEvent, Element, HtmlElement, HtmlInputElement, HtmlSelectElement};
use yew::prelude::*;

const TONES: [&str; 5] = ["primary", "accent", "extra1", "extra2", "secondary"];

/// A colour token per name (sum of the UTF-16 codes, like the other templates, so a name keeps its colour).
fn tone(s: &str) -> &'static str {
    TONES[s.encode_utf16().map(usize::from).sum::<usize>() % TONES.len()]
}

fn initials(n: &str) -> String {
    n.split(' ').filter_map(|w| w.chars().next()).take(2).collect()
}

fn type_icon(t: IssueType) -> IconName {
    match t {
        IssueType::Story => IconName::Bookmark,
        IssueType::Bug => IconName::Bug,
        IssueType::Task => IconName::Check,
    }
}

fn prio_icon(p: &str) -> IconName {
    match Priority::parse(p) {
        Some(Priority::Highest) => IconName::Chevrons,
        Some(Priority::High | Priority::Low) => IconName::Chevron,
        _ => IconName::Equal,
    }
}

fn cell_key(lane: &str, col: &str) -> String {
    format!("{lane}\u{0}{col}")
}

#[derive(Properties, PartialEq)]
pub struct BoardProps {
    pub columns: Vec<BoardColumn>,
    /// Cards in display order. `title` is shown as is.
    pub cards: Rc<Vec<BoardCard>>,
    #[prop_or_default]
    pub group_by: GroupBy,
    /// Lane values that are collapsed.
    #[prop_or_default]
    pub collapsed: Vec<String>,
    #[prop_or_default]
    pub filter: AttrValue,
    /// Intl locale for the lane order. Defaults to the current language's.
    #[prop_or_default]
    pub locale: Option<AttrValue>,
    /// Display name for an epic value (epics can be keys). Defaults to the value.
    #[prop_or_default]
    pub epic_name: Option<Callback<String, String>>,
    pub on_move: Callback<BoardMove>,
    /// Put back the cards as they were before a keyboard move (Esc).
    pub on_restore: Callback<Vec<BoardCard>>,
    pub on_group_by: Callback<GroupBy>,
    pub on_toggle_lane: Callback<String>,
    /// Collapse all (the lane values) or expand all (empty).
    pub on_collapse: Callback<Vec<String>>,
    pub on_filter: Callback<String>,
}

/// Texts that depend on the props (lane, column and epic names, positions). Cheap to clone into callbacks.
#[derive(Clone)]
struct Texts {
    t: T,
    columns: Vec<BoardColumn>,
    g: GroupBy,
    epic: Option<Callback<String, String>>,
    /// Filter text, trimmed and lower-cased.
    term: String,
}

impl Texts {
    fn epic(&self, e: &str) -> String {
        self.epic.as_ref().map_or_else(|| e.to_string(), |f| f.emit(e.to_string()))
    }
    fn matches(&self, c: &BoardCard) -> bool {
        matches(c, &self.term, &|e| self.epic(e))
    }
    fn lane(&self, v: &str) -> String {
        let t = &self.t;
        match (self.g, v.is_empty()) {
            (GroupBy::None, _) => t.t("board.allIssues"),
            (GroupBy::Priority, false) => t.t(&format!("board.priority.{v}")),
            (GroupBy::Epic, false) => self.epic(v),
            (GroupBy::Assignee, false) => v.to_string(),
            (GroupBy::Assignee, true) => t.t("board.unassigned"),
            (GroupBy::Epic, true) => t.t("board.noEpic"),
            (GroupBy::Priority, true) => t.t("board.noPriority"),
        }
    }
    fn col(&self, k: &str) -> String {
        self.columns.iter().find(|c| c.key == k).map_or_else(|| k.to_string(), |c| c.label.clone())
    }
    fn prio(&self, p: &str) -> String {
        self.t.with("board.priorityOf", &[("p", self.t.t(&format!("board.priority.{p}")))])
    }
    /// "In progress, Ada Lovelace, position 1 of 2" for a card in `list`.
    fn position(&self, list: &[BoardCard], id: &str) -> String {
        let Some(c) = list.iter().find(|x| x.id == id) else { return String::new() };
        let lane = lane_of(c, self.g);
        let in_cell: Vec<&str> = list.iter().filter(|x| lane_of(x, self.g) == lane && x.status == c.status && self.matches(x)).map(|x| x.id.as_str()).collect();
        let n = in_cell.iter().position(|x| *x == id).map_or(0, |i| i + 1);
        let lane = if self.g.is_none() { String::new() } else { format!(", {}", self.lane(&lane)) };
        self.t.with("board.position", &[("col", self.col(&c.status)), ("lane", lane), ("n", n.to_string()), ("total", in_cell.len().to_string())])
    }
    /// `board.<msg>` with the card id and where it is in `list`.
    fn says(&self, msg: &str, list: &[BoardCard], id: &str) -> String {
        self.t.with(&format!("board.{msg}"), &[("id", id.to_string()), ("where", self.position(list, id))])
    }
}

fn avatar(x: &Texts, n: Option<&str>) -> Html {
    match n.filter(|n| !n.is_empty()) {
        Some(n) => html! {
            <span class="avatar" style={format!("--av:var(--{0});--avf:var(--{0}-fg)", tone(n))} title={n.to_string()}>
                <span aria-hidden="true">{ initials(n) }</span><span class="sr-only">{ x.t.with("board.assignee", &[("name", n.to_string())]) }</span>
            </span>
        },
        None => html! {
            <span class="avatar avatar-empty" title={x.t.t("board.unassigned")}><Icon name={IconName::User} /><span class="sr-only">{ x.t.t("board.unassigned") }</span></span>
        },
    }
}

fn prio(x: &Texts, p: Option<&str>) -> Html {
    match p.filter(|p| !p.is_empty()) {
        Some(p) => html! {
            <span class={format!("priority priority-{p}")} title={x.prio(p)}><Icon name={prio_icon(p)} /><span class="sr-only">{ x.prio(p) }</span></span>
        },
        None => html! {},
    }
}

#[function_component]
pub fn Board(p: &BoardProps) -> Html {
    let t = use_common();
    let uid = use_uid("bd");
    let root = use_node_ref();
    let grabbed = use_state(|| None::<String>);
    let snapshot = use_mut_ref(|| None::<Vec<BoardCard>>);
    // card to focus after the next render (a moved card is a new element in another cell)
    let focus = use_mut_ref(|| None::<String>);
    let rerender = use_force_update();
    let announce = use_state(String::new);
    let open = use_state(|| None::<String>);
    let drag = use_state(|| None::<String>);
    let over = use_state(|| None::<String>);

    {
        // runs after every render, once the DOM is up to date
        let (root, focus) = (root.clone(), focus.clone());
        use_effect(move || {
            let id = focus.borrow().clone();
            if let (Some(id), Some(el)) = (id, root.cast::<Element>()) {
                let cards = el.query_selector_all(".board-card").ok();
                let card = cards
                    .and_then(|l| (0..l.length()).filter_map(|i| l.item(i)?.dyn_into::<HtmlElement>().ok()).find(|e| e.get_attribute("data-id").as_deref() == Some(id.as_str())));
                if let Some(card) = card {
                    let _ = card.focus();
                    *focus.borrow_mut() = None;
                }
            }
        });
    }

    let g = p.group_by;
    let x = Texts { t: t.clone(), columns: p.columns.clone(), g, epic: p.epic_name.clone(), term: p.filter.trim().to_lowercase() };
    let locale = p.locale.as_ref().map_or_else(|| t.locale().to_string(), |l| l.to_string());
    let all_lanes = lanes_for(&p.cards, g, &locale);
    let shown: Rc<Vec<BoardCard>> = Rc::new(p.cards.iter().filter(|c| x.matches(c)).cloned().collect());
    let lanes: Vec<String> = all_lanes.iter().filter(|v| x.term.is_empty() || shown.iter().any(|c| lane_of(c, g) == **v)).cloned().collect();
    let open_lanes: Rc<Vec<String>> = Rc::new(lanes.iter().filter(|v| !p.collapsed.contains(v)).cloned().collect());
    let counts: Vec<usize> = p.columns.iter().map(|col| p.cards.iter().filter(|c| c.status == col.key).count()).collect();
    let all_collapsed = !g.is_none() && all_lanes.iter().all(|v| p.collapsed.contains(v));
    let open_card = open.as_ref().and_then(|id| p.cards.iter().find(|c| &c.id == id)).cloned();
    let last_col = p.columns.len().saturating_sub(1);

    let set_focus = {
        let (focus, rerender) = (focus.clone(), rerender.clone());
        Callback::from(move |id: String| {
            *focus.borrow_mut() = Some(id);
            rerender.force_update();
        })
    };
    // move a card, focus it after the re-render and announce where it is (`msg`: "moved", or None for the position only)
    let do_move = {
        let (cards, on_move, announce, set_focus, x) = (p.cards.clone(), p.on_move.clone(), announce.clone(), set_focus.clone(), x.clone());
        Callback::from(move |(m, msg): (BoardMove, Option<&'static str>)| {
            let next = moved(&cards, &m, g);
            let text = match msg {
                Some(k) => x.says(k, &next, &m.id),
                None => x.position(&next, &m.id),
            };
            on_move.emit(m.clone());
            set_focus.emit(m.id);
            announce.set(text);
        })
    };

    let card_view = |c: &BoardCard, ci: usize| -> Html {
        let onkeydown = {
            let (c, shown, open_lanes, cards, x) = (c.clone(), shown.clone(), open_lanes.clone(), p.cards.clone(), x.clone());
            let (grabbed, snapshot, announce, open, set_focus, do_move, on_restore) =
                (grabbed.clone(), snapshot.clone(), announce.clone(), open.clone(), set_focus.clone(), do_move.clone(), p.on_restore.clone());
            Callback::from(move |e: KeyboardEvent| {
                let key = e.key();
                if key.starts_with("Arrow") || key == " " || key == "Enter" || key == "Escape" {
                    e.prevent_default();
                }
                match on_key(&key, &c, grabbed.is_some(), &shown, &x.columns, g, &open_lanes) {
                    Some(KeyOutcome::PickUp) => {
                        grabbed.set(Some(c.id.clone()));
                        *snapshot.borrow_mut() = Some(cards.to_vec());
                        announce.set(x.says("pickedUp", &cards, &c.id));
                    }
                    Some(KeyOutcome::Drop) => {
                        grabbed.set(None);
                        *snapshot.borrow_mut() = None;
                        announce.set(x.says("dropped", &cards, &c.id));
                    }
                    Some(KeyOutcome::Cancel) => {
                        grabbed.set(None);
                        if let Some(s) = snapshot.borrow_mut().take() {
                            announce.set(x.t.with("board.cancelled", &[("where", x.position(&s, &c.id))]));
                            on_restore.emit(s);
                            set_focus.emit(c.id.clone());
                        }
                    }
                    Some(KeyOutcome::Open) => open.set(Some(c.id.clone())),
                    Some(KeyOutcome::Focus(id)) => set_focus.emit(id),
                    Some(KeyOutcome::Move(m)) => do_move.emit((m, None)),
                    None => {}
                }
            })
        };
        let onclick = {
            let (open, grabbed, id) = (open.clone(), grabbed.clone(), c.id.clone());
            Callback::from(move |_: MouseEvent| {
                if grabbed.is_none() {
                    open.set(Some(id.clone()));
                }
            })
        };
        let ondragstart = {
            let (drag, id) = (drag.clone(), c.id.clone());
            Callback::from(move |e: DragEvent| {
                if let Some(dt) = e.data_transfer() {
                    let _ = dt.set_data("text/plain", &id);
                    dt.set_effect_allowed("move");
                }
                drag.set(Some(id.clone()));
            })
        };
        let ondragend = {
            let (drag, over) = (drag.clone(), over.clone());
            Callback::from(move |_: DragEvent| {
                drag.set(None);
                over.set(None);
            })
        };
        let is_grabbed = grabbed.as_deref() == Some(c.id.as_str());
        let is_dragging = drag.as_deref() == Some(c.id.as_str());
        html! {
            <li key={c.id.clone()} data-id={c.id.clone()} tabindex="0" draggable="true" aria-describedby={format!("{uid}-help")}
                class={classes!("board-card", (ci == last_col).then_some("is-done"), is_grabbed.then_some("is-grabbed"), is_dragging.then_some("is-dragging"))}
                {onkeydown} {onclick} {ondragstart} {ondragend}>
                <p class="board-card-title">{ c.title.clone().unwrap_or_default() }</p>
                if c.epic.is_some() || !c.labels.is_empty() {
                    <div class="board-card-tags">
                        if let Some(e) = &c.epic {
                            <span class="epic-tag" style={format!("--e:var(--{})", tone(e))}><span class="sr-only">{ t.t("board.epic") }{ ": " }</span>{ x.epic(e) }</span>
                        }
                        { for c.labels.iter().map(|l| html! { <span key={l.clone()} class="badge badge-neutral">{ l.clone() }</span> }) }
                    </div>
                }
                <div class="board-card-meta">
                    <span class={format!("issue-type type-{}", c.kind.key())} title={t.t(&format!("board.type.{}", c.kind.key()))}>
                        <Icon name={type_icon(c.kind)} /><span class="sr-only">{ t.t(&format!("board.type.{}", c.kind.key())) }</span>
                    </span>
                    <span class="board-key">{ c.id.clone() }</span><span class="board-spacer"></span>
                    if let Some(pts) = c.points {
                        <span class="board-points" title={t.t("board.points")}><span class="sr-only">{ t.t("board.points") }{ ": " }</span>{ pts }</span>
                    }
                    { prio(&x, c.priority.map(Priority::key)) }{ avatar(&x, c.assignee.as_deref()) }
                </div>
            </li>
        }
    };

    let lane_view = |(li, v): (usize, &String)| -> Html {
        let is_open = !p.collapsed.contains(v);
        let row_id = format!("{uid}-l{li}");
        let n = shown.iter().filter(|c| lane_of(c, g) == *v).count();
        let lead = match g {
            GroupBy::Assignee => avatar(&x, Some(v)),
            GroupBy::Priority => prio(&x, Some(v)),
            _ if !v.is_empty() => html! { <span class="epic-dot" style={format!("--e:var(--{})", tone(v))}></span> },
            _ => html! {},
        };
        let toggle = p.on_toggle_lane.reform({
            let v = v.clone();
            move |_: MouseEvent| v.clone()
        });
        html! {
            <section key={format!("l{v}")} class="board-lane" aria-label={x.lane(v)}>
                if !g.is_none() {
                    <h3 class="board-lane-head"><button type="button" aria-expanded={is_open.to_string()} aria-controls={row_id.clone()} onclick={toggle}>
                        <Icon name={IconName::Chevron} />{ lead }<span class="board-lane-name">{ x.lane(v) }</span><span class="board-lane-count">{ t.f("board.issues", &[("count", &n)]) }</span>
                    </button></h3>
                }
                <div class="board-row" id={row_id} hidden={!is_open}>
                    { for p.columns.iter().enumerate().map(|(ci, col)| {
                        let key = cell_key(v, &col.key);
                        let ondragover = {
                            let (drag, over, key) = (drag.clone(), over.clone(), key.clone());
                            Callback::from(move |e: DragEvent| {
                                if drag.is_some() {
                                    e.prevent_default();
                                    if over.as_deref() != Some(key.as_str()) {
                                        over.set(Some(key.clone()));
                                    }
                                }
                            })
                        };
                        let ondrop = {
                            let (drag, over, do_move, lane, status) = (drag.clone(), over.clone(), do_move.clone(), v.clone(), col.key.clone());
                            Callback::from(move |e: DragEvent| {
                                let Some(id) = (*drag).clone() else { return };
                                e.prevent_default();
                                // drop before the first card whose middle is below the pointer
                                let y = f64::from(e.client_y());
                                let cell = e.current_target().and_then(|t| t.dyn_into::<Element>().ok());
                                let before = cell.and_then(|cell| cell.query_selector_all(".board-card").ok()).and_then(|l| {
                                    (0..l.length()).filter_map(|i| l.item(i)?.dyn_into::<HtmlElement>().ok()).find_map(|el| {
                                        let other = el.get_attribute("data-id").filter(|d| *d != id)?;
                                        (y < el.get_bounding_client_rect().top() + f64::from(el.offset_height()) / 2.0).then_some(other)
                                    })
                                });
                                do_move.emit((BoardMove { id, status: status.clone(), lane: Some(lane.clone()), before_id: before }, Some("moved")));
                                drag.set(None);
                                over.set(None);
                            })
                        };
                        let ids = cell_ids(&shown, g, v, &col.key);
                        html! {
                            <ul key={col.key.clone()} class={classes!("board-cell", (over.as_deref() == Some(key.as_str())).then_some("drop-target"))}
                                aria-label={format!("{}, {}", x.lane(v), col.label)} {ondragover} {ondrop}>
                                { for ids.iter().filter_map(|id| shown.iter().find(|c| &c.id == id)).map(|c| card_view(c, ci)) }
                            </ul>
                        }
                    }) }
                </div>
            </section>
        }
    };

    let on_filter = p.on_filter.reform(|e: InputEvent| e.target_unchecked_into::<HtmlInputElement>().value());
    let on_group_by = p.on_group_by.reform(|e: Event| GroupBy::parse(&e.target_unchecked_into::<HtmlSelectElement>().value()));
    let toggle_all = {
        let (cb, lanes) = (p.on_collapse.clone(), all_lanes.clone());
        Callback::from(move |_: MouseEvent| cb.emit(if all_collapsed { vec![] } else { lanes.clone() }))
    };
    let close_card = {
        let (open, set_focus, id) = (open.clone(), set_focus.clone(), open_card.as_ref().map(|c| c.id.clone()));
        Callback::from(move |_| {
            open.set(None);
            if let Some(id) = id.clone() {
                set_focus.emit(id);
            }
        })
    };
    // read the open card before closing the dialog, then move it
    let move_buttons = open_card.as_ref().map(|c| {
        html! {
            <>
                <span class="board-move-label">{ t.t("board.moveTo") }</span>
                { for p.columns.iter().filter(|col| col.key != c.status).map(|col| {
                    let onclick = {
                        let (open, do_move, m) = (open.clone(), do_move.clone(), BoardMove { id: c.id.clone(), status: col.key.clone(), lane: Some(lane_of(c, g)), before_id: None });
                        Callback::from(move |_: MouseEvent| {
                            open.set(None);
                            do_move.emit((m.clone(), Some("moved")));
                        })
                    };
                    html! { <button key={col.key.clone()} type="button" class="btn btn-outline btn-sm" {onclick}>{ col.label.clone() }</button> }
                }) }
            </>
        }
    });
    let none = || t.t("board.none");

    html! {
        <div class="board" ref={root}>
            <div class="board-toolbar">
                <input type="search" placeholder={t.t("board.filter")} aria-label={t.t("board.filter")} value={p.filter.clone()} oninput={on_filter} />
                <label>{ t.t("board.groupBy") }{ " " }<select onchange={on_group_by}>
                    { for GroupBy::ALL.iter().map(|o| html! {
                        <option key={o.key()} value={o.key()} selected={*o == g}>{ t.t(&format!("board.group.{}", if o.is_none() { "none" } else { o.key() })) }</option>
                    }) }
                </select></label>
                <button type="button" class="btn btn-ghost btn-sm" disabled={g.is_none()} onclick={toggle_all}>{ t.t(if all_collapsed { "board.expandAll" } else { "board.collapseAll" }) }</button>
                <span class="badge badge-neutral">{ t.f("board.issues", &[("count", &shown.len())]) }</span>
            </div>
            <div class="board-scroll">
                <div class="board-inner" style={format!("--cols:{}", p.columns.len())}>
                    <div class="board-row board-head">
                        { for p.columns.iter().enumerate().map(|(i, col)| {
                            let over_limit = col.limit.is_some_and(|l| counts[i] > l);
                            html! {
                                <div key={col.key.clone()} class={classes!("board-col-head", over_limit.then_some("is-over-limit"))}><span>{ col.label.clone() }</span>
                                    <span class="board-count">{ counts[i] }
                                        if let Some(l) = col.limit { <small>{ " / " }{ t.f("board.max", &[("n", &l)]) }</small> }
                                        if over_limit { <span class="sr-only">{ t.t("board.overLimit") }</span> }
                                    </span>
                                </div>
                            }
                        }) }
                    </div>
                    { for lanes.iter().enumerate().map(lane_view) }
                    if shown.is_empty() { <p class="board-empty text-muted">{ t.t("board.noMatch") }</p> }
                </div>
            </div>
            <p class="sr-only" id={format!("{uid}-help")}>{ t.t("board.help") }</p>
            <div class="sr-only" aria-live="assertive">{ (*announce).clone() }</div>
            <Modal open={open_card.is_some()} title={open_card.as_ref().map(|c| format!("{}: {}", c.id, c.title.clone().unwrap_or_default())).unwrap_or_default()}
                on_close={close_card} footer={move_buttons}>
                if let Some(c) = &open_card {
                    <dl class="board-details">
                        <dt>{ t.t("board.status") }</dt><dd>{ x.col(&c.status) }</dd>
                        <dt>{ t.t("board.typeLabel") }</dt><dd>{ t.t(&format!("board.type.{}", c.kind.key())) }</dd>
                        <dt>{ t.t("board.group.assignee") }</dt><dd>{ c.assignee.clone().unwrap_or_else(|| t.t("board.unassigned")) }</dd>
                        <dt>{ t.t("board.epic") }</dt><dd>{ c.epic.as_deref().map_or_else(none, |e| x.epic(e)) }</dd>
                        <dt>{ t.t("board.group.priority") }</dt><dd>{ c.priority.map_or_else(none, |p| t.t(&format!("board.priority.{}", p.key()))) }</dd>
                        <dt>{ t.t("board.points") }</dt><dd>{ c.points.map_or_else(|| "–".to_string(), |n| n.to_string()) }</dd>
                    </dl>
                }
            </Modal>
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::model::{BoardCard, IssueType, Priority};
    use super::*;
    use crate::stores::language::Language;
    use crate::test_util::{count, render_with};
    use wasm_bindgen_test::wasm_bindgen_test;

    fn columns() -> Vec<BoardColumn> {
        vec![BoardColumn::new("todo", "To do", None), BoardColumn::new("doing", "Doing", Some(1)), BoardColumn::new("done", "Done", None)]
    }
    fn cards() -> Rc<Vec<BoardCard>> {
        let c = |id: &str, title: &str, status: &str, kind, assignee: &str| BoardCard {
            title: Some(title.into()),
            assignee: Some(assignee.into()),
            ..BoardCard::new(id, status, kind)
        };
        let mut k1 = c("K-1", "First", "todo", IssueType::Story, "Ada");
        k1.priority = Some(Priority::High);
        let mut k3 = c("K-3", "Third", "doing", IssueType::Task, "Alan");
        k3.epic = Some("search".into());
        Rc::new(vec![k1, c("K-2", "Second", "doing", IssueType::Bug, "Ada"), k3])
    }
    async fn board(g: GroupBy, filter: &str, collapsed: Vec<String>) -> String {
        let html = html! {
            <Board columns={columns()} cards={cards()} group_by={g} filter={AttrValue::from(filter.to_string())} {collapsed}
                on_move={Callback::noop()} on_restore={Callback::noop()} on_group_by={Callback::noop()} on_toggle_lane={Callback::noop()}
                on_collapse={Callback::noop()} on_filter={Callback::noop()} />
        };
        render_with(html, "/", Language::En).await
    }

    #[wasm_bindgen_test]
    async fn renders_a_lane_per_assignee_and_flags_a_column_over_its_limit() {
        let s = board(GroupBy::Assignee, "", vec![]).await;
        assert_eq!(count(&s, r#"class="board-lane""#), 2);
        assert!(s.find(r#"aria-label="Ada""#) < s.find(r#"aria-label="Alan""#));
        assert!(s.contains(r#"class="board-col-head is-over-limit"><span>Doing</span>"#), "{s}");
        assert!(s.contains("<small> / max 1</small>"), "leading space survives");
        assert!(s.contains(r#"aria-label="Ada, To do""#) && s.contains(r#"data-id="K-1""#));
        assert!(s.contains("--cols:3") && s.contains(r#"aria-expanded="true""#));
        assert!(s.contains("priority priority-high") && s.contains("issue-type type-bug") && s.contains("avatar"));
    }

    #[wasm_bindgen_test]
    async fn collapsed_lanes_are_hidden_and_regrouping_by_epic_puts_no_epic_last() {
        let s = board(GroupBy::Assignee, "", vec!["Ada".into()]).await;
        assert!(s.contains(r#"aria-expanded="false""#) && s.contains(r#"hidden="hidden""#));
        let s = board(GroupBy::Epic, "", vec![]).await;
        assert!(s.find(r#"aria-label="search""#).unwrap() < s.find(r#"aria-label="No epic""#).unwrap(), "{s}");
        assert!(s.contains("epic-dot") && s.contains("epic-tag"));
    }

    #[wasm_bindgen_test]
    async fn filters_cards_and_counts_them() {
        let s = board(GroupBy::Assignee, "third", vec![]).await;
        assert_eq!(count(&s, "data-id="), 1);
        assert!(s.contains(r#"<span class="badge badge-neutral">1 issue</span>"#), "toolbar badge: {s}");
        let s = board(GroupBy::Assignee, "nothing", vec![]).await;
        assert!(s.contains("board-empty") && s.contains("No cards match the filter."));
    }

    #[wasm_bindgen_test]
    async fn without_grouping_there_is_one_lane_without_a_head() {
        let s = board(GroupBy::None, "", vec![]).await;
        assert_eq!(count(&s, "board-lane-head"), 0);
        assert!(s.contains(r#"aria-label="All issues, Done""#));
    }
}

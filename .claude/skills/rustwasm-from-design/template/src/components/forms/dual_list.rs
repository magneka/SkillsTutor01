//! Dual list selector (accumulator): pick items from an "available" list into a "chosen" list.
//! Click toggles, Shift+click selects a range, double-click or Enter moves, Space toggles, Shift+arrows extend,
//! Ctrl/Cmd+A selects all, Delete removes, and items can be dragged between the lists.
//! The logic is pure (see [`move_items`], [`reorder`], [`on_key`]) and tested; the component only renders.
use super::{described_by, req};
use crate::components::buttons::{Appearance, Button, Size};
use crate::components::icon::IconName;
use crate::components::use_uid;
use crate::i18n::use_common;
use wasm_bindgen::JsCast;
use web_sys::{DragEvent, HtmlElement, HtmlInputElement};
use yew::prelude::*;

#[derive(Clone, PartialEq, Debug)]
pub struct DualListOption {
    pub value: String,
    pub label: String,
    /// Can't be picked (stays in the available list).
    pub disabled: bool,
    /// Can't be moved: a chosen locked item always stays chosen.
    pub locked: bool,
}

impl DualListOption {
    pub fn new(value: impl Into<String>, label: impl Into<String>) -> Self {
        Self { value: value.into(), label: label.into(), disabled: false, locked: false }
    }
}

/// 0 = available (a), 1 = chosen (b).
pub type Side = usize;
const A: Side = 0;
const B: Side = 1;
const fn other(k: Side) -> Side {
    1 - k
}

/// Per-instance UI state: filters, highlighted items, the keyboard-active item and the live-region text.
#[derive(Clone, PartialEq, Debug, Default)]
pub struct DlUi {
    pub filter: [String; 2],
    pub hl: [Vec<String>; 2],
    pub active: [Option<String>; 2],
    pub announce: Option<(usize, Side)>,
    pub announce_order: Option<bool>,
}

fn fixed(options: &[DualListOption], v: &str) -> bool {
    options.iter().find(|o| o.value == v).is_some_and(|o| o.disabled || o.locked)
}

/// The items of a list (b in the chosen order).
pub fn items<'a>(options: &'a [DualListOption], value: &[String], k: Side) -> Vec<&'a DualListOption> {
    if k == A {
        options.iter().filter(|o| !value.contains(&o.value)).collect()
    } else {
        value.iter().filter_map(|v| options.iter().find(|o| &o.value == v)).collect()
    }
}

/// The items of a list that match its filter.
pub fn visible<'a>(options: &'a [DualListOption], value: &[String], ui: &DlUi, k: Side) -> Vec<&'a DualListOption> {
    let f = ui.filter[k].trim().to_lowercase();
    items(options, value, k).into_iter().filter(|o| o.label.to_lowercase().contains(&f)).collect()
}

fn vis_hl(options: &[DualListOption], value: &[String], ui: &DlUi, k: Side) -> Vec<String> {
    let vis = visible(options, value, ui, k);
    ui.hl[k].iter().filter(|v| vis.iter().any(|o| &o.value == *v)).cloned().collect()
}

/// Moves the highlighted (or `only`, or all) movable items of list `k` to the other list.
/// Returns the new value and UI state, or None when nothing can move.
pub fn move_items(options: &[DualListOption], value: &[String], ui: &DlUi, k: Side, all: bool, only: Option<Vec<String>>) -> Option<(Vec<String>, DlUi)> {
    let chosen = only.unwrap_or_else(|| vis_hl(options, value, ui, k));
    let pick: Vec<String> =
        visible(options, value, ui, k).into_iter().filter(|o| !fixed(options, &o.value) && (all || chosen.contains(&o.value))).map(|o| o.value.clone()).collect();
    if pick.is_empty() {
        return None;
    }
    let to = other(k);
    let next: Vec<String> = if k == A { value.iter().cloned().chain(pick.iter().cloned()).collect() } else { value.iter().filter(|v| !pick.contains(v)).cloned().collect() };
    let mut u = ui.clone();
    u.hl[k].clear();
    u.hl[to] = pick.clone();
    u.active[k] = None;
    u.active[to] = pick.first().cloned();
    u.filter[to].clear();
    u.announce = Some((pick.len(), to));
    u.announce_order = None;
    Some((next, u))
}

/// Moves the highlighted chosen items one step up (-1) or down (1).
pub fn reorder(value: &[String], ui: &DlUi, d: isize) -> Option<Vec<String>> {
    let sel: Vec<&String> = ui.hl[B].iter().filter(|v| value.contains(v)).collect();
    let mut idx: Vec<usize> = value.iter().enumerate().filter(|(_, v)| sel.contains(v)).map(|(i, _)| i).collect();
    if idx.is_empty() {
        return None;
    }
    if d > 0 {
        idx.reverse();
    }
    let mut arr = value.to_vec();
    for i in idx {
        let j = i as isize + d;
        if j >= 0 && (j as usize) < arr.len() && !sel.contains(&&arr[j as usize]) {
            arr.swap(i, j as usize);
        }
    }
    Some(arr)
}

/// Click on an item: toggles it, or with Shift selects the range from the active item.
pub fn click(options: &[DualListOption], value: &[String], ui: &DlUi, k: Side, v: &str, shift: bool) -> DlUi {
    let mut u = ui.clone();
    match (&ui.active[k], shift) {
        (Some(a), true) => {
            let list: Vec<&str> = visible(options, value, ui, k).iter().map(|o| o.value.as_str()).collect();
            let (x, y) = (list.iter().position(|x| x == a).unwrap_or(0), list.iter().position(|x| *x == v).unwrap_or(0));
            for it in &list[x.min(y)..=x.max(y)] {
                if !u.hl[k].iter().any(|h| h == it) {
                    u.hl[k].push(it.to_string());
                }
            }
        }
        _ => toggle(&mut u, k, v),
    }
    u.active[k] = Some(v.to_string());
    u
}

fn toggle(u: &mut DlUi, k: Side, v: &str) {
    if let Some(i) = u.hl[k].iter().position(|x| x == v) {
        u.hl[k].remove(i);
    } else {
        u.hl[k].push(v.to_string());
    }
}

/// What a key press in a list does.
#[derive(Clone, PartialEq, Debug)]
pub enum KeyResult {
    /// Not handled: let the browser act.
    Ignore,
    Ui(DlUi),
    Move(Vec<String>, DlUi),
}

pub fn on_key(options: &[DualListOption], value: &[String], ui: &DlUi, k: Side, key: &str, shift: bool, ctrl: bool) -> KeyResult {
    let list: Vec<String> = visible(options, value, ui, k).iter().map(|o| o.value.clone()).collect();
    if list.is_empty() {
        return KeyResult::Ignore;
    }
    let cur = ui.active[k].clone();
    let i = cur.as_ref().and_then(|c| list.iter().position(|x| x == c)).map(|i| i as isize).unwrap_or(-1);
    let go = |n: isize| {
        let v = list[n.clamp(0, list.len() as isize - 1) as usize].clone();
        let mut u = ui.clone();
        if shift && !u.hl[k].contains(&v) {
            u.hl[k].push(v.clone());
        }
        u.active[k] = Some(v);
        KeyResult::Ui(u)
    };
    match key {
        "ArrowDown" => go(i + 1),
        "ArrowUp" => go(i - 1),
        "Home" => go(0),
        "End" => go(list.len() as isize - 1),
        " " => match cur {
            Some(c) => {
                let mut u = ui.clone();
                toggle(&mut u, k, &c);
                KeyResult::Ui(u)
            }
            None => KeyResult::Ignore,
        },
        "a" | "A" if ctrl => {
            let mut u = ui.clone();
            u.hl[k] = list;
            KeyResult::Ui(u)
        }
        "Enter" | "Delete" | "Backspace" if key == "Enter" || k == B => {
            let sel = vis_hl(options, value, ui, k);
            let only = if !sel.is_empty() { sel } else { cur.into_iter().collect() };
            match move_items(options, value, ui, k, false, Some(only)) {
                Some((v, u)) => KeyResult::Move(v, u),
                None => KeyResult::Ui(ui.clone()),
            }
        }
        _ => KeyResult::Ignore,
    }
}

#[derive(Properties, PartialEq)]
pub struct DualListProps {
    pub label: AttrValue,
    pub options: Vec<DualListOption>,
    /// The chosen values, in order.
    #[prop_or_default]
    pub value: Vec<String>,
    #[prop_or_default]
    pub on_change: Callback<Vec<String>>,
    /// Headings of the two lists. Defaults to the translated "Available" / "Selected".
    #[prop_or_default]
    pub labels: Option<(AttrValue, AttrValue)>,
    /// Adds up/down buttons: the order of `value` is the user's order.
    #[prop_or_default]
    pub ordered: bool,
    #[prop_or_default]
    pub help: Option<AttrValue>,
    #[prop_or_default]
    pub error: Option<AttrValue>,
    #[prop_or_default]
    pub required: bool,
    #[prop_or_default]
    pub disabled: bool,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub id: Option<AttrValue>,
    /// Called when focus leaves the control (marks the field as touched).
    #[prop_or_default]
    pub on_blur: Option<Callback<()>>,
}

#[function_component]
pub fn DualList(p: &DualListProps) -> Html {
    let t = use_common();
    let auto = use_uid("dl");
    let uid = p.id.as_ref().map(|i| i.replace(':', "")).unwrap_or(auto);
    let label_id = format!("{uid}-l");
    let ui = use_state(DlUi::default);
    let names = [
        p.labels.as_ref().map(|l| l.0.to_string()).unwrap_or_else(|| t.t("dualList.available")),
        p.labels.as_ref().map(|l| l.1.to_string()).unwrap_or_else(|| t.t("dualList.selected")),
    ];
    let opt_id = {
        let (uid, options) = (uid.clone(), p.options.clone());
        move |v: &str| format!("{uid}-o{}", options.iter().position(|o| o.value == v).unwrap_or(0))
    };
    let disabled = p.disabled;

    // apply a new value + ui state
    let commit = {
        let (ui, cb) = (ui.clone(), p.on_change.clone());
        Callback::from(move |(v, u): (Vec<String>, DlUi)| {
            ui.set(u);
            cb.emit(v);
        })
    };
    let do_move = {
        let (ui, options, value, commit) = (ui.clone(), p.options.clone(), p.value.clone(), commit.clone());
        Callback::from(move |(k, all, only): (Side, bool, Option<Vec<String>>)| {
            if let Some(r) = move_items(&options, &value, &ui, k, all, only) {
                commit.emit(r);
            }
        })
    };
    let do_reorder = {
        let (ui, value, cb) = (ui.clone(), p.value.clone(), p.on_change.clone());
        Callback::from(move |d: isize| {
            if let Some(v) = reorder(&value, &ui, d) {
                let mut u = (*ui).clone();
                u.announce = None;
                u.announce_order = Some(d < 0);
                ui.set(u);
                cb.emit(v);
            }
        })
    };

    let pane = |k: Side| -> Html {
        let vis = visible(&p.options, &p.value, &ui, k);
        let total = items(&p.options, &p.value, k).len();
        let ul = format!("{uid}-{}", if k == A { "a" } else { "b" });
        let head = format!("{ul}h");
        let active = ui.active[k].clone().filter(|a| vis.iter().any(|o| &o.value == a));
        let oninput = {
            let ui = ui.clone();
            Callback::from(move |e: InputEvent| {
                let mut u = (*ui).clone();
                u.filter[k] = e.target_unchecked_into::<HtmlInputElement>().value();
                ui.set(u);
            })
        };
        let onkeydown = {
            let (ui, options, value, commit, opt_id) = (ui.clone(), p.options.clone(), p.value.clone(), commit.clone(), opt_id.clone());
            Callback::from(move |e: KeyboardEvent| {
                if disabled {
                    return;
                }
                match on_key(&options, &value, &ui, k, &e.key(), e.shift_key(), e.ctrl_key() || e.meta_key()) {
                    KeyResult::Ignore => return,
                    KeyResult::Ui(u) => {
                        if let Some(a) = &u.active[k] {
                            if let Some(el) = web_sys::window().and_then(|w| w.document()).and_then(|d| d.get_element_by_id(&opt_id(a))) {
                                el.scroll_into_view_with_bool(false);
                            }
                        }
                        ui.set(u);
                    }
                    KeyResult::Move(v, u) => commit.emit((v, u)),
                }
                e.prevent_default();
            })
        };
        let onfocus = {
            let (ui, first) = (ui.clone(), vis.first().map(|o| o.value.clone()));
            Callback::from(move |_: FocusEvent| {
                if ui.active[k].is_none() {
                    if let Some(f) = first.clone() {
                        let mut u = (*ui).clone();
                        u.active[k] = Some(f);
                        ui.set(u);
                    }
                }
            })
        };
        let ondragover = Callback::from(move |e: DragEvent| {
            if !disabled {
                e.prevent_default();
                if let Some(el) = e.current_target().and_then(|t| t.dyn_into::<HtmlElement>().ok()) {
                    let _ = el.class_list().add_1("dl-over");
                }
            }
        });
        let ondragleave = Callback::from(|e: DragEvent| {
            if let Some(el) = e.current_target().and_then(|t| t.dyn_into::<HtmlElement>().ok()) {
                let _ = el.class_list().remove_1("dl-over");
            }
        });
        let ondrop = {
            let (do_move, uid) = (do_move.clone(), uid.clone());
            Callback::from(move |e: DragEvent| {
                e.prevent_default();
                if let Some(el) = e.current_target().and_then(|t| t.dyn_into::<HtmlElement>().ok()) {
                    let _ = el.class_list().remove_1("dl-over");
                }
                let src = e.data_transfer().and_then(|d| d.get_data("text/plain").ok()).unwrap_or_default();
                if let Some(rest) = src.strip_prefix(&format!("{uid}|{}|", other(k))) {
                    let vals: Vec<String> = serde_json::from_str(rest).unwrap_or_default();
                    do_move.emit((other(k), false, Some(vals)));
                }
            })
        };
        let count = if vis.len() == total { total.to_string() } else { format!("{} / {total}", vis.len()) };
        html! {
            <div class={classes!("dl-pane", if k == A { "dl-a" } else { "dl-b" })}>
                <div class="dl-head"><span id={head.clone()}>{ names[k].clone() }</span><span class="badge badge-neutral dl-count">{ count }</span></div>
                <input type="search" class="dl-filter" placeholder={t.t("dualList.filter")} aria-label={t.f("dualList.filterList", &[("list", &names[k])])}
                    aria-controls={ul.clone()} value={ui.filter[k].clone()} {disabled} {oninput} />
                <ul class="dl-list" id={ul} role="listbox" aria-multiselectable="true" aria-labelledby={format!("{label_id} {head}")}
                    tabindex={if disabled { "-1" } else { "0" }} aria-activedescendant={active.as_deref().map(&opt_id)}
                    aria-invalid={(k == B && p.error.is_some()).then_some("true")} {onkeydown} {onfocus} {ondragover} {ondragleave} {ondrop}>
                    { for vis.iter().map(|o| {
                        let v = o.value.clone();
                        let is_fixed = o.disabled || o.locked;
                        let onclick = { let (ui, options, value, v) = (ui.clone(), p.options.clone(), p.value.clone(), v.clone());
                            Callback::from(move |e: MouseEvent| if !disabled { ui.set(click(&options, &value, &ui, k, &v, e.shift_key())) }) };
                        let ondblclick = { let (do_move, v) = (do_move.clone(), v.clone()); Callback::from(move |_| if !disabled { do_move.emit((k, false, Some(vec![v.clone()]))) }) };
                        let ondragstart = { let (ui, options, value, v, uid) = (ui.clone(), p.options.clone(), p.value.clone(), v.clone(), uid.clone());
                            Callback::from(move |e: DragEvent| {
                                let sel = if ui.hl[k].contains(&v) { vis_hl(&options, &value, &ui, k) } else { vec![v.clone()] };
                                if let Some(dt) = e.data_transfer() {
                                    let _ = dt.set_data("text/plain", &format!("{uid}|{k}|{}", serde_json::to_string(&sel).unwrap_or_default()));
                                    dt.set_effect_allowed("move");
                                }
                            }) };
                        html! {
                            <li key={v.clone()} id={opt_id(&v)} role="option" aria-selected={ui.hl[k].contains(&v).to_string()} aria-disabled={is_fixed.then_some("true")}
                                class={classes!((active.as_deref() == Some(v.as_str())).then_some("active"))} draggable={(!disabled && !is_fixed).to_string()}
                                {onclick} {ondblclick} {ondragstart}>{ o.label.clone() }</li>
                        }
                    }) }
                    if vis.is_empty() {
                        <li class="dl-empty" role="presentation">{ if ui.filter[k].is_empty() { t.t("dualList.noItems") } else { t.t("dualList.noMatches") } }</li>
                    }
                </ul>
            </div>
        }
    };

    let vhl = |k: Side| vis_hl(&p.options, &p.value, &ui, k);
    let movable = |k: Side| visible(&p.options, &p.value, &ui, k).iter().any(|o| !fixed(&p.options, &o.value));
    let has_chosen_hl = ui.hl[B].iter().any(|v| p.value.contains(v));
    let btn = |act: &'static str, icon: IconName, text: String, onclick: Callback<MouseEvent>, off: bool| {
        html! { <Button appearance={Appearance::Outline} size={Size::Sm} icon_only=true icon={icon} data_dl={act} aria_label={text.clone()} tooltip={text} disabled={disabled || off} {onclick} /> }
    };
    let mv = |k: Side, all: bool| {
        let d = do_move.clone();
        Callback::from(move |_| d.emit((k, all, None)))
    };
    let ro = |d: isize| {
        let r = do_reorder.clone();
        Callback::from(move |_| r.emit(d))
    };
    let onfocusout = p.on_blur.clone().map(|cb| {
        Callback::from(move |e: FocusEvent| {
            let inside = e
                .current_target()
                .and_then(|c| c.dyn_into::<web_sys::Node>().ok())
                .zip(e.related_target().and_then(|r| r.dyn_into::<web_sys::Node>().ok()))
                .is_some_and(|(c, r)| c.contains(Some(&r)));
            if !inside {
                cb.emit(());
            }
        })
    });
    let announce = match (ui.announce, ui.announce_order) {
        (Some((n, to)), _) => t.f("dualList.moved", &[("count", &n), ("list", &names[to])]),
        (None, Some(up)) => t.t(if up { "dualList.movedUp" } else { "dualList.movedDown" }),
        _ => String::new(),
    };
    html! {
        <div class={classes!("field", p.error.is_some().then_some("is-invalid"), p.disabled.then_some("is-disabled"), p.class.clone())}>
            <span class="field-label" id={label_id.clone()}>{ p.label.clone() }{ req(p.required) }</span>
            <div class={classes!("dual-list", p.disabled.then_some("is-disabled"))} role="group" aria-labelledby={label_id.clone()}
                aria-describedby={described_by(&uid, p.help.is_some(), p.error.is_some())} {onfocusout}>
                { pane(A) }
                <div class="dl-actions">
                    { btn("add", IconName::Chevron, t.t("dualList.add"), mv(A, false), vhl(A).is_empty()) }
                    { btn("addAll", IconName::Chevrons, t.t("dualList.addAll"), mv(A, true), !movable(A)) }
                    { btn("remove", IconName::Chevron, t.t("dualList.remove"), mv(B, false), !vhl(B).iter().any(|v| !fixed(&p.options, v))) }
                    { btn("removeAll", IconName::Chevrons, t.t("dualList.removeAll"), mv(B, true), !movable(B)) }
                    if p.ordered {
                        <hr />
                        { btn("up", IconName::Chevron, t.t("dualList.up"), ro(-1), !has_chosen_hl) }
                        { btn("down", IconName::Chevron, t.t("dualList.down"), ro(1), !has_chosen_hl) }
                    }
                </div>
                { pane(B) }
                <span class="sr-only" aria-live="polite">{ announce }</span>
            </div>
            if let (Some(h), None) = (&p.help, &p.error) { <small class="field-help" id={format!("{uid}-h")}>{ h.clone() }</small> }
            if let Some(e) = &p.error { <small class="field-error" id={format!("{uid}-e")} role="alert">{ e.clone() }</small> }
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::{count, render};
    use wasm_bindgen_test::wasm_bindgen_test;

    fn opts() -> Vec<DualListOption> {
        let mut o: Vec<DualListOption> = ["id", "name", "role", "status", "email"].iter().map(|v| DualListOption::new(*v, v.to_uppercase())).collect();
        o[0].locked = true;
        o[4].disabled = true;
        o
    }
    fn s(v: &[&str]) -> Vec<String> {
        v.iter().map(|x| x.to_string()).collect()
    }

    #[wasm_bindgen_test]
    fn moves_highlighted_items_but_never_disabled_or_locked_ones() {
        let o = opts();
        let ui = DlUi { hl: [s(&["role", "email"]), vec![]], ..Default::default() };
        let (v, u) = move_items(&o, &s(&["id"]), &ui, A, false, None).unwrap();
        assert_eq!(v, s(&["id", "role"]));
        assert_eq!(u.hl[B], s(&["role"]));
        assert_eq!(u.announce, Some((1, B)));
        let (v, _) = move_items(&o, &v, &DlUi::default(), B, true, None).unwrap();
        assert_eq!(v, s(&["id"]), "locked id stays chosen");
        assert!(move_items(&o, &v, &DlUi::default(), B, true, None).is_none());
        let (v, _) = move_items(&o, &v, &DlUi::default(), A, true, None).unwrap();
        assert_eq!(v, s(&["id", "name", "role", "status"]), "add all skips the disabled email");
    }

    #[wasm_bindgen_test]
    fn filters_limit_what_moves() {
        let o = opts();
        let ui = DlUi { filter: ["sta".into(), String::new()], ..Default::default() };
        assert_eq!(visible(&o, &[], &ui, A).len(), 1);
        let (v, _) = move_items(&o, &[], &ui, A, true, None).unwrap();
        assert_eq!(v, s(&["status"]));
    }

    #[wasm_bindgen_test]
    fn reorders_highlighted_chosen_items() {
        let ui = DlUi { hl: [vec![], s(&["c"])], ..Default::default() };
        assert_eq!(reorder(&s(&["a", "b", "c"]), &ui, -1), Some(s(&["a", "c", "b"])));
        assert_eq!(reorder(&s(&["c", "a"]), &ui, -1), Some(s(&["c", "a"])), "already first");
        assert_eq!(reorder(&s(&["a"]), &DlUi::default(), 1), None);
    }

    #[wasm_bindgen_test]
    fn click_toggles_and_shift_click_selects_a_range() {
        let o = opts();
        let u = click(&o, &[], &DlUi::default(), A, "name", false);
        assert_eq!(u.hl[A], s(&["name"]));
        let u = click(&o, &[], &u, A, "status", true);
        assert_eq!(u.hl[A], s(&["name", "role", "status"]));
        assert_eq!(click(&o, &[], &u, A, "name", false).hl[A], s(&["role", "status"]));
    }

    #[wasm_bindgen_test]
    fn keyboard_navigation_select_all_and_enter() {
        let o = opts();
        let KeyResult::Ui(u) = on_key(&o, &[], &DlUi::default(), A, "ArrowDown", false, false) else { panic!() };
        assert_eq!(u.active[A].as_deref(), Some("id"));
        let KeyResult::Ui(u) = on_key(&o, &[], &u, A, "ArrowDown", true, false) else { panic!() };
        assert_eq!((u.active[A].as_deref(), u.hl[A].clone()), (Some("name"), s(&["name"])));
        let KeyResult::Move(v, _) = on_key(&o, &[], &u, A, "Enter", false, false) else { panic!() };
        assert_eq!(v, s(&["name"]));
        let KeyResult::Ui(u) = on_key(&o, &[], &DlUi::default(), A, "a", false, true) else { panic!() };
        assert_eq!(u.hl[A].len(), 5);
        assert_eq!(on_key(&o, &[], &DlUi::default(), A, "Delete", false, false), KeyResult::Ignore, "Delete only removes from the chosen list");
    }

    #[wasm_bindgen_test]
    async fn renders_two_listboxes_with_translated_actions() {
        let out = render(html! { <DualList label="Kolonner" options={opts()} value={s(&["id"])} ordered=true required=true error="Velg" /> }).await;
        assert_eq!(count(&out, r#"role="listbox""#), 2);
        assert_eq!(count(&out, r#"role="option""#), 5);
        assert_eq!(count(&out, "data-dl="), 6, "add, addAll, remove, removeAll, up, down");
        assert!(out.contains("dual-list") && out.contains("dl-a") && out.contains("dl-b") && out.contains("is-invalid"));
        assert!(out.contains(r#"aria-disabled="true""#) && out.contains("Tilgjengelige"), "{out}");
    }
}

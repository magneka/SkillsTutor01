mod logic;

use crate::components::board::Board;
use crate::i18n::use_t;
use crate::pages::PageShell;
use crate::stores::board::{use_board, BoardAction, BoardStore};
use std::rc::Rc;
use yew::prelude::*;

/// A callback that dispatches `f(value)` to the board store.
fn send<V: 'static>(board: &BoardStore, f: fn(V) -> BoardAction) -> Callback<V> {
    let board = board.clone();
    Callback::from(move |v| board.dispatch(f(v)))
}

#[function_component]
pub fn BoardPage() -> Html {
    let t = use_t("board", &logic::TEXT);
    let board = use_board();
    let cards = use_memo((board.cards.clone(), t.clone()), |(cards, t)| Rc::new(logic::with_titles(cards, t)));
    let epic_name = {
        let t = t.clone();
        Callback::from(move |e: String| logic::epic_name(&t, &e))
    };
    let on_restore = {
        let board = board.clone();
        Callback::from(move |c| board.dispatch(BoardAction::RestoreCards(logic::without_titles(c))))
    };
    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <p>{ t.t("keyboard") }</p>
            <div class="demo mb-5" style="border-radius:var(--radius-lg)">
                <Board columns={logic::columns(&t)} cards={(*cards).clone()} group_by={board.group_by} collapsed={board.collapsed.clone()}
                    filter={board.filter.clone()} locale={t.locale()} {epic_name} on_move={send(&board, BoardAction::MoveCard)} {on_restore}
                    on_group_by={send(&board, BoardAction::SetGroupBy)} on_toggle_lane={send(&board, BoardAction::ToggleLane)}
                    on_collapse={send(&board, BoardAction::SetCollapsed)} on_filter={send(&board, BoardAction::SetFilter)} />
            </div>
        </PageShell>
    }
}

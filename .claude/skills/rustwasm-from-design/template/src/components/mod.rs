//! Reusable components: one folder per family, each with the component(s) (`mod.rs`), styles (`<family>.css`,
//! generated from the design system by scaffold.mjs) and tests (the `tests` module at the bottom of `mod.rs`).
pub mod board;
pub mod buttons;
pub mod colors;
pub mod dashboard;
pub mod footer;
pub mod forms;
pub mod grid;
pub mod header;
pub mod icon;
pub mod media;
pub mod modal;
pub mod panels;
pub mod spinner;
pub mod table;
pub mod tabs;
pub mod typography;

use std::sync::atomic::{AtomicUsize, Ordering};
use yew::prelude::*;

/// A unique id prefix per component instance (for label/aria wiring).
#[hook]
pub fn use_uid(prefix: &'static str) -> String {
    static NEXT: AtomicUsize = AtomicUsize::new(1);
    (*use_state(|| format!("{prefix}{}", NEXT.fetch_add(1, Ordering::Relaxed)))).clone()
}

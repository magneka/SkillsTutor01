//! Full-page loading overlay (spinner page) and toast notifications.
use gloo_timers::callback::Timeout;
use std::cell::Cell;
use std::rc::Rc;
use yew::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum ToastType {
    Info,
    Success,
    Warning,
    Danger,
}

impl ToastType {
    /// Extra class on `.toast` (info uses the plain style).
    pub fn class(self) -> Option<&'static str> {
        match self {
            ToastType::Info => None,
            ToastType::Success => Some("toast-success"),
            ToastType::Warning => Some("toast-warning"),
            ToastType::Danger => Some("toast-danger"),
        }
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct ToastItem {
    pub id: u32,
    pub text: String,
    pub kind: ToastType,
}

#[derive(Clone, PartialEq, Debug, Default)]
pub struct Overlay {
    pub visible: bool,
    pub text: String,
}

#[derive(Clone, PartialEq, Debug, Default)]
pub struct UiState {
    pub overlay: Overlay,
    pub toasts: Vec<ToastItem>,
}

pub enum UiAction {
    ShowOverlay(String),
    HideOverlay,
    Toast(ToastItem),
    Dismiss(u32),
}

impl Reducible for UiState {
    type Action = UiAction;
    fn reduce(self: Rc<Self>, action: Self::Action) -> Rc<Self> {
        let mut s = (*self).clone();
        match action {
            UiAction::ShowOverlay(text) => s.overlay = Overlay { visible: true, text },
            UiAction::HideOverlay => s.overlay.visible = false,
            UiAction::Toast(t) => s.toasts.push(t),
            UiAction::Dismiss(id) => s.toasts.retain(|t| t.id != id),
        }
        Rc::new(s)
    }
}

pub type UiStore = UseReducerHandle<UiState>;

#[hook]
pub fn use_ui() -> UiStore {
    use_context::<UiStore>().expect("wrap the app in <StoreProvider>")
}

thread_local! { static NEXT_ID: Cell<u32> = const { Cell::new(1) }; }

/// `toast.success("Saved")`: shown with the design system's own `.toast` styles (see Toaster), gone after 3.5 s.
#[derive(Clone, PartialEq)]
pub struct Toast(UseReducerDispatcher<UiState>);

impl Toast {
    pub fn new(dispatcher: UseReducerDispatcher<UiState>) -> Self {
        Self(dispatcher)
    }
    pub fn show(&self, text: impl Into<String>, kind: ToastType, ms: u32) -> u32 {
        let id = NEXT_ID.with(|n| {
            let id = n.get();
            n.set(id + 1);
            id
        });
        self.0.dispatch(UiAction::Toast(ToastItem { id, text: text.into(), kind }));
        if ms > 0 {
            let d = self.0.clone();
            Timeout::new(ms, move || d.dispatch(UiAction::Dismiss(id))).forget();
        }
        id
    }
    pub fn info(&self, text: impl Into<String>) -> u32 {
        self.show(text, ToastType::Info, 3500)
    }
    pub fn success(&self, text: impl Into<String>) -> u32 {
        self.show(text, ToastType::Success, 3500)
    }
    pub fn warning(&self, text: impl Into<String>) -> u32 {
        self.show(text, ToastType::Warning, 3500)
    }
    pub fn error(&self, text: impl Into<String>) -> u32 {
        self.show(text, ToastType::Danger, 3500)
    }
}

#[hook]
pub fn use_toast() -> Toast {
    Toast::new(use_ui().dispatcher())
}

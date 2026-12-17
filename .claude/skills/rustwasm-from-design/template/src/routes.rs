//! Routes (yew-router). Unknown paths show the home page.
use crate::pages;
use yew::prelude::*;
use yew_router::prelude::*;

#[derive(Routable, Clone, Copy, PartialEq, Eq, Debug)]
pub enum Route {
    #[at("/")]
    Home,
    #[at("/colors")]
    Colors,
    #[at("/typography")]
    Typography,
    #[at("/grid")]
    Grid,
    #[at("/buttons")]
    Buttons,
    #[at("/tabs")]
    Tabs,
    #[at("/forms")]
    Forms,
    #[at("/table")]
    Table,
    #[at("/board")]
    Board,
    #[at("/modals")]
    Modals,
    #[at("/spinner")]
    Spinner,
    #[at("/panels")]
    Panels,
    #[at("/media")]
    Media,
    #[at("/dashboard")]
    Dashboard,
    #[at("/header-footer")]
    HeaderFooter,
    #[not_found]
    #[at("/404")]
    NotFound,
}

/// Page component per route.
pub fn switch(route: Route) -> Html {
    match route {
        Route::Home | Route::NotFound => html! { <pages::home::HomePage /> },
        Route::Colors => html! { <pages::colors::ColorsPage /> },
        Route::Typography => html! { <pages::typography::TypographyPage /> },
        Route::Grid => html! { <pages::grid::GridPage /> },
        Route::Buttons => html! { <pages::buttons::ButtonsPage /> },
        Route::Tabs => html! { <pages::tabs::TabsPage /> },
        Route::Forms => html! { <pages::forms::FormsPage /> },
        Route::Table => html! { <pages::table::TablePage /> },
        Route::Board => html! { <pages::board::BoardPage /> },
        Route::Modals => html! { <pages::modals::ModalsPage /> },
        Route::Spinner => html! { <pages::spinner::SpinnerPage /> },
        Route::Panels => html! { <pages::panels::PanelsPage /> },
        Route::Media => html! { <pages::media::MediaPage /> },
        Route::Dashboard => html! { <pages::dashboard::DashboardPage /> },
        Route::HeaderFooter => html! { <pages::header_footer::HeaderFooterPage /> },
    }
}

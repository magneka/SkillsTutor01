//! Menu structure: groups with pages (dropdowns) and single pages. Labels come from common i18n "menu.<key>".
use crate::routes::Route;

#[derive(Clone, Copy, PartialEq, Debug)]
pub struct NavPage {
    pub key: &'static str,
    pub route: Route,
}

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum NavEntry {
    Page(NavPage),
    Group { key: &'static str, children: &'static [NavPage] },
}

const fn page(key: &'static str, route: Route) -> NavPage {
    NavPage { key, route }
}

pub const NAV: &[NavEntry] = &[
    NavEntry::Group { key: "foundations", children: &[page("colors", Route::Colors), page("typography", Route::Typography), page("grid", Route::Grid)] },
    NavEntry::Group {
        key: "components",
        children: &[
            page("buttons", Route::Buttons),
            page("tabs", Route::Tabs),
            page("forms", Route::Forms),
            page("table", Route::Table),
            page("board", Route::Board),
            page("modals", Route::Modals),
            page("spinner", Route::Spinner),
        ],
    },
    NavEntry::Group { key: "content", children: &[page("panels", Route::Panels), page("media", Route::Media)] },
    NavEntry::Page(page("dashboard", Route::Dashboard)),
    NavEntry::Page(page("headerFooter", Route::HeaderFooter)),
];

impl NavEntry {
    pub fn key(&self) -> &'static str {
        match self {
            NavEntry::Page(p) => p.key,
            NavEntry::Group { key, .. } => key,
        }
    }
}

/// Every page in menu order.
pub fn all_pages() -> Vec<NavPage> {
    NAV.iter()
        .flat_map(|e| match e {
            NavEntry::Page(p) => vec![*p],
            NavEntry::Group { children, .. } => children.to_vec(),
        })
        .collect()
}

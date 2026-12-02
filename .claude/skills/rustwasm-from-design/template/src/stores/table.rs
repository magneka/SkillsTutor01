//! Table data + sort/filter/paging. Filtering and sorting happen here (recomputed only when an input changes);
//! the DataTable component is presentational.
use super::demo_data::{generate_rows, PersonRow};
use crate::intl::{Collator, DateFormat, NumberFormat};
use crate::theme::config;
use gloo_timers::future::TimeoutFuture;
use std::cmp::Ordering;
use std::collections::HashMap;
use std::rc::Rc;
use yew::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum SortKey {
    Id,
    Name,
    City,
    Department,
    Salary,
    Started,
    Active,
}

impl SortKey {
    pub const ALL: [SortKey; 7] = [SortKey::Id, SortKey::Name, SortKey::City, SortKey::Department, SortKey::Salary, SortKey::Started, SortKey::Active];
    pub fn as_str(self) -> &'static str {
        match self {
            SortKey::Id => "id",
            SortKey::Name => "name",
            SortKey::City => "city",
            SortKey::Department => "department",
            SortKey::Salary => "salary",
            SortKey::Started => "started",
            SortKey::Active => "active",
        }
    }
    pub fn parse(s: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|k| k.as_str() == s)
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum SortDir {
    Asc,
    Desc,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Sort {
    pub key: SortKey,
    pub dir: SortDir,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Status {
    Idle,
    Loading,
    Succeeded,
    Failed,
}

/// Lower-cased search text per row (name, city, department, id, formatted salary and date) for one locale.
pub fn build_haystack(rows: &[PersonRow], locale: &str) -> Vec<String> {
    let money = NumberFormat::money(locale);
    let date = DateFormat::new(locale, &[]);
    rows.iter()
        .map(|r| format!("{}\u{1}{}\u{1}{}\u{1}{}\u{1}{}\u{1}{}", r.name, r.city, r.department, r.id, money.format(r.salary), date.format_iso(&r.started)).to_lowercase())
        .collect()
}

/// Ranks of the distinct values in locale order, so 10 000 rows sort with few calls into Intl.
fn ranks<'a>(values: impl Iterator<Item = &'a str>, collator: &Collator) -> HashMap<&'a str, usize> {
    let mut uniq: Vec<&str> = values.collect();
    uniq.sort_unstable();
    uniq.dedup();
    uniq.sort_by(|a, b| collator.compare(a, b));
    let mut out = HashMap::new();
    let mut rank = 0;
    for (i, v) in uniq.iter().enumerate() {
        if i > 0 && collator.compare(uniq[i - 1], v) != Ordering::Equal {
            rank = i;
        }
        out.insert(*v, rank);
    }
    out
}

/// Indices of the rows that match the search + department, sorted with the locale's collation
/// (Æ Ø Å after Z in nb/nn, Å near A in en). `haystack` comes from [`build_haystack`].
pub fn filter_sort(rows: &[PersonRow], haystack: &[String], search: &str, department: &str, sort: Option<Sort>, locale: &str) -> Vec<usize> {
    let term = search.trim().to_lowercase();
    let mut out: Vec<usize> = (0..rows.len())
        .filter(|&i| (department.is_empty() || rows[i].department == department) && (term.is_empty() || haystack.get(i).is_some_and(|h| h.contains(&term))))
        .collect();
    if let Some(Sort { key, dir }) = sort {
        fn text(key: SortKey, r: &PersonRow) -> &str {
            match key {
                SortKey::Name => &r.name,
                SortKey::City => &r.city,
                SortKey::Department => &r.department,
                _ => &r.started,
            }
        }
        // one sortable number per row: the value itself, or the locale rank of the text
        let keys: Vec<f64> = match key {
            SortKey::Id => rows.iter().map(|r| f64::from(r.id)).collect(),
            SortKey::Salary => rows.iter().map(|r| r.salary).collect(),
            SortKey::Active => rows.iter().map(|r| f64::from(u8::from(r.active))).collect(),
            _ => {
                let rank = ranks(out.iter().map(|&i| text(key, &rows[i])), &Collator::new(locale));
                rows.iter().map(|r| rank.get(text(key, r)).copied().unwrap_or(0) as f64).collect()
            }
        };
        out.sort_by(|a, b| {
            let o = keys[*a].total_cmp(&keys[*b]);
            if dir == SortDir::Asc {
                o
            } else {
                o.reverse()
            }
        });
    }
    out
}

/// One page of the visible rows.
#[derive(Clone, PartialEq, Debug)]
pub struct View {
    pub rows: Vec<PersonRow>,
    pub total: usize,
    pub page: usize,
    pub page_count: usize,
}

#[derive(Clone, PartialEq, Debug)]
pub struct TableState {
    pub rows: Rc<Vec<PersonRow>>,
    pub status: Status,
    pub error: Option<String>,
    pub search: String,
    pub department: String,
    pub sort: Option<Sort>,
    pub page: usize,
    pub page_size: usize,
    /// Intl locale used for search text and sorting (follows the language store).
    pub locale: String,
    haystack: Rc<Vec<String>>,
    /// Indices of the filtered + sorted rows.
    pub visible: Rc<Vec<usize>>,
}

impl Default for TableState {
    fn default() -> Self {
        Self {
            rows: Rc::new(vec![]),
            status: Status::Idle,
            error: None,
            search: String::new(),
            department: String::new(),
            sort: None,
            page: 1,
            page_size: config().table.default_page_size,
            locale: config().i18n.default_language.locale().to_string(),
            haystack: Rc::new(vec![]),
            visible: Rc::new(vec![]),
        }
    }
}

impl TableState {
    pub fn view(&self) -> View {
        let total = self.visible.len();
        let page_count = total.div_ceil(self.page_size).max(1);
        let page = self.page.clamp(1, page_count);
        let rows = self.visible.iter().skip((page - 1) * self.page_size).take(self.page_size).map(|&i| self.rows[i].clone()).collect();
        View { rows, total, page, page_count }
    }
    /// The visible rows (filtered + sorted).
    pub fn visible_rows(&self) -> impl Iterator<Item = &PersonRow> {
        self.visible.iter().map(|&i| &self.rows[i])
    }
    fn refilter(&mut self) {
        self.visible = Rc::new(filter_sort(&self.rows, &self.haystack, &self.search, &self.department, self.sort, &self.locale));
    }
}

pub enum TableAction {
    Loading,
    Loaded(Vec<PersonRow>),
    Failed(String),
    SetSearch(String),
    SetDepartment(String),
    ToggleSort(SortKey),
    SetPage(usize),
    SetPageSize(usize),
    SetLocale(String),
}

impl Reducible for TableState {
    type Action = TableAction;
    fn reduce(self: Rc<Self>, action: Self::Action) -> Rc<Self> {
        let mut s = (*self).clone();
        match action {
            TableAction::Loading => {
                s.status = Status::Loading;
                s.error = None;
            }
            TableAction::Loaded(rows) => {
                s.haystack = Rc::new(build_haystack(&rows, &s.locale));
                s.rows = Rc::new(rows);
                s.status = Status::Succeeded;
                s.page = 1;
                s.refilter();
            }
            TableAction::Failed(e) => {
                s.status = Status::Failed;
                s.error = Some(e);
            }
            TableAction::SetSearch(q) => {
                s.search = q;
                s.page = 1;
                s.refilter();
            }
            TableAction::SetDepartment(d) => {
                s.department = d;
                s.page = 1;
                s.refilter();
            }
            TableAction::ToggleSort(key) => {
                s.sort = Some(match s.sort {
                    Some(Sort { key: k, dir: SortDir::Asc }) if k == key => Sort { key, dir: SortDir::Desc },
                    Some(Sort { key: k, dir: SortDir::Desc }) if k == key => Sort { key, dir: SortDir::Asc },
                    _ => Sort { key, dir: SortDir::Asc },
                });
                s.page = 1;
                s.refilter();
            }
            TableAction::SetPage(p) => s.page = p.max(1),
            TableAction::SetPageSize(n) => {
                s.page_size = n.max(1);
                s.page = 1;
            }
            TableAction::SetLocale(l) => {
                if l == s.locale {
                    return self;
                }
                s.locale = l;
                s.haystack = Rc::new(build_haystack(&s.rows, &s.locale));
                s.refilter();
            }
        }
        Rc::new(s)
    }
}

pub type TableStore = UseReducerHandle<TableState>;

#[hook]
pub fn use_table() -> TableStore {
    use_context::<TableStore>().expect("wrap the app in <StoreProvider>")
}

/// Simulated API call: delivers demo rows after a short delay, or fails on request.
pub async fn fetch_rows(store: UseReducerDispatcher<TableState>, count: usize, fail: bool) -> Result<usize, String> {
    store.dispatch(TableAction::Loading);
    TimeoutFuture::new(700).await;
    if fail {
        let e = "HTTP 503".to_string();
        store.dispatch(TableAction::Failed(e.clone()));
        return Err(e);
    }
    let rows = generate_rows(count, 42);
    let n = rows.len();
    store.dispatch(TableAction::Loaded(rows));
    Ok(n)
}

#[cfg(test)]
mod tests {
    use super::*;
    use wasm_bindgen_test::wasm_bindgen_test;

    fn with_rows(names: &[&str]) -> Rc<TableState> {
        let rows = names
            .iter()
            .enumerate()
            .map(|(i, n)| PersonRow {
                id: i as u32 + 1,
                name: n.to_string(),
                city: "Oslo".into(),
                department: if i % 2 == 1 { "Design" } else { "Salg" }.into(),
                salary: 1000.5 * (i as f64 + 1.0),
                started: format!("2020-01-0{}", i % 9 + 1),
                active: true,
            })
            .collect();
        Rc::new(TableState::default()).reduce(TableAction::SetLocale("nb-NO".into())).reduce(TableAction::Loaded(rows))
    }
    fn names(s: &TableState) -> Vec<String> {
        s.visible_rows().map(|r| r.name.clone()).collect()
    }

    #[wasm_bindgen_test]
    fn sorts_ae_oe_aa_after_z_in_norwegian_but_aa_with_a_in_english() {
        let s = with_rows(&["Åse", "Zara", "Anders", "Øystein", "Ærlend"]).reduce(TableAction::ToggleSort(SortKey::Name));
        assert_eq!(names(&s), ["Anders", "Zara", "Ærlend", "Øystein", "Åse"]);
        let en = names(&s.reduce(TableAction::SetLocale("en-GB".into())));
        assert!(en.iter().position(|n| n == "Åse") < en.iter().position(|n| n == "Zara"));
    }

    #[wasm_bindgen_test]
    fn toggles_direction_and_sorts_numbers_numerically() {
        let s = with_rows(&["a", "b", "c"]).reduce(TableAction::ToggleSort(SortKey::Salary)).reduce(TableAction::ToggleSort(SortKey::Salary));
        assert_eq!(s.visible_rows().map(|r| r.id).collect::<Vec<_>>(), [3, 2, 1]);
    }

    #[wasm_bindgen_test]
    fn filters_by_search_incl_locale_formatted_numbers_and_department() {
        let s = with_rows(&["Kari", "Ola", "Kåre", "Nils"]);
        assert_eq!(names(&s.clone().reduce(TableAction::SetSearch("kå".into()))), ["Kåre"]);
        let formatted = NumberFormat::money("nb-NO").format(2001.0);
        assert_eq!(s.clone().reduce(TableAction::SetSearch(formatted)).visible.len(), 1);
        let d = s.reduce(TableAction::SetDepartment("Design".into()));
        assert!(d.visible_rows().all(|r| r.department == "Design"));
    }

    #[wasm_bindgen_test]
    fn pages_through_10_000_rows_quickly() {
        let s = Rc::new(TableState::default()).reduce(TableAction::Loaded(generate_rows(10_000, 42))).reduce(TableAction::SetPageSize(50)).reduce(TableAction::SetPage(3));
        let t0 = js_sys::Date::now();
        let s = s.reduce(TableAction::ToggleSort(SortKey::City));
        let view = s.view();
        assert!(js_sys::Date::now() - t0 < 500.0, "sorting took too long");
        assert_eq!((view.total, view.page, view.page_count, view.rows.len()), (10_000, 1, 200, 50));
    }

    #[wasm_bindgen_test]
    fn resets_to_page_1_when_the_search_changes() {
        let s = with_rows(&["a"]).reduce(TableAction::SetPage(5)).reduce(TableAction::SetSearch("x".into()));
        assert_eq!(s.page, 1);
    }

    #[wasm_bindgen_test]
    fn demo_data_is_deterministic() {
        assert_eq!(generate_rows(3, 42), generate_rows(3, 42));
        assert!(generate_rows(200, 42).iter().all(|r| r.started.len() == 10 && r.started.as_str() >= "2012-01-01" && r.started.as_str() <= "2025-12-31"));
    }
}

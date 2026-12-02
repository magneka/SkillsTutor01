use crate::components::dashboard::{KpiCardProps, Part, Series, Trend};
use crate::components::icon::IconName;
use crate::i18n::{Bundle, T};
use crate::intl::NumberFormat;

pub const TEXT: Bundle = [include_str!("nb.json"), include_str!("nn.json"), include_str!("en.json")];
/// Column labels are shared with the table page.
pub const TABLE_TEXT: Bundle = crate::pages::table::TEXT;

pub const GROWTH: [f64; 12] = [12.0, 18.0, 15.0, 24.0, 28.0, 26.0, 34.0, 39.0, 36.0, 44.0, 49.0, 55.0];

pub fn total(locale: &str) -> String {
    NumberFormat::plain(locale).format(1284.0)
}

/// KPI cards, formatted for the language.
pub fn kpis(t: &T) -> Vec<KpiCardProps> {
    let loc = t.locale();
    let compact = NumberFormat::new(loc, &[("notation", "compact".into()), ("maximumFractionDigits", 1.into())]);
    let one = NumberFormat::new(loc, &[("maximumFractionDigits", 1.into())]);
    let kpi =
        |label: String, value: String, delta: String, trend, icon| KpiCardProps { label: label.into(), value: value.into(), delta: Some(delta.into()), trend, icon: Some(icon) };
    vec![
        kpi(t.t("revenue"), format!("kr {}", compact.format(1_240_000.0)), format!("12,4 % {}", t.t("vsLast")), Trend::Up, IconName::Chart),
        kpi(t.t("users"), total(loc), "8,1 %".into(), Trend::Up, IconName::User),
        kpi(t.t("tickets"), "37".into(), format!("3 {}", t.t("sinceY")), Trend::Down, IconName::Mail),
        kpi(t.t("satisfaction"), format!("{} / 5", one.format(4.7)), "0,2".into(), Trend::Up, IconName::Star),
    ]
}

pub fn sales(t: &T) -> Vec<Series> {
    vec![
        Series { name: t.t("thisYear"), color: "var(--primary)".into(), values: vec![42.0, 55.0, 48.0, 62.0, 70.0, 66.0, 78.0, 74.0, 85.0, 80.0, 92.0, 98.0] },
        Series { name: t.t("lastYear"), color: "var(--accent-600)".into(), values: vec![30.0, 38.0, 35.0, 44.0, 47.0, 50.0, 52.0, 58.0, 60.0, 63.0, 66.0, 72.0] },
    ]
}

pub fn plans() -> Vec<Part> {
    [("Business", 45.0, "var(--primary)"), ("Pro", 25.0, "var(--accent-600)"), ("Free", 18.0, "var(--extra1)"), ("Enterprise", 12.0, "var(--secondary)")]
        .into_iter()
        .map(|(n, v, c)| Part { name: n.into(), value: v, color: c.into() })
        .collect()
}

/// (text key, time key, colour)
pub const ACTIVITY: [(&str, &str, &str); 3] = [("act1", "ago1", "var(--primary)"), ("act2", "ago2", "var(--accent-600)"), ("act3", "ago3", "var(--extra1)")];

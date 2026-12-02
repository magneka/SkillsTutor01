//! Dashboard parts: KPI cards, progress bars and SVG charts (colours are CSS variables, e.g. "var(--primary)").
use crate::components::icon::{Icon, IconName};
use crate::components::use_uid;
use yew::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum Trend {
    #[default]
    Up,
    Down,
}

#[derive(Properties, PartialEq, Clone)]
pub struct KpiCardProps {
    pub label: AttrValue,
    pub value: AttrValue,
    #[prop_or_default]
    pub delta: Option<AttrValue>,
    #[prop_or_default]
    pub trend: Trend,
    #[prop_or_default]
    pub icon: Option<IconName>,
}

#[function_component]
pub fn KpiCard(p: &KpiCardProps) -> Html {
    let (cls, arrow) = match p.trend {
        Trend::Up => ("up", "▲"),
        Trend::Down => ("down", "▼"),
    };
    html! {
        <div class="kpi">
            <div class="kpi-label">{ p.label.clone() }if let Some(i) = p.icon { <span class="icon-badge"><Icon name={i} /></span> }</div>
            <div class="kpi-value">{ p.value.clone() }</div>
            if let Some(d) = &p.delta { <span class={classes!("kpi-delta", cls)}>{ format!("{arrow} {d}") }</span> }
        </div>
    }
}

#[derive(Properties, PartialEq)]
pub struct ProgressBarProps {
    pub value: u8,
    pub label: AttrValue,
    #[prop_or_default]
    pub color: Option<AttrValue>,
}

#[function_component]
pub fn ProgressBar(p: &ProgressBarProps) -> Html {
    let bg = p.color.as_ref().map(|c| format!(";background:{c}")).unwrap_or_default();
    html! {
        <>
            <small>{ p.label.clone() }</small>
            <div class="progress" role="progressbar" aria-valuenow={p.value.to_string()} aria-valuemin="0" aria-valuemax="100" aria-label={p.label.clone()}>
                <span style={format!("width:{}%{bg}", p.value)}></span>
            </div>
        </>
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct Series {
    pub name: String,
    pub color: String,
    pub values: Vec<f64>,
}

#[derive(Properties, PartialEq)]
pub struct BarChartProps {
    pub labels: Vec<String>,
    pub series: Vec<Series>,
    pub label: AttrValue,
}

/// Grouped bar chart.
#[function_component]
pub fn BarChart(p: &BarChartProps) -> Html {
    let (w, h, pad) = (560.0, 220.0, 28.0);
    let max = p.series.iter().flat_map(|s| s.values.iter().copied()).fold(100.0_f64, f64::max);
    let k = (h - 30.0) / max;
    let bw = (w - pad) / p.labels.len().max(1) as f64;
    let gw = (bw - 8.0) / p.series.len().max(1) as f64;
    html! {
        <figure class="m-0">
            <svg class="chart" viewBox={format!("0 0 {w} {h}")} role="img" aria-label={p.label.clone()}>
                { for [0.0, 0.25, 0.5, 0.75, 1.0].iter().map(|f| {
                    let y = h - 20.0 - f * max * k;
                    html! { <g><line x1={pad.to_string()} x2={w.to_string()} y1={y.to_string()} y2={y.to_string()} stroke="var(--border)" /><text x="0" y={(y + 4.0).to_string()}>{ (f * max).round() }</text></g> }
                }) }
                { for p.labels.iter().enumerate().map(|(i, l)| html! {
                    <g>
                        { for p.series.iter().enumerate().map(|(j, s)| {
                            let v = s.values.get(i).copied().unwrap_or(0.0);
                            html! {
                                <rect x={(pad + i as f64 * bw + 4.0 + j as f64 * gw).to_string()} y={(h - 20.0 - v * k).to_string()} width={(gw - 3.0).to_string()}
                                    height={(v * k).to_string()} rx="3" fill={s.color.clone()}><title>{ format!("{} {l}: {v}", s.name) }</title></rect>
                            }
                        }) }
                        <text x={(pad + i as f64 * bw + bw / 2.0 - 3.0).to_string()} y={(h - 4.0).to_string()}>{ l }</text>
                    </g>
                }) }
            </svg>
            <figcaption class="legend">{ for p.series.iter().map(|s| html! { <span><i style={format!("background:{}", s.color)}></i>{ &s.name }</span> }) }</figcaption>
        </figure>
    }
}

#[derive(Properties, PartialEq)]
pub struct LineChartProps {
    pub values: Vec<f64>,
    #[prop_or(AttrValue::Static("var(--extra1)"))]
    pub color: AttrValue,
    pub label: AttrValue,
}

#[function_component]
pub fn LineChart(p: &LineChartProps) -> Html {
    let (w, h) = (360.0, 180.0);
    let uid = use_uid("lc");
    let gid = format!("lc-fill-{uid}");
    let max = p.values.iter().copied().fold(f64::MIN, f64::max) * 1.1;
    let n = (p.values.len().max(2) - 1) as f64;
    let pts: Vec<(f64, f64)> = p.values.iter().enumerate().map(|(i, v)| (i as f64 * (w / n), h - 10.0 - (v / max) * (h - 20.0))).collect();
    let path: String = pts.iter().enumerate().map(|(i, (x, y))| format!("{}{x} {y}", if i == 0 { "M" } else { "L" })).collect::<Vec<_>>().join(" ");
    let c = p.color.clone();
    html! {
        <svg class="chart" viewBox={format!("0 0 {w} {h}")} role="img" aria-label={p.label.clone()}>
            <defs><linearGradient id={gid.clone()} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color={c.clone()} stop-opacity=".35" /><stop offset="1" stop-color={c.clone()} stop-opacity="0" /></linearGradient></defs>
            <path d={format!("{path} L{w} {h} L0 {h}Z")} fill={format!("url(#{gid})")} />
            <path d={path} fill="none" stroke={c.clone()} stroke-width="3" stroke-linejoin="round" />
            { for pts.iter().map(|(x, y)| html! { <circle cx={x.to_string()} cy={y.to_string()} r="3.5" fill="var(--surface)" stroke={c.clone()} stroke-width="2" /> }) }
        </svg>
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct Part {
    pub name: String,
    pub value: f64,
    pub color: String,
}

#[derive(Properties, PartialEq)]
pub struct DonutChartProps {
    pub parts: Vec<Part>,
    pub center: AttrValue,
    pub sub: AttrValue,
    pub label: AttrValue,
}

#[function_component]
pub fn DonutChart(p: &DonutChartProps) -> Html {
    let r = 60.0;
    let circ = 2.0 * std::f64::consts::PI * r;
    let total: f64 = p.parts.iter().map(|x| x.value).sum::<f64>().max(1.0);
    let mut off = 0.0;
    let arcs: Vec<(&Part, f64, f64)> = p
        .parts
        .iter()
        .map(|x| {
            let len = circ * x.value / total;
            let a = (x, len, off);
            off += len;
            a
        })
        .collect();
    html! {
        <figure class="m-0 text-center">
            <svg class="chart" viewBox="0 0 180 180" style="max-width:220px;margin:auto" role="img" aria-label={p.label.clone()}>
                { for arcs.iter().map(|(x, len, off)| html! {
                    <circle r={r.to_string()} cx="90" cy="90" fill="none" stroke={x.color.clone()} stroke-width="26" stroke-dasharray={format!("{len} {circ}")}
                        stroke-dashoffset={(-off).to_string()} transform="rotate(-90 90 90)"><title>{ format!("{}: {}", x.name, x.value) }</title></circle>
                }) }
                <text x="90" y="86" text-anchor="middle" style="font-size:24px;font-weight:700;fill:var(--text)">{ p.center.clone() }</text>
                <text x="90" y="106" text-anchor="middle">{ p.sub.clone() }</text>
            </svg>
            <figcaption class="legend" style="justify-content:center">{ for p.parts.iter().map(|x| html! { <span><i style={format!("background:{}", x.color)}></i>{ &x.name }</span> }) }</figcaption>
        </figure>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::{count, render};
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    async fn kpi_and_progress() {
        let s = render(html! { <KpiCard label="Omsetning" value="1,2 mill." delta="12 %" trend={Trend::Down} icon={IconName::Chart} /> }).await;
        assert!(s.contains("kpi-delta down") && s.contains("▼ 12 %") && s.contains("#i-chart"));
        let s = render(html! { <ProgressBar value={72} label="Brukt" color="var(--success)" /> }).await;
        assert!(s.contains(r#"role="progressbar""#) && s.contains(r#"aria-valuenow="72""#) && s.contains("width:72%;background:var(--success)"));
    }

    #[wasm_bindgen_test]
    async fn charts_render_a_mark_per_value() {
        let series = vec![
            Series { name: "I år".into(), color: "var(--primary)".into(), values: vec![1.0, 2.0, 3.0] },
            Series { name: "I fjor".into(), color: "var(--accent)".into(), values: vec![3.0, 2.0, 1.0] },
        ];
        let s = render(html! { <BarChart label="Salg" labels={vec!["J".into(), "F".into(), "M".into()]} {series} /> }).await;
        assert_eq!(count(&s, "<rect"), 6);
        let s = render(html! { <LineChart label="Vekst" values={vec![1.0, 4.0, 2.0, 5.0]} /> }).await;
        assert_eq!(count(&s, "<circle"), 4);
        let parts = vec![Part { name: "A".into(), value: 1.0, color: "red".into() }, Part { name: "B".into(), value: 3.0, color: "blue".into() }];
        let s = render(html! { <DonutChart label="Planer" center="4" sub="brukere" {parts} /> }).await;
        assert_eq!(count(&s, "<circle"), 2);
        assert!(s.contains(r#"role="img""#));
    }
}

//! Bootstrap-compatible grid: `<Row g={4}><Col xs={12} md={6} offset_md={3}>…</Col></Row>`.
use yew::html::IntoPropValue;
use yew::prelude::*;

/// Column span at a breakpoint: a number (1–12), `Span::Auto` (col-auto) or `Span::Equal` (.col).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum Span {
    #[default]
    Unset,
    N(u8),
    Auto,
    Equal,
}

impl IntoPropValue<Span> for i32 {
    fn into_prop_value(self) -> Span {
        Span::N(self.clamp(1, 12) as u8)
    }
}

/// Spans per breakpoint (handy to keep in data): `Spans { xs: 12.into_span(), lg: 4.into_span(), ..Default::default() }`.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub struct Spans {
    pub xs: Span,
    pub sm: Span,
    pub md: Span,
    pub lg: Span,
    pub xl: Span,
    pub xxl: Span,
}

impl Spans {
    pub fn xs(n: i32) -> Self {
        Self { xs: n.into_prop_value(), ..Default::default() }
    }
    pub fn sm(mut self, n: i32) -> Self {
        self.sm = n.into_prop_value();
        self
    }
    pub fn lg(mut self, n: i32) -> Self {
        self.lg = n.into_prop_value();
        self
    }
}

#[derive(Properties, PartialEq)]
pub struct ContainerProps {
    #[prop_or_default]
    pub fluid: bool,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub children: Html,
}

#[function_component]
pub fn Container(p: &ContainerProps) -> Html {
    html! { <div class={classes!(if p.fluid { "container-fluid" } else { "container-xl" }, p.class.clone())}>{ p.children.clone() }</div> }
}

#[derive(Properties, PartialEq)]
pub struct RowProps {
    /// Gutter 0–5 (both directions).
    #[prop_or_default]
    pub g: Option<u8>,
    #[prop_or_default]
    pub gx: Option<u8>,
    #[prop_or_default]
    pub gy: Option<u8>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub children: Html,
}

#[function_component]
pub fn Row(p: &RowProps) -> Html {
    let class = classes!("row", p.g.map(|g| format!("g-{g}")), p.gx.map(|g| format!("gx-{g}")), p.gy.map(|g| format!("gy-{g}")), p.class.clone());
    html! { <div {class}>{ p.children.clone() }</div> }
}

#[derive(Properties, PartialEq)]
pub struct ColProps {
    #[prop_or_default]
    pub xs: Span,
    #[prop_or_default]
    pub sm: Span,
    #[prop_or_default]
    pub md: Span,
    #[prop_or_default]
    pub lg: Span,
    #[prop_or_default]
    pub xl: Span,
    #[prop_or_default]
    pub xxl: Span,
    /// All spans at once (from data); individual props win.
    #[prop_or_default]
    pub spans: Spans,
    #[prop_or_default]
    pub offset: Option<u8>,
    #[prop_or_default]
    pub offset_sm: Option<u8>,
    #[prop_or_default]
    pub offset_md: Option<u8>,
    #[prop_or_default]
    pub offset_lg: Option<u8>,
    #[prop_or_default]
    pub offset_xl: Option<u8>,
    #[prop_or_default]
    pub offset_xxl: Option<u8>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub children: Html,
}

/// The column classes for the given spans and offsets.
pub fn col_classes(spans: [(&str, Span); 6], offsets: [(&str, Option<u8>); 6]) -> Vec<String> {
    let mut out = Vec::new();
    for (bp, v) in spans {
        let infix = if bp.is_empty() { String::new() } else { format!("-{bp}") };
        match v {
            Span::Unset => {}
            Span::Equal => out.push(format!("col{infix}")),
            Span::Auto => out.push(format!("col{infix}-auto")),
            Span::N(n) => out.push(format!("col{infix}-{n}")),
        }
    }
    for (bp, v) in offsets {
        if let Some(n) = v {
            out.push(if bp.is_empty() { format!("offset-{n}") } else { format!("offset-{bp}-{n}") });
        }
    }
    if !out.iter().any(|c| c.starts_with("col")) {
        out.insert(0, "col".into());
    }
    out
}

#[function_component]
pub fn Col(p: &ColProps) -> Html {
    let pick = |a: Span, b: Span| if a == Span::Unset { b } else { a };
    let s = &p.spans;
    let class = col_classes(
        [("", pick(p.xs, s.xs)), ("sm", pick(p.sm, s.sm)), ("md", pick(p.md, s.md)), ("lg", pick(p.lg, s.lg)), ("xl", pick(p.xl, s.xl)), ("xxl", pick(p.xxl, s.xxl))],
        [("", p.offset), ("sm", p.offset_sm), ("md", p.offset_md), ("lg", p.offset_lg), ("xl", p.offset_xl), ("xxl", p.offset_xxl)],
    );
    html! { <div class={classes!(class, p.class.clone())}>{ p.children.clone() }</div> }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::render;
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    async fn columns_get_breakpoint_and_offset_classes() {
        let s = render(html! { <Row g={3}><Col xs={12} md={6} offset_md={3}>{"a"}</Col><Col>{"b"}</Col><Col xs={Span::Auto}>{"c"}</Col></Row> }).await;
        assert!(s.contains(r#"class="row g-3""#), "{s}");
        assert!(s.contains(r#"class="col-12 col-md-6 offset-md-3""#), "{s}");
        assert!(s.contains(r#"class="col""#) && s.contains(r#"class="col-auto""#), "{s}");
    }

    #[wasm_bindgen_test]
    async fn spans_from_data_and_containers() {
        let s = render(html! { <Container fluid=true><Col spans={Spans::xs(6).lg(3)} /></Container> }).await;
        assert!(s.contains("container-fluid") && s.contains(r#"class="col-6 col-lg-3""#), "{s}");
    }
}

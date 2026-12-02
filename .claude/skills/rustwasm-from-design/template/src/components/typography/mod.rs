//! Font specimen: a font in every available weight, with italics.
use yew::prelude::*;

fn weight_name(w: u32) -> &'static str {
    match w {
        100 => "Thin",
        200 => "ExtraLight",
        300 => "Light",
        400 => "Regular",
        500 => "Medium",
        600 => "SemiBold",
        700 => "Bold",
        800 => "ExtraBold",
        900 => "Black",
        _ => "",
    }
}

#[derive(Properties, PartialEq)]
pub struct FontSpecimenProps {
    pub family: AttrValue,
    pub role: AttrValue,
    #[prop_or(vec![400, 700])]
    pub weights: Vec<u32>,
    #[prop_or(true)]
    pub italic: bool,
    #[prop_or(AttrValue::Static("The quick brown fox jumps over the lazy dog"))]
    pub sample: AttrValue,
}

#[function_component]
pub fn FontSpecimen(p: &FontSpecimenProps) -> Html {
    let ff = format!("font-family:'{}'", p.family);
    html! {
        <div class="font-card">
            <h3 class="mt-0">{ p.family.clone() }</h3>
            <p class="font-role">{ p.role.clone() }</p>
            <div class="specimen" style={ff.clone()}>{"Aa Gg 123"}</div>
            <div class="weights">
                { for p.weights.iter().map(|w| html! {
                    <>
                        <div style={format!("{ff};font-weight:{w}")}><small>{ format!("{w} {}", weight_name(*w)) }</small><span>{ p.sample.clone() }</span></div>
                        if p.italic {
                            <div style={format!("{ff};font-weight:{w};font-style:italic")}><small>{ format!("{w} Italic") }</small><span>{ p.sample.clone() }</span></div>
                        }
                    </>
                }) }
            </div>
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::{count, render};
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    async fn shows_every_weight_with_italics() {
        let s = render(html! { <FontSpecimen family="Inter" role="Brødtekst" weights={vec![300, 400, 700]} /> }).await;
        assert!(s.contains("Inter") && s.contains("300 Light") && s.contains("700 Bold"));
        assert_eq!(count(&s, "font-style:italic"), 3);
        let s = render(html! { <FontSpecimen family="Mono" role="Kode" italic=false /> }).await;
        assert_eq!(count(&s, "font-style:italic"), 0);
    }
}

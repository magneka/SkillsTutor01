//! Form fields: label above, help text below; an error replaces the help text. Disabled greys out label, help and control.
//! Every field is controlled: pass `value` and get changes through `on_change`.
mod dual_list;

pub use dual_list::{DualList, DualListOption};

use crate::components::icon::{Icon, IconName};
use crate::components::use_uid;
use crate::i18n::use_common;
use crate::stores::forms::FieldValue;
use web_sys::{HtmlInputElement, HtmlSelectElement, HtmlTextAreaElement};
use yew::prelude::*;

/// `aria-describedby` for a field with optional help and error texts.
pub fn described_by(id: &str, help: bool, error: bool) -> Option<String> {
    let ids: Vec<String> = [(help && !error).then(|| format!("{id}-h")), error.then(|| format!("{id}-e"))].into_iter().flatten().collect();
    (!ids.is_empty()).then(|| ids.join(" "))
}

fn req(required: bool) -> Html {
    html! { if required { <span class="req" aria-hidden="true">{"*"}</span> } }
}

#[derive(Properties, PartialEq)]
pub struct FieldShellProps {
    pub id: AttrValue,
    pub label: AttrValue,
    #[prop_or_default]
    pub help: Option<AttrValue>,
    #[prop_or_default]
    pub error: Option<AttrValue>,
    #[prop_or_default]
    pub required: bool,
    #[prop_or_default]
    pub disabled: bool,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub children: Html,
}

#[function_component]
pub fn FieldShell(p: &FieldShellProps) -> Html {
    html! {
        <div class={classes!("field", p.error.is_some().then_some("is-invalid"), p.disabled.then_some("is-disabled"), p.class.clone())}>
            <label class="field-label" for={p.id.clone()}>{ p.label.clone() }{ req(p.required) }</label>
            { p.children.clone() }
            if let (Some(h), None) = (&p.help, &p.error) { <small class="field-help" id={format!("{}-h", p.id)}>{ h.clone() }</small> }
            if let Some(e) = &p.error { <small class="field-error" id={format!("{}-e", p.id)} role="alert">{ e.clone() }</small> }
        </div>
    }
}

#[derive(Properties, PartialEq)]
pub struct TextFieldProps {
    pub label: AttrValue,
    #[prop_or_default]
    pub value: AttrValue,
    #[prop_or_default]
    pub on_change: Callback<String>,
    #[prop_or_default]
    pub help: Option<AttrValue>,
    #[prop_or_default]
    pub error: Option<AttrValue>,
    #[prop_or_default]
    pub required: bool,
    #[prop_or_default]
    pub disabled: bool,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub id: Option<AttrValue>,
    /// text | email | password | tel | number | date | url | …
    #[prop_or(AttrValue::Static("text"))]
    pub r#type: AttrValue,
    #[prop_or_default]
    pub placeholder: Option<AttrValue>,
    #[prop_or_default]
    pub autocomplete: Option<AttrValue>,
    #[prop_or_default]
    pub min: Option<AttrValue>,
    #[prop_or_default]
    pub max: Option<AttrValue>,
}

#[function_component]
pub fn TextField(p: &TextFieldProps) -> Html {
    let auto = use_uid("f");
    let id: AttrValue = p.id.clone().unwrap_or_else(|| auto.into());
    let oninput = p.on_change.reform(|e: InputEvent| e.target_unchecked_into::<HtmlInputElement>().value());
    html! {
        <FieldShell id={id.clone()} label={p.label.clone()} help={p.help.clone()} error={p.error.clone()} required={p.required} disabled={p.disabled} class={p.class.clone()}>
            <input id={id.clone()} type={p.r#type.clone()} value={p.value.clone()} required={p.required} disabled={p.disabled}
                aria-invalid={p.error.is_some().to_string()} aria-describedby={described_by(&id, p.help.is_some(), p.error.is_some())}
                placeholder={p.placeholder.clone()} autocomplete={p.autocomplete.clone()} min={p.min.clone()} max={p.max.clone()} {oninput} />
        </FieldShell>
    }
}

#[derive(Properties, PartialEq)]
pub struct TextAreaFieldProps {
    pub label: AttrValue,
    #[prop_or_default]
    pub value: AttrValue,
    #[prop_or_default]
    pub on_change: Callback<String>,
    #[prop_or_default]
    pub help: Option<AttrValue>,
    #[prop_or_default]
    pub error: Option<AttrValue>,
    #[prop_or_default]
    pub required: bool,
    #[prop_or_default]
    pub disabled: bool,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub id: Option<AttrValue>,
}

#[function_component]
pub fn TextAreaField(p: &TextAreaFieldProps) -> Html {
    let auto = use_uid("f");
    let id: AttrValue = p.id.clone().unwrap_or_else(|| auto.into());
    let oninput = p.on_change.reform(|e: InputEvent| e.target_unchecked_into::<HtmlTextAreaElement>().value());
    html! {
        <FieldShell id={id.clone()} label={p.label.clone()} help={p.help.clone()} error={p.error.clone()} required={p.required} disabled={p.disabled} class={p.class.clone()}>
            <textarea id={id.clone()} value={p.value.clone()} required={p.required} disabled={p.disabled}
                aria-invalid={p.error.is_some().to_string()} aria-describedby={described_by(&id, p.help.is_some(), p.error.is_some())} {oninput} />
        </FieldShell>
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct SelectOption {
    pub value: String,
    pub label: String,
}

impl SelectOption {
    pub fn new(value: impl Into<String>, label: impl Into<String>) -> Self {
        Self { value: value.into(), label: label.into() }
    }
}

#[derive(Properties, PartialEq)]
pub struct SelectFieldProps {
    pub label: AttrValue,
    pub options: Vec<SelectOption>,
    /// Text for a single select, a list when `multiple`.
    #[prop_or(FieldValue::Text(String::new()))]
    pub value: FieldValue,
    #[prop_or_default]
    pub on_change: Callback<FieldValue>,
    #[prop_or_default]
    pub multiple: bool,
    #[prop_or_default]
    pub placeholder: Option<AttrValue>,
    #[prop_or_default]
    pub help: Option<AttrValue>,
    #[prop_or_default]
    pub error: Option<AttrValue>,
    #[prop_or_default]
    pub required: bool,
    #[prop_or_default]
    pub disabled: bool,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_default]
    pub id: Option<AttrValue>,
}

#[function_component]
pub fn SelectField(p: &SelectFieldProps) -> Html {
    let auto = use_uid("f");
    let id: AttrValue = p.id.clone().unwrap_or_else(|| auto.into());
    let chosen = p.value.as_list();
    let multiple = p.multiple;
    let onchange = p.on_change.reform(move |e: Event| {
        let s = e.target_unchecked_into::<HtmlSelectElement>();
        if multiple {
            let opts = s.selected_options();
            FieldValue::List((0..opts.length()).filter_map(|i| opts.item(i)).filter_map(|o| o.get_attribute("value")).collect())
        } else {
            FieldValue::Text(s.value())
        }
    });
    html! {
        <FieldShell id={id.clone()} label={p.label.clone()} help={p.help.clone()} error={p.error.clone()} required={p.required} disabled={p.disabled} class={p.class.clone()}>
            <select id={id.clone()} multiple={p.multiple} required={p.required} disabled={p.disabled} aria-invalid={p.error.is_some().to_string()}
                aria-describedby={described_by(&id, p.help.is_some(), p.error.is_some())} {onchange}>
                if let (Some(ph), false) = (&p.placeholder, p.multiple) { <option value="" selected={chosen.is_empty()}>{ ph.clone() }</option> }
                { for p.options.iter().map(|o| html! { <option key={o.value.clone()} value={o.value.clone()} selected={chosen.contains(&o.value)}>{ o.label.clone() }</option> }) }
            </select>
        </FieldShell>
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum ChoiceType {
    Radio,
    Checkbox,
    Switch,
}

#[derive(Clone, PartialEq, Debug)]
pub struct ChoiceOption {
    pub value: String,
    pub label: String,
    pub disabled: bool,
}

impl ChoiceOption {
    pub fn new(value: impl Into<String>, label: impl Into<String>) -> Self {
        Self { value: value.into(), label: label.into(), disabled: false }
    }
}

#[derive(Properties, PartialEq)]
pub struct ChoiceGroupProps {
    pub r#type: ChoiceType,
    pub legend: AttrValue,
    pub options: Vec<ChoiceOption>,
    /// radio: the chosen value (text); checkbox/switch: the checked values (list)
    pub value: FieldValue,
    #[prop_or_default]
    pub on_change: Callback<FieldValue>,
    #[prop_or_default]
    pub help: Option<AttrValue>,
    #[prop_or_default]
    pub error: Option<AttrValue>,
    #[prop_or_default]
    pub required: bool,
    #[prop_or_default]
    pub disabled: bool,
}

/// The new value after clicking `v`.
pub fn toggle_choice(kind: ChoiceType, value: &FieldValue, v: &str) -> FieldValue {
    if kind == ChoiceType::Radio {
        return FieldValue::Text(v.to_string());
    }
    let mut list = value.as_list();
    if let Some(i) = list.iter().position(|x| x == v) {
        list.remove(i);
    } else {
        list.push(v.to_string());
    }
    FieldValue::List(list)
}

#[function_component]
pub fn ChoiceGroup(p: &ChoiceGroupProps) -> Html {
    let name = use_uid("c");
    let checked = p.value.as_list();
    html! {
        <fieldset class={classes!("field", p.error.is_some().then_some("is-invalid"), p.disabled.then_some("is-disabled"))} disabled={p.disabled}>
            <legend class="field-label">{ p.legend.clone() }{ req(p.required) }</legend>
            { for p.options.iter().map(|o| {
                let onchange = { let (cb, kind, value, v) = (p.on_change.clone(), p.r#type, p.value.clone(), o.value.clone()); Callback::from(move |_: Event| cb.emit(toggle_choice(kind, &value, &v))) };
                html! {
                    <label key={o.value.clone()} class={classes!("check", (p.r#type == ChoiceType::Switch).then_some("switch"))}>
                        <input type={if p.r#type == ChoiceType::Radio { "radio" } else { "checkbox" }} role={(p.r#type == ChoiceType::Switch).then_some("switch")}
                            name={name.clone()} value={o.value.clone()} checked={checked.contains(&o.value)} disabled={p.disabled || o.disabled}
                            aria-invalid={p.error.is_some().to_string()} {onchange} />
                        { o.label.clone() }
                    </label>
                }
            }) }
            if let Some(h) = &p.help { <small class="field-help">{ h.clone() }</small> }
            if let Some(e) = &p.error { <small class="field-error" role="alert">{ e.clone() }</small> }
        </fieldset>
    }
}

#[derive(Properties, PartialEq)]
pub struct FormAlertProps {
    pub count: usize,
}

/// Shown on top of a form while it has (touched) invalid fields.
#[function_component]
pub fn FormAlert(p: &FormAlertProps) -> Html {
    let t = use_common();
    if p.count == 0 {
        return html! {};
    }
    html! {
        <div class="alert alert-danger form-alert show" role="alert">
            <Icon name={IconName::Alert} />
            <div><span class="alert-title">{ t.t("form.errorsTitle") }</span><p>{ t.f("form.errorsCount", &[("count", &p.count)]) }</p></div>
        </div>
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_util::{count, render};
    use wasm_bindgen_test::wasm_bindgen_test;

    #[wasm_bindgen_test]
    async fn text_field_wires_label_help_and_required() {
        let s = render(html! { <TextField id="name" label="Navn" required=true help="Fullt navn" value="Kari" /> }).await;
        assert!(s.contains(r#"for="name""#) && s.contains(r#"id="name""#) && s.contains(r#"class="req""#));
        assert!(s.contains(r#"aria-describedby="name-h""#) && s.contains(r#"aria-invalid="false""#) && s.contains("Fullt navn"));
    }

    #[wasm_bindgen_test]
    async fn an_error_replaces_the_help_text() {
        let s = render(html! { <TextField id="e" label="E-post" help="Hjelp" error="Ugyldig" /> }).await;
        assert!(s.contains("is-invalid") && s.contains(r#"aria-invalid="true""#) && s.contains(r#"aria-describedby="e-e""#));
        assert!(s.contains(r#"role="alert""#) && !s.contains("Hjelp"));
    }

    #[wasm_bindgen_test]
    async fn select_marks_chosen_options_and_placeholder() {
        let opts = vec![SelectOption::new("no", "Norge"), SelectOption::new("se", "Sverige")];
        let s = render(html! { <SelectField label="Land" placeholder="Velg" options={opts.clone()} value={FieldValue::from("se")} /> }).await;
        assert_eq!(count(&s, "<option"), 3);
        assert!(s.contains(r#"value="se" selected"#), "{s}");
        let s = render(html! { <SelectField label="Land" multiple=true placeholder="Velg" options={opts} value={FieldValue::List(vec!["no".into(), "se".into()])} /> }).await;
        assert_eq!(count(&s, "<option"), 2, "no placeholder when multiple");
    }

    #[wasm_bindgen_test]
    async fn choice_group_types() {
        let opts = vec![ChoiceOption::new("a", "A"), ChoiceOption::new("b", "B")];
        let s = render(html! { <ChoiceGroup r#type={ChoiceType::Switch} legend="Valg" options={opts.clone()} value={FieldValue::List(vec!["b".into()])} /> }).await;
        assert!(s.contains("<fieldset") && s.contains(r#"role="switch""#) && s.contains("check switch"));
        assert_eq!(count(&s, "checked"), 1);
        let s = render(html! { <ChoiceGroup r#type={ChoiceType::Radio} legend="Valg" options={opts} value={FieldValue::from("a")} required=true error="Velg en" /> }).await;
        assert!(s.contains(r#"type="radio""#) && s.contains("is-invalid") && s.contains("Velg en"));
    }

    #[wasm_bindgen_test]
    fn toggling_choices() {
        assert_eq!(toggle_choice(ChoiceType::Radio, &"a".into(), "b"), FieldValue::from("b"));
        let v = toggle_choice(ChoiceType::Checkbox, &FieldValue::List(vec!["a".into()]), "b");
        assert_eq!(v, FieldValue::List(vec!["a".into(), "b".into()]));
        assert_eq!(toggle_choice(ChoiceType::Checkbox, &v, "a"), FieldValue::List(vec!["b".into()]));
    }

    #[wasm_bindgen_test]
    async fn form_alert_counts_errors_in_the_language() {
        assert!(!render(html! { <FormAlert count={0} /> }).await.contains("alert"));
        let s = render(html! { <FormAlert count={2} /> }).await;
        assert!(s.contains("form-alert") && s.contains('2'), "{s}");
    }
}

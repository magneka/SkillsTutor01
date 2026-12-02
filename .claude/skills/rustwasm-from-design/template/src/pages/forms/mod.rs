mod logic;

use crate::components::buttons::{Appearance, Button};
use crate::components::forms::{ChoiceGroup, ChoiceOption, ChoiceType, DualList, DualListOption, FormAlert, SelectField, SelectOption, TextAreaField, TextField};
use crate::components::grid::{Col, Row};
use crate::forms::use_form;
use crate::i18n::use_t;
use crate::pages::{Demo, PageShell};
use crate::stores::forms::FieldValue;
use crate::stores::ui::use_toast;
use yew::prelude::*;

#[function_component]
pub fn FormsPage() -> Html {
    let t = use_t("forms", &logic::TEXT);
    let toast = use_toast();
    let form = use_form("profile", logic::initial, logic::validate);
    // stand-alone dual list demo (not part of the saved form): ordered columns with a locked first column
    let columns = use_state(|| vec!["id".to_string(), "name".into(), "role".into()]);

    let err = |k: &str| form.error_text(k, &t);
    let text = |k: &'static str| form.on::<String>(k);
    let any = |k: &'static str| form.on::<FieldValue>(k);
    let onsubmit = {
        let (form, toast, t) = (form.clone(), toast.clone(), t.clone());
        Callback::from(move |e: SubmitEvent| {
            e.prevent_default();
            if !form.is_valid() {
                form.touch_all();
                return;
            }
            form.save();
            toast.success(t.t("common:form.saved"));
        })
    };
    let reset = {
        let (form, toast, t) = (form.clone(), toast.clone(), t.clone());
        Callback::from(move |_| {
            form.reset();
            toast.info(t.t("common:form.resetDone"));
        })
    };
    let cancel = {
        let (form, toast, t) = (form.clone(), toast.clone(), t.clone());
        Callback::from(move |_| {
            form.cancel();
            toast.info(t.t("common:form.cancelled"));
        })
    };
    let choices = |prefix: &str, keys: &[&str]| keys.iter().map(|k| ChoiceOption::new(*k, t.t(&format!("{prefix}.{k}")))).collect::<Vec<_>>();
    let mut col_opts: Vec<DualListOption> = logic::COLUMNS.iter().map(|c| DualListOption { locked: *c == "id", ..DualListOption::new(*c, t.t(&format!("col.{c}"))) }).collect();
    col_opts.push(DualListOption { disabled: true, ..DualListOption::new("salary", t.t("col.salary")) });
    let v = |k: &str| AttrValue::from(form.text(k));

    html! {
        <PageShell title={t.t("title")} intro={t.t("intro")}>
            <div class="demo mb-5" style="border-radius:var(--radius-lg)">
                <form novalidate=true {onsubmit}>
                    <FormAlert count={form.error_count()} />
                    <Row>
                        <Col xs={12} md={6}><TextField label={t.t("name")} required=true help={t.t("nameH")} error={err("name")} value={v("name")} on_change={text("name")} autocomplete="name" /></Col>
                        <Col xs={12} md={6}><TextField label={t.t("email")} r#type="email" required=true help={t.t("emailH")} error={err("email")} value={v("email")} on_change={text("email")} autocomplete="email" /></Col>
                        <Col xs={12} md={6}><TextField label={t.t("password")} r#type="password" required=true help={t.t("passwordH")} error={err("password")} value={v("password")} on_change={text("password")} autocomplete="new-password" /></Col>
                        <Col xs={12} md={6}><TextField label={t.t("phone")} r#type="tel" help={t.t("phoneH")} error={err("phone")} value={v("phone")} on_change={text("phone")} /></Col>
                        <Col xs={12} md={4}><TextField label={t.t("team")} r#type="number" min="1" max="500" help={t.t("teamH")} error={err("team")} value={v("team")} on_change={text("team")} /></Col>
                        <Col xs={12} md={4}><TextField label={t.t("start")} r#type="date" required=true help={t.t("startH")} error={err("start")} value={v("start")} on_change={text("start")} /></Col>
                        <Col xs={12} md={4}><TextField label={t.t("website")} r#type="url" placeholder="https://" help={t.t("websiteH")} error={err("website")} value={v("website")} on_change={text("website")} /></Col>
                        <Col xs={12} md={6}>
                            <SelectField label={t.t("country")} required=true placeholder={t.t("choose")} help={t.t("countryH")} error={err("country")} value={FieldValue::Text(form.text("country"))} on_change={any("country")}
                                options={logic::COUNTRIES.iter().map(|c| SelectOption::new(*c, t.t(&format!("c.{c}")))).collect::<Vec<_>>()} />
                        </Col>
                        <Col xs={12} md={6}>
                            <SelectField label={t.t("skills")} multiple=true help={t.t("skillsH")} value={FieldValue::List(form.list("skills"))} on_change={any("skills")}
                                options={logic::SKILLS.iter().map(|x| SelectOption::new(*x, *x)).collect::<Vec<_>>()} />
                        </Col>
                        <Col xs={12}>
                            <DualList label={t.t("members")} required=true labels={(AttrValue::from(t.t("people")), AttrValue::from(t.t("teamList")))} help={t.t("membersH")} error={err("members")}
                                value={form.list("members")} on_change={form.on::<Vec<String>>("members")} on_blur={{ let f = form.clone(); Callback::from(move |_| f.touch("members")) }}
                                options={logic::PEOPLE.iter().map(|p| DualListOption::new(*p, *p)).collect::<Vec<_>>()} />
                        </Col>
                        <Col xs={12}><TextAreaField label={t.t("message")} required=true help={t.t("messageH")} error={err("message")} value={v("message")} on_change={text("message")} /></Col>
                        <Col xs={12} md={4}>
                            <ChoiceGroup r#type={ChoiceType::Radio} legend={t.t("contact")} required=true help={t.t("contactH")} error={err("contact")} value={FieldValue::Text(form.text("contact"))} on_change={any("contact")}
                                options={choices("ct", &["email", "phone", "none"])} />
                        </Col>
                        <Col xs={12} md={4}>
                            <ChoiceGroup r#type={ChoiceType::Checkbox} legend={t.t("interests")} value={FieldValue::List(form.list("interests"))} on_change={any("interests")} options={choices("i", &["news", "events", "product"])} />
                        </Col>
                        <Col xs={12} md={4}>
                            <ChoiceGroup r#type={ChoiceType::Switch} legend={t.t("prefs")} value={FieldValue::List(form.list("prefs"))} on_change={any("prefs")} options={vec![ChoiceOption::new("dark", t.t("dark"))]} />
                            <ChoiceGroup r#type={ChoiceType::Checkbox} legend={t.t("terms")} required=true error={err("terms")} value={FieldValue::List(form.list("terms"))} on_change={any("terms")} options={vec![ChoiceOption::new("yes", t.t("terms"))]} />
                        </Col>
                    </Row>
                    <div class="d-flex gap-3 flex-wrap">
                        <Button r#type="submit" disabled={!form.is_valid()}>{ t.t("common:actions.save") }</Button>
                        <Button appearance={Appearance::Outline} onclick={reset}>{ t.t("common:actions.reset") }</Button>
                        <Button appearance={Appearance::Ghost} onclick={cancel}>{ t.t("common:actions.cancel") }</Button>
                    </div>
                </form>
            </div>
            <Demo title={t.t("dualTitle")}>
                <p>{ t.t("dualIntro") }</p>
                <Row>
                    <Col xs={12} lg={6}>
                        <DualList label={t.t("cols")} ordered=true labels={(AttrValue::from(t.t("hidden")), AttrValue::from(t.t("shown")))} help={t.t("colsH")}
                            value={(*columns).clone()} on_change={{ let c = columns.clone(); Callback::from(move |v| c.set(v)) }} options={col_opts} />
                    </Col>
                    <Col xs={12} lg={6}>
                        <DualList label={t.t("perms")} disabled=true labels={(AttrValue::from(t.t("availableP")), AttrValue::from(t.t("granted")))} help={t.t("permsH")}
                            value={vec!["write".to_string(), "share".into()]} options={logic::PERMS.iter().map(|p| DualListOption::new(*p, t.t(&format!("perm.{p}")))).collect::<Vec<_>>()} />
                    </Col>
                </Row>
            </Demo>
            <Demo title={t.t("states")}>
                <Row>
                    <Col xs={12} md={6}><TextField label={t.t("username")} required=true help={t.t("usernameH")} error={t.f("common:form.minLength", &[("n", &3)])} value="ab" /></Col>
                    <Col xs={12} md={6}><TextField label={t.t("org")} disabled=true help={t.t("orgH")} value={t.t("orgV")} /></Col>
                    <Col xs={12} md={6}><SelectField label={t.t("planL")} disabled=true help={t.t("planH")} value={FieldValue::from("b")} options={vec![SelectOption::new("b", "Business")]} /></Col>
                    <Col xs={12} md={6}><ChoiceGroup r#type={ChoiceType::Checkbox} legend={t.t("interests")} disabled=true value={FieldValue::List(vec!["news".into()])} options={vec![ChoiceOption::new("news", t.t("i.news"))]} /></Col>
                </Row>
            </Demo>
        </PageShell>
    }
}

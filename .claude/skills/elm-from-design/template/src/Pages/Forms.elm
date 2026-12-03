module Pages.Forms exposing (Model, Msg, init, update, view)

import Components.Buttons as B
import Components.DualList as DL
import Components.Forms as F
import Components.Grid as G
import Effect exposing (Effect)
import Form
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import I18n exposing (Translator)
import Pages.Forms.Logic as Logic
import Pages.Section exposing (demo, pageShell)
import Ports
import Shared exposing (Shared)
import Store.Forms as Forms exposing (Value)
import Store.Ui as Ui


type alias Model =
    { touched : Form.State
    , members : DL.State
    , columns : List String
    , columnsDl : DL.State
    , permsDl : DL.State
    }


init : Model
init =
    { touched = Form.init, members = DL.init, columns = [ "id", "name", "role" ], columnsDl = DL.init, permsDl = DL.init }


type Msg
    = Set String Value
    | Touch String
    | Submit
    | Reset
    | Cancel
    | MembersDl DL.Msg
    | ColumnsDl DL.Msg
    | PermsDl DL.Msg
    | Noop


membersSettings : Shared -> DL.Settings
membersSettings shared =
    { id = "dl-members", options = List.map (\p -> DL.option p p) Logic.people, value = Form.getList "members" (Form.values Logic.form shared.forms), ordered = False, disabled = False }


columnsSettings : Translator -> Model -> DL.Settings
columnsSettings tr model =
    { id = "dl-columns"
    , options = List.map (\c -> { value = c, label = tr.t ("col." ++ c), disabled = False, locked = c == "id" }) Logic.columns ++ [ { value = "salary", label = tr.t "col.salary", disabled = True, locked = False } ]
    , value = model.columns
    , ordered = True
    , disabled = False
    }


permsSettings : Translator -> DL.Settings
permsSettings tr =
    { id = "dl-perms", options = List.map (\p -> DL.option p (tr.t ("perm." ++ p))) [ "read", "write", "delete", "share", "admin" ], value = [ "write", "share" ], ordered = False, disabled = True }


scroll : DL.Result -> Effect Msg
scroll r =
    r.scrollTo |> Maybe.map (Effect.Cmd << Ports.scrollIntoView) |> Maybe.withDefault Effect.none


update : Shared -> Msg -> Model -> ( Model, Effect Msg )
update shared msg model =
    let
        tr =
            I18n.page "forms" shared.i18n

        f =
            Logic.form
    in
    case msg of
        Set key value ->
            let
                ( touched, storeMsg ) =
                    Form.set f shared.forms key value model.touched
            in
            ( { model | touched = touched }, Effect.Forms storeMsg )

        Touch key ->
            ( { model | touched = Form.touch key model.touched }, Effect.none )

        Submit ->
            if Form.isValid f shared.forms then
                ( { model | touched = Form.init }, Effect.batch [ Effect.Forms (Form.save f shared.forms), Effect.toast Ui.Success (tr.t "common:form.saved") ] )

            else
                ( { model | touched = Form.touchAll f }, Effect.none )

        Reset ->
            ( { model | touched = Form.init }, Effect.batch [ Effect.Forms (Forms.Reset f.id), Effect.toast Ui.Info (tr.t "common:form.resetDone") ] )

        Cancel ->
            ( { model | touched = Form.init }, Effect.batch [ Effect.Forms (Forms.Discard f.id), Effect.toast Ui.Info (tr.t "common:form.cancelled") ] )

        MembersDl m ->
            let
                r =
                    DL.update (membersSettings shared) m model.members

                ( touched, change ) =
                    case r.value of
                        Just v ->
                            Form.set f shared.forms "members" (Form.many v) model.touched |> Tuple.mapSecond Effect.Forms

                        Nothing ->
                            ( model.touched, Effect.none )
            in
            ( { model | members = r.state, touched = touched }, Effect.batch [ change, scroll r ] )

        ColumnsDl m ->
            let
                r =
                    DL.update (columnsSettings tr model) m model.columnsDl
            in
            ( { model | columnsDl = r.state, columns = Maybe.withDefault model.columns r.value }, scroll r )

        PermsDl m ->
            ( { model | permsDl = (DL.update (permsSettings tr) m model.permsDl).state }, Effect.none )

        Noop ->
            ( model, Effect.none )


view : Shared -> Model -> Html Msg
view shared model =
    let
        tr =
            I18n.page "forms" shared.i18n

        t =
            tr.t

        f =
            Logic.form

        values =
            Form.values f shared.forms

        s k =
            Form.getText k values

        l k =
            Form.getList k values

        err =
            Form.err shared.i18n f shared.forms model.touched

        text key label options =
            F.textField ("f-" ++ key) label (F.error (err key) :: options) { value = s key, onInput = Set key << Form.text }

        count =
            Form.errorCount f shared.forms model.touched

        choices kind name options =
            { kind = kind, options = List.map (\( v, lbl ) -> { value = v, label = lbl, disabled = False }) options, selected = if kind == F.Radio then List.filter ((/=) "") [ s name ] else l name, onChange = if kind == F.Radio then Set name << Form.text << String.join "" else Set name << Form.many }
    in
    pageShell (t "title") (Just (t "intro"))
        [ Html.div [ A.class "demo mb-5", A.style "border-radius" "var(--radius-lg)" ]
            [ Html.form [ A.novalidate True, E.onSubmit Submit ]
                [ F.formAlert { title = t "common:form.errorsTitle", text = I18n.tp shared.i18n "form.errorsCount" [ ( "count", String.fromInt count ) ] } count
                , G.row []
                    [ G.col [ G.xs 12, G.md 6 ] [ text "name" (t "name") [ F.required, F.help (t "nameH"), F.autocomplete "name" ] ]
                    , G.col [ G.xs 12, G.md 6 ] [ text "email" (t "email") [ F.inputType "email", F.required, F.help (t "emailH"), F.autocomplete "email" ] ]
                    , G.col [ G.xs 12, G.md 6 ] [ text "password" (t "password") [ F.inputType "password", F.required, F.help (t "passwordH"), F.autocomplete "new-password" ] ]
                    , G.col [ G.xs 12, G.md 6 ] [ text "phone" (t "phone") [ F.inputType "tel", F.help (t "phoneH") ] ]
                    , G.col [ G.xs 12, G.md 4 ] [ text "team" (t "team") [ F.inputType "number", F.help (t "teamH"), F.inputAttrs [ A.min "1", A.max "500" ] ] ]
                    , G.col [ G.xs 12, G.md 4 ] [ text "start" (t "start") [ F.inputType "date", F.required, F.help (t "startH") ] ]
                    , G.col [ G.xs 12, G.md 4 ] [ text "website" (t "website") [ F.inputType "url", F.placeholder "https://", F.help (t "websiteH") ] ]
                    , G.col [ G.xs 12, G.md 6 ]
                        [ F.selectField "f-country" (t "country") [ F.required, F.placeholder (t "choose"), F.help (t "countryH"), F.error (err "country") ]
                            { value = s "country", options = List.map (\c -> ( c, t ("c." ++ c) )) [ "no", "se", "dk", "fi" ], onInput = Set "country" << Form.text }
                        ]
                    , G.col [ G.xs 12, G.md 6 ]
                        [ F.multiSelect "f-skills" (t "skills") [ F.help (t "skillsH") ]
                            { values = l "skills", options = List.map (\x -> ( x, x )) [ "Design", "Frontend", "Backend", "Data", "DevOps" ], onChange = Set "skills" << Form.many }
                        ]
                    , G.col [ G.xs 12 ]
                        [ DL.view
                            { settings = membersSettings shared
                            , state = model.members
                            , label = t "members"
                            , labels = Just ( t "people", t "teamList" )
                            , help = Just (t "membersH")
                            , error = err "members"
                            , required = True
                            , onBlur = Just (Touch "members")
                            , toMsg = MembersDl
                            , i18n = shared.i18n
                            }
                        ]
                    , G.col [ G.xs 12 ]
                        [ F.textArea "f-message" (t "message") [ F.required, F.help (t "messageH"), F.error (err "message") ] { value = s "message", onInput = Set "message" << Form.text } ]
                    , G.col [ G.xs 12, G.md 4 ]
                        [ F.choiceGroup "f-contact" (t "contact") [ F.required, F.help (t "contactH"), F.error (err "contact") ] (choices F.Radio "contact" (List.map (\c -> ( c, t ("ct." ++ c) )) [ "email", "phone", "none" ])) ]
                    , G.col [ G.xs 12, G.md 4 ]
                        [ F.choiceGroup "f-interests" (t "interests") [] (choices F.Checkbox "interests" (List.map (\c -> ( c, t ("i." ++ c) )) [ "news", "events", "product" ])) ]
                    , G.col [ G.xs 12, G.md 4 ]
                        [ F.choiceGroup "f-prefs" (t "prefs") [] (choices F.Switch "prefs" [ ( "dark", t "dark" ) ])
                        , F.choiceGroup "f-terms" (t "terms") [ F.required, F.error (err "terms") ] (choices F.Checkbox "terms" [ ( "yes", t "terms" ) ])
                        ]
                    ]
                , Html.div [ A.class "d-flex gap-3 flex-wrap" ]
                    [ B.button [ B.submit, B.disabled (not (Form.isValid f shared.forms)) ] [ Html.text (t "common:actions.save") ]
                    , B.button [ B.appearance B.Outline, B.onClick Reset ] [ Html.text (t "common:actions.reset") ]
                    , B.button [ B.appearance B.Ghost, B.onClick Cancel ] [ Html.text (t "common:actions.cancel") ]
                    ]
                ]
            ]
        , demo (Just (t "dualTitle"))
            [ Html.p [] [ Html.text (t "dualIntro") ]
            , G.row []
                [ G.col [ G.xs 12, G.lg 6 ]
                    [ DL.view { settings = columnsSettings tr model, state = model.columnsDl, label = t "cols", labels = Just ( t "hidden", t "shown" ), help = Just (t "colsH"), error = Nothing, required = False, onBlur = Nothing, toMsg = ColumnsDl, i18n = shared.i18n } ]
                , G.col [ G.xs 12, G.lg 6 ]
                    [ DL.view { settings = permsSettings tr, state = model.permsDl, label = t "perms", labels = Just ( t "availableP", t "granted" ), help = Just (t "permsH"), error = Nothing, required = False, onBlur = Nothing, toMsg = PermsDl, i18n = shared.i18n } ]
                ]
            ]
        , demo (Just (t "states"))
            [ G.row []
                [ G.col [ G.xs 12, G.md 6 ] [ F.textField "f-username" (t "username") [ F.required, F.help (t "usernameH"), F.error (Just (I18n.tp shared.i18n "form.minLength" [ ( "n", "3" ) ])) ] { value = "ab", onInput = always Noop } ]
                , G.col [ G.xs 12, G.md 6 ] [ F.textField "f-org" (t "org") [ F.disabled True, F.help (t "orgH") ] { value = t "orgV", onInput = always Noop } ]
                , G.col [ G.xs 12, G.md 6 ] [ F.selectField "f-plan" (t "planL") [ F.disabled True, F.help (t "planH") ] { value = "b", options = [ ( "b", "Business" ) ], onInput = always Noop } ]
                , G.col [ G.xs 12, G.md 6 ] [ F.choiceGroup "f-interests-off" (t "interests") [ F.disabled True ] { kind = F.Checkbox, options = [ { value = "news", label = t "i.news", disabled = False } ], selected = [ "news" ], onChange = always Noop } ]
                ]
            ]
        ]

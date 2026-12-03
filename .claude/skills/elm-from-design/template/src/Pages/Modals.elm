module Pages.Modals exposing (Model, Msg, init, update, view)

import Components.Buttons as B
import Components.Forms as F
import Components.Grid as G
import Components.Icon as Icon
import Components.Modal as Modal
import Effect exposing (Effect)
import Form
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import I18n
import Pages.Modals.Logic as Logic
import Pages.Section exposing (demoRow, pageShell)
import Shared exposing (Shared)
import Store.Forms as Forms
import Store.Ui as Ui


type Dialog
    = OkCancel
    | Confirm
    | Alert
    | FormDialog


type alias Model =
    { open : Maybe Dialog, touched : Form.State }


init : Model
init =
    { open = Nothing, touched = Form.init }


type Msg
    = Open Dialog
    | Close String
    | Set String String
    | Submit
    | ResetForm
    | CancelForm


update : Shared -> Msg -> Model -> ( Model, Effect Msg )
update shared msg model =
    let
        tr =
            I18n.page "modals" shared.i18n

        f =
            Logic.form
    in
    case msg of
        Open d ->
            ( { model | open = Just d }, Effect.none )

        Close result ->
            ( { model | open = Nothing }, Effect.toast Ui.Info (tr.tp "closed" [ ( "r", result ) ]) )

        Set key value ->
            let
                ( touched, storeMsg ) =
                    Form.set f shared.forms key (Form.text value) model.touched
            in
            ( { model | touched = touched }, Effect.Forms storeMsg )

        Submit ->
            if Form.isValid f shared.forms then
                ( { model | open = Nothing, touched = Form.init }, Effect.batch [ Effect.Forms (Form.save f shared.forms), Effect.toast Ui.Success (tr.t "common:form.saved") ] )

            else
                ( { model | touched = Form.touchAll f }, Effect.none )

        ResetForm ->
            ( { model | touched = Form.init }, Effect.Forms (Forms.Reset f.id) )

        CancelForm ->
            ( { model | open = Nothing, touched = Form.init }, Effect.batch [ Effect.Forms (Forms.Discard f.id), Effect.toast Ui.Info (tr.t "common:form.cancelled") ] )


view : Shared -> Model -> Html Msg
view shared model =
    let
        tr =
            I18n.page "modals" shared.i18n

        t =
            tr.t

        f =
            Logic.form

        values =
            Form.values f shared.forms

        err =
            Form.err shared.i18n f shared.forms model.touched

        count =
            Form.errorCount f shared.forms model.touched

        dialog d kind icon title message confirmLabel alert onConfirm onCancel =
            Modal.confirm
                { open = model.open == Just d
                , title = title
                , message = message
                , kind = kind
                , icon = icon
                , confirmLabel = confirmLabel
                , cancelLabel = t "common:actions.cancel"
                , closeLabel = t "common:actions.close"
                , alert = alert
                , onConfirm = onConfirm
                , onCancel = onCancel
                }
    in
    pageShell (t "title") (Just (t "intro"))
        [ demoRow Nothing
            [ B.button [ B.onClick (Open OkCancel) ] [ Html.text (t "okcancel") ]
            , B.button [ B.variant B.Danger, B.onClick (Open Confirm) ] [ Html.text (t "confirm") ]
            , B.button [ B.variant B.Info, B.onClick (Open Alert) ] [ Html.text (t "alert") ]
            , B.button [ B.appearance B.Outline, B.onClick (Open FormDialog) ] [ Html.text (t "form") ]
            ]
        , dialog OkCancel Modal.Primary Icon.Info (t "saveT") (t "saveM") (t "common:actions.ok") False (Close "ok") (Close "cancel")
        , dialog Confirm Modal.Danger Icon.Trash (t "deleteT") (t "deleteM") (t "common:actions.delete") False (Close "delete") (Close "cancel")
        , dialog Alert Modal.Info Icon.Alert (t "alertT") (t "alertM") (t "common:actions.ok") True (Close "ok") (Close "escape")
        , Modal.modal { open = model.open == Just FormDialog, title = t "inviteT", onClose = CancelForm, large = True, closeLabel = t "common:actions.close", footer = [], class = "" }
            [ Html.form [ A.novalidate True, E.onSubmit Submit ]
                [ F.formAlert { title = t "common:form.errorsTitle", text = I18n.tp shared.i18n "form.errorsCount" [ ( "count", String.fromInt count ) ] } count
                , G.row []
                    [ G.col [ G.xs 12, G.md 6 ] [ F.textField "m-name" (t "name") [ F.required, F.help (t "nameH"), F.error (err "name") ] { value = Form.getText "name" values, onInput = Set "name" } ]
                    , G.col [ G.xs 12, G.md 6 ] [ F.textField "m-email" (t "email") [ F.inputType "email", F.required, F.help (t "emailH"), F.error (err "email") ] { value = Form.getText "email" values, onInput = Set "email" } ]
                    , G.col [ G.xs 12 ]
                        [ F.selectField "m-role" (t "role") [ F.required, F.placeholder (t "choose"), F.help (t "roleH"), F.error (err "role") ]
                            { value = Form.getText "role" values, options = List.map (\r -> ( r, t ("r." ++ r) )) [ "viewer", "editor", "admin" ], onInput = Set "role" }
                        ]
                    ]
                , Html.div [ A.class "modal-footer", A.style "margin" "0 calc(-1 * var(--space-5)) calc(-1 * var(--space-5))" ]
                    [ B.button [ B.appearance B.Ghost, B.onClick CancelForm ] [ Html.text (t "common:actions.cancel") ]
                    , B.button [ B.appearance B.Outline, B.onClick ResetForm ] [ Html.text (t "common:actions.reset") ]
                    , B.button [ B.submit, B.disabled (not (Form.isValid f shared.forms)) ] [ Html.text (t "common:actions.save") ]
                    ]
                ]
            ]
        ]

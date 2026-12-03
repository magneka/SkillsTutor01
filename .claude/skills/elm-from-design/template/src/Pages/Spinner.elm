module Pages.Spinner exposing (Model, Msg, init, update, view)

import Components.Buttons as B
import Components.Spinner as S
import Effect exposing (Effect)
import Html exposing (Html)
import I18n
import Pages.Section exposing (demoRow, pageShell)
import Process
import Shared exposing (Shared)
import Store.Ui as Ui
import Task


type alias Model =
    { busy : Bool }


init : Model
init =
    { busy = False }


type Msg
    = ShowOverlay
    | OverlayDone
    | ButtonLoad
    | ButtonDone


after : Float -> Msg -> Effect Msg
after ms msg =
    Effect.Cmd (Process.sleep ms |> Task.perform (\_ -> msg))


update : Shared -> Msg -> Model -> ( Model, Effect Msg )
update shared msg model =
    let
        tr =
            I18n.page "spinner" shared.i18n
    in
    case msg of
        ShowOverlay ->
            ( model, Effect.batch [ Effect.Ui (Ui.ShowOverlay (tr.t "overlayText")), after 2500 OverlayDone ] )

        OverlayDone ->
            ( model, Effect.batch [ Effect.Ui Ui.HideOverlay, Effect.toast Ui.Success (tr.t "done") ] )

        ButtonLoad ->
            ( { model | busy = True }, after 1800 ButtonDone )

        ButtonDone ->
            ( { model | busy = False }, Effect.none )


view : Shared -> Model -> Html Msg
view shared model =
    let
        tr =
            I18n.page "spinner" shared.i18n

        l =
            S.label (tr.t "common:loading")
    in
    pageShell (tr.t "title") (Just (tr.t "intro"))
        [ demoRow (Just (tr.t "inline"))
            [ S.spinner [ S.size S.Sm, l ], S.spinner [ l ], S.spinner [ S.size S.Lg, l ], S.spinner [ S.color S.Accent, l ], S.spinner [ S.color S.Secondary, l ], S.spinner [ S.dots, l ] ]
        , demoRow Nothing
            [ B.button [ B.onClick ShowOverlay ] [ Html.text (tr.t "overlay") ]
            , B.button [ B.appearance B.Outline, B.loading model.busy, B.onClick ButtonLoad ] [ Html.text (tr.t "button") ]
            ]
        ]

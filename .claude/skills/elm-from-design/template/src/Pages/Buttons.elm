module Pages.Buttons exposing (Model, Msg, init, update, view)

import Components.Buttons as B exposing (Appearance(..), Variant(..))
import Components.Icon as Icon
import Effect exposing (Effect)
import Html exposing (Html)
import Html.Attributes as A
import I18n
import Pages.Section exposing (demo, demoRow, pageShell)
import Process
import Shared exposing (Shared)
import Task


type alias Model =
    { loading : Bool, view : String }


init : Model
init =
    { loading = False, view = "week" }


type Msg
    = FakeSave
    | Saved
    | SetView String


update : Msg -> Model -> ( Model, Effect Msg )
update msg model =
    case msg of
        FakeSave ->
            ( { model | loading = True }, Effect.Cmd (Process.sleep 1800 |> Task.perform (\_ -> Saved)) )

        Saved ->
            ( { model | loading = False }, Effect.none )

        SetView v ->
            ( { model | view = v }, Effect.none )


view : Shared -> Model -> Html Msg
view shared model =
    let
        tr =
            I18n.page "buttons" shared.i18n

        t =
            tr.t

        txt s =
            [ Html.text s ]
    in
    pageShell (t "title") (Just (t "intro"))
        [ demoRow (Just (t "variants"))
            (List.map (\v -> B.button [ B.variant v, B.tooltip (tr.tp "tip" [ ( "name", B.variantName v ) ]) ] (txt (B.variantName v)))
                [ Primary, Secondary, Accent, Success, Warning, Danger, Info ]
            )
        , demoRow (Just (t "outline"))
            [ B.button [ B.appearance Outline, B.tooltip (t "outlineL") ] (txt (t "outlineL"))
            , B.button [ B.appearance Outline, B.variant Secondary, B.tooltip (t "outlineL" ++ " secondary") ] (txt (t "outlineL" ++ " secondary"))
            , B.button [ B.appearance Outline, B.variant Danger, B.tooltip (t "outlineL" ++ " danger") ] (txt (t "outlineL" ++ " danger"))
            , B.button [ B.appearance Ghost, B.tooltip (t "ghost") ] (txt (t "ghost"))
            , B.button [ B.appearance Link, B.tooltip (t "link") ] (txt (t "link"))
            ]
        , demoRow (Just (t "sizes"))
            [ B.button [ B.size B.Sm, B.tooltip (t "small") ] (txt (t "small"))
            , B.button [ B.tooltip (t "default") ] (txt (t "default"))
            , B.button [ B.size B.Lg, B.tooltip (t "large") ] (txt (t "large"))
            , B.button [ B.icon Icon.Plus, B.tooltip (t "new") ] (txt (t "new"))
            , B.button [ B.appearance Outline, B.iconRight Icon.Download, B.tooltip (t "download") ] (txt (t "download"))
            , B.button [ B.iconOnly (t "edit"), B.icon Icon.Edit, B.tooltip (t "edit") ] []
            , B.button [ B.iconOnly (t "common:actions.delete"), B.icon Icon.Trash, B.appearance Outline, B.variant Danger, B.tooltip (t "common:actions.delete") ] []
            , B.button [ B.iconOnly (t "fav"), B.icon Icon.Heart, B.appearance Ghost, B.tooltip (t "fav") ] []
            , B.button [ B.disabled True ] (txt (t "disabled"))
            , B.button [ B.variant Secondary, B.loading model.loading, B.onClick FakeSave, B.tooltip (t "loading") ] (txt (t "loading"))
            ]
        , demo (Just (t "group"))
            [ B.group (t "view")
                (List.map
                    (\v -> B.button [ B.appearance (if model.view == v then Solid else Outline), B.pressed (model.view == v), B.onClick (SetView v), B.tooltip (t v) ] (txt (t v)))
                    [ "day", "week", "month" ]
                )
            , B.button [ B.block, B.tooltip (t "full"), B.attrs [ A.class "mt-4" ] ] (txt (t "full"))
            ]
        ]

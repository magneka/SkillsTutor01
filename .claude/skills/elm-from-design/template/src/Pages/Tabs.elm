module Pages.Tabs exposing (Model, Msg, init, update, view)

import Components.Tabs as Tabs exposing (Color(..), Variant(..))
import Dict exposing (Dict)
import Effect exposing (Effect)
import Html exposing (Html)
import I18n
import Pages.Section exposing (demo, pageShell)
import Shared exposing (Shared)


{-| Active tab per tabs instance. -}
type alias Model =
    Dict String String


init : Model
init =
    Dict.empty


type Msg
    = Select String String
    | Noop


update : Msg -> Model -> ( Model, Effect Msg )
update msg model =
    case msg of
        Select uid tab ->
            ( Dict.insert uid tab model, Effect.Cmd (Tabs.focus uid tab Noop) )

        Noop ->
            ( model, Effect.none )


view : Shared -> Model -> Html Msg
view shared model =
    let
        tr =
            I18n.page "tabs" shared.i18n

        items =
            [ { id = "overview", label = tr.t "overview", content = [ Html.p [] [ Html.text (tr.t "overviewText") ] ], disabled = False }
            , { id = "details", label = tr.t "details", content = [ Html.p [] [ Html.text (tr.t "detailsText") ] ], disabled = False }
            , { id = "history", label = tr.t "history", content = [ Html.p [] [ Html.text (tr.t "historyText") ] ], disabled = False }
            , { id = "disabled", label = tr.t "disabled", content = [], disabled = True }
            ]

        tabs key variant color =
            demo (Just (tr.t key))
                [ Tabs.view
                    { id = "tabs-" ++ key
                    , label = tr.t key
                    , variant = variant
                    , color = color
                    , items = items
                    , active = Dict.get ("tabs-" ++ key) model |> Maybe.withDefault "overview"
                    , onSelect = Select ("tabs-" ++ key)
                    }
                ]
    in
    pageShell (tr.t "title") (Just (tr.t "intro"))
        [ tabs "underline" Underline Default
        , tabs "bordered" Bordered Default
        , tabs "primary" Bordered Primary
        , tabs "filled" Filled Default
        , tabs "pills" Pills Default
        ]

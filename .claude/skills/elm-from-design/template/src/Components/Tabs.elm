module Components.Tabs exposing (Color(..), Item, Variant(..), focus, keyTarget, view)

{-| WAI-ARIA tabs: arrow keys, Home/End, disabled tabs are skipped. The page keeps the active tab id, and calls
`focus` after a selection so keyboard focus follows.
-}

import Browser.Dom as Dom
import Components.Util exposing (aria, attrIf, cx, role)
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import Json.Decode as D
import Task


type alias Item msg =
    { id : String, label : String, content : List (Html msg), disabled : Bool }


type Variant
    = Underline
    | Bordered
    | Pills
    | Filled


type Color
    = Default
    | Primary
    | Accent


{-| The tab a key moves to from `active` (Nothing = key not handled). -}
keyTarget : List (Item msg) -> String -> String -> Maybe String
keyTarget items active key =
    let
        enabled =
            List.filter (not << .disabled) items |> List.map .id

        n =
            List.length enabled

        index =
            enabled |> List.indexedMap Tuple.pair |> List.filter (\( _, id ) -> id == active) |> List.head |> Maybe.map Tuple.first |> Maybe.withDefault 0

        at i =
            enabled |> List.drop (modBy (max 1 n) i) |> List.head
    in
    if n == 0 then
        Nothing

    else
        case key of
            "ArrowRight" ->
                at (index + 1)

            "ArrowDown" ->
                at (index + 1)

            "ArrowLeft" ->
                at (index - 1 + n)

            "ArrowUp" ->
                at (index - 1 + n)

            "Home" ->
                at 0

            "End" ->
                at (n - 1)

            _ ->
                Nothing


{-| Moves keyboard focus to a tab after it was selected. -}
focus : String -> String -> msg -> Cmd msg
focus uid tabId noop =
    Dom.focus (uid ++ "-t-" ++ tabId) |> Task.attempt (\_ -> noop)


view :
    { id : String, label : String, variant : Variant, color : Color, items : List (Item msg), active : String, onSelect : String -> msg }
    -> Html msg
view cfg =
    let
        tabId t =
            cfg.id ++ "-t-" ++ t.id

        panelId t =
            cfg.id ++ "-p-" ++ t.id

        onKey =
            E.preventDefaultOn "keydown"
                (D.field "key" D.string
                    |> D.andThen
                        (\key ->
                            case keyTarget cfg.items cfg.active key of
                                Just next ->
                                    D.succeed ( cfg.onSelect next, True )

                                Nothing ->
                                    D.fail "not handled"
                        )
                )
    in
    Html.div
        [ cx
            [ "tabs"
            , case cfg.variant of
                Underline ->
                    ""

                Bordered ->
                    "tabs-bordered"

                Pills ->
                    "tabs-pills"

                Filled ->
                    "tabs-filled"
            , case cfg.color of
                Default ->
                    ""

                Primary ->
                    "tabs-primary"

                Accent ->
                    "tabs-accent"
            ]
        ]
        (Html.div [ A.class "tab-list", role "tablist", aria "label" cfg.label, onKey ]
            (List.map
                (\t ->
                    Html.button
                        [ A.type_ "button"
                        , role "tab"
                        , A.class "tab"
                        , A.id (tabId t)
                        , aria "controls" (panelId t)
                        , aria "selected" (if cfg.active == t.id then "true" else "false")
                        , attrIf t.disabled (aria "disabled" "true")
                        , A.tabindex (if cfg.active == t.id then 0 else -1)
                        , if t.disabled then A.classList [] else E.onClick (cfg.onSelect t.id)
                        ]
                        [ Html.text t.label ]
                )
                cfg.items
            )
            :: List.map
                (\t ->
                    Html.div [ A.class "tab-panel", role "tabpanel", A.id (panelId t), aria "labelledby" (tabId t), A.hidden (cfg.active /= t.id) ]
                        (if cfg.active == t.id then
                            t.content

                         else
                            []
                        )
                )
                cfg.items
        )

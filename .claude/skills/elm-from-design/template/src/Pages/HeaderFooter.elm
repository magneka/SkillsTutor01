module Pages.HeaderFooter exposing (Model, Msg, init, update, view)

{-| The site's original menu items, rendered with the same header styles (static example).
-}

import Components.Header as Header
import Components.Icon as Icon
import Components.Util exposing (aria, attrIf, role)
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import I18n
import Json.Decode as D
import Pages.Section exposing (pageShell)
import Shared exposing (Shared)


type alias Model =
    Maybe Int


init : Model
init =
    Nothing


type Msg
    = Toggle Int
    | Noop


update : Msg -> Model -> Model
update msg model =
    case msg of
        Toggle i ->
            if model == Just i then
                Nothing

            else
                Just i

        Noop ->
            model


view : Shared -> Model -> Html Msg
view shared open =
    let
        tr =
            I18n.page "headerFooter" shared.i18n

        noNav =
            E.preventDefaultOn "click" (D.succeed ( Noop, True ))
    in
    pageShell (tr.t "title") (Just (tr.t "intro"))
        [ Html.h3 [] [ Html.text (tr.t "original") ]
        , Html.div [ A.class "site-header site-header-demo", role "presentation" ]
            [ Html.div [ A.class "header-inner" ]
                [ Html.span [ A.class "brand" ] [ Header.logo shared False ]
                , Html.nav [ A.class "main-nav", aria "label" (tr.t "original") ]
                    [ Html.ul [ A.class "nav-list" ]
                        (List.indexedMap
                            (\i n ->
                                if List.isEmpty n.children then
                                    Html.li [ A.class "nav-item" ] [ Html.a [ A.class "nav-link", A.href "#top", attrIf (i == 0) (aria "current" "page"), noNav ] [ Html.text n.label ] ]

                                else
                                    Html.li [ A.class "nav-item has-sub" ]
                                        [ Html.button
                                            [ A.type_ "button", A.class "nav-link", aria "haspopup" "true", aria "expanded" (if open == Just i then "true" else "false"), attrIf (i == 0) (aria "current" "page"), E.onClick (Toggle i) ]
                                            [ Html.text n.label, Icon.view Icon.Chevron ]
                                        , Html.ul [ A.class "sub-menu" ] (List.map (\c -> Html.li [] [ Html.a [ A.href "#top", noNav ] [ Html.text c ] ]) n.children)
                                        ]
                            )
                            shared.config.nav
                        )
                    ]
                ]
            ]
        ]

module Pages.Home exposing (view)

import Components.Buttons as Button
import Components.Grid as G
import Components.Icon as Icon
import Components.Panels as P
import Html exposing (Html)
import Html.Attributes as A
import I18n
import Navigation
import Route exposing (Route)
import Shared exposing (Shared)


view : Shared -> (Route -> msg) -> Html msg
view shared navigate =
    let
        tr =
            I18n.page "home" shared.i18n

        brand =
            shared.config.brand
    in
    Html.div []
        [ P.jumbotron
            [ P.full
            , P.jumboVariant P.JSoft
            , P.eyebrow (tr.t "eyebrow")
            , P.actions
                [ Button.button [ Button.size Button.Lg, Button.iconRight Icon.Arrow, Button.onClick (navigate Route.Colors) ] [ Html.text (tr.t "explore") ]
                , Button.button [ Button.size Button.Lg, Button.appearance Button.Outline, Button.onClick (navigate Route.Buttons) ] [ Html.text (tr.t "components") ]
                ]
            ]
            (tr.tp "title" [ ( "name", brand.name ) ])
            [ Html.text brand.tagline ]
        , Html.div [ A.class "container-xl page" ]
            [ Html.h2 [] [ Html.text (tr.t "overview") ]
            , G.row [ G.g 4, G.rowClass "home-cards" ]
                (List.map
                    (\p ->
                        G.col [ G.xs 12, G.sm 6, G.lg 4 ]
                            [ Html.a [ Route.href shared.base p.route ] [ P.panel [ P.title (tr.t ("common:menu." ++ p.key)) ] [ Html.text (tr.t ("desc." ++ p.key)) ] ] ]
                    )
                    Navigation.allPages
                )
            ]
        ]

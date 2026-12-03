module Components.Footer exposing (view)

{-| Footer with the site's own menu labels as link columns.
-}

import Components.Header as Header
import Components.Util exposing (cx)
import Html exposing (Html)
import Html.Attributes as A
import I18n
import Route
import Shared exposing (Shared)
import Url


view : Shared -> Html msg
view shared =
    let
        c =
            shared.config

        t =
            I18n.t shared.i18n

        groups =
            c.nav |> List.filter (not << List.isEmpty << .children) |> List.take 3

        cols =
            if List.isEmpty groups then
                [ { label = c.brand.name, children = List.map .label c.nav } ]

            else
                groups

        host =
            c.brand.source |> Maybe.andThen Url.fromString |> Maybe.map .host
    in
    Html.footer [ A.class "site-footer" ]
        [ Html.div [ A.class "container-xl" ]
            [ Html.div [ A.class "row g-4" ]
                (Html.div [ A.class "col-12 col-lg-4" ]
                    [ Html.a [ cx [ "brand", if c.brand.footerLogoOnDark then "logo-on-dark" else "" ], Route.href shared.base Route.Home ] [ Header.logo shared True ]
                    , Html.p [ A.class "mt-3" ] [ Html.text c.brand.tagline ]
                    ]
                    :: List.map
                        (\g ->
                            Html.div [ A.class ("col-6 col-md-4 col-lg-" ++ (if List.length groups == 3 then "2" else "4")) ]
                                [ Html.h3 [] [ Html.text g.label ]
                                , Html.ul [] (g.children |> List.take 6 |> List.map (\ch -> Html.li [] [ Html.a [ Route.href shared.base Route.Home ] [ Html.text ch ] ]))
                                ]
                        )
                        cols
                    ++ [ Html.div [ A.class "col-12 col-md-4 col-lg-2" ]
                            [ Html.h3 [] [ Html.text (t "app.contact") ]
                            , Html.ul [] [ Html.li [] [ Html.a [ A.href "mailto:hello@example.com" ] [ Html.text "hello@example.com" ] ] ]
                            ]
                       ]
                )
            , Html.div [ A.class "footer-bottom" ]
                [ Html.span [] [ Html.text (I18n.tp shared.i18n "app.copyright" [ ( "year", String.fromInt shared.year ), ( "name", c.brand.name ) ]) ]
                , Html.span []
                    [ Html.text
                        (case host of
                            Just h ->
                                I18n.tp shared.i18n "app.derived" [ ( "host", h ) ]

                            Nothing ->
                                t "app.original"
                        )
                    ]
                ]
            ]
        ]

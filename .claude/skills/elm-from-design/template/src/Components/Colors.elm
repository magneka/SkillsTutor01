module Components.Colors exposing (scaleStrip, surfaceSwatch, swatch)

{-| Colour swatches. Values come from the theme Elm applied, so config edits show up.
-}

import Components.Util exposing (aria, role)
import Dict exposing (Dict)
import Html exposing (Html)
import Html.Attributes as A
import Theme.Color as C


swatch : Dict String String -> String -> String -> Html msg
swatch theme token label =
    Html.div [ A.class "swatch" ]
        [ Html.div [ A.class "swatch-chip", A.style "background" ("var(--" ++ token ++ ")"), A.style "color" ("var(--" ++ token ++ "-fg, inherit)") ] [ Html.text "Aa" ]
        , Html.div [ A.class "swatch-meta" ]
            [ Html.b [] [ Html.text label ]
            , Html.code [] [ Html.text ("--" ++ token) ]
            , Html.br [] []
            , Html.code [] [ Html.text (String.toUpper (Dict.get ("--" ++ token) theme |> Maybe.withDefault "")) ]
            ]
        ]


scaleStrip : String -> Html msg
scaleStrip name =
    Html.div [ A.class "scale-strip", role "img", aria "label" (name ++ " 50–900") ]
        (List.map
            (\s ->
                Html.span
                    [ A.style "background" ("var(--" ++ name ++ "-" ++ String.fromInt s ++ ")")
                    , A.style "color" (if s < 500 then "var(--" ++ name ++ "-900)" else "#fff")
                    ]
                    [ Html.text (String.fromInt s) ]
            )
            C.steps
        )


surfaceSwatch : { className : String, label : String, kind : String, bg : String, fg : String } -> Html msg
surfaceSwatch s =
    Html.div [ A.class ("surface-swatch " ++ s.className) ]
        [ Html.b [] [ Html.text s.label ]
        , Html.span [] [ Html.code [] [ Html.text ("." ++ s.className) ], Html.text (" · " ++ s.kind), Html.br [] [], Html.code [] [ Html.text (s.bg ++ " / " ++ s.fg) ] ]
        ]

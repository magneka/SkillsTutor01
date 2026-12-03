module Pages.Colors exposing (view)

import Components.Colors as C
import Components.Grid as G
import Components.Table as Table
import Dict
import Html exposing (Html)
import Html.Attributes as A
import I18n
import Pages.Section exposing (demo, demoRow, pageShell)
import Shared exposing (Shared)


view : Shared -> Html msg
view shared =
    let
        tr =
            I18n.page "colors" shared.i18n

        c =
            shared.config

        swatches names =
            Html.div [ A.class "swatch-group" ] (List.map (\n -> C.swatch shared.theme n (tr.t ("n." ++ n))) names)

        radii =
            [ "0", "var(--radius-sm)", "var(--radius)", "var(--radius-lg)", "var(--radius-pill)" ]
    in
    pageShell (tr.t "title") (Just (tr.t "intro")) <|
        [ Html.h3 [] [ Html.text (tr.t "brand") ]
        , swatches [ "primary", "secondary", "accent", "extra1", "extra2" ]
        , Html.h3 [] [ Html.text (tr.t "scales") ]
        ]
            ++ List.map C.scaleStrip [ "primary", "secondary", "accent" ]
            ++ [ Html.h3 [] [ Html.text (tr.t "neutral") ]
               , swatches [ "bg", "surface", "surface-2", "text", "muted", "border" ]
               , swatches [ "success", "warning", "danger", "info" ]
               ]
            ++ (if List.isEmpty c.surfaces then
                    []

                else
                    [ Html.h3 [] [ Html.text (tr.t "surfaces") ]
                    , Html.p [ A.class "text-muted" ] [ Html.text (tr.t "surfacesIntro") ]
                    , Html.div [ A.class "mb-5" ]
                        [ G.row [ G.g 3 ]
                            (List.indexedMap
                                (\i s ->
                                    G.col [ G.xs 12, G.sm 6, G.lg 3 ]
                                        [ C.surfaceSwatch { className = s.className, label = Maybe.withDefault (s.kind ++ " " ++ String.fromInt (i + 1)) s.label, kind = s.kind, bg = s.bg, fg = s.fg } ]
                                )
                                c.surfaces
                            )
                        ]
                    ]
               )
            ++ (if List.isEmpty c.sources then
                    []

                else
                    [ Html.h3 [] [ Html.text (tr.t "sources") ]
                    , Table.simpleTable
                        { variant = "table-sm"
                        , caption = tr.t "sources"
                        , head = [ tr.t "token", "Hex", tr.t "how" ]
                        , rows = List.map (\( k, how ) -> [ Html.code [] [ Html.text ("--" ++ k) ], Html.text (Dict.get k c.colors |> Maybe.withDefault ""), Html.text how ]) c.sources
                        }
                    ]
                        ++ (case c.brand.source of
                                Just src ->
                                    [ Html.p [ A.class "text-muted small" ] [ Html.text src ] ]

                                Nothing ->
                                    []
                           )
               )
            ++ [ demo (Just (tr.t "spacing"))
                    (List.indexedMap
                        (\i px ->
                            Html.div [ A.class "space-row" ]
                                [ Html.span [ A.style "width" "90px" ] [ Html.text ("--space-" ++ String.fromInt (i + 1)) ], Html.i [ A.style "width" (String.fromInt px ++ "px") ] [], Html.text (String.fromInt px ++ "px") ]
                        )
                        [ 4, 8, 12, 16, 24, 32, 48, 64 ]
                    )
               , demoRow (Just (tr.t "radius"))
                    (List.map (\r -> Html.div [ A.class "radius-box", A.style "border-radius" r ] [ Html.text (String.replace "var(" "" r |> String.replace ")" "") ]) radii)
               ]

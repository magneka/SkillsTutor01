module Components.Dashboard exposing (Trend(..), barChart, donutChart, kpiCard, lineChart, progressBar)

{-| KPI cards, progress bars and SVG charts. Colours are CSS variables, e.g. "var(--primary)".
-}

import Components.Icon as Icon exposing (Icon)
import Components.Util exposing (aria, role)
import Html exposing (Html)
import Html.Attributes as A
import Svg exposing (Svg)
import Svg.Attributes as S


type Trend
    = Up
    | Down


kpiCard : { label : String, value : String, delta : String, trend : Trend, icon : Icon } -> Html msg
kpiCard k =
    Html.div [ A.class "kpi" ]
        [ Html.div [ A.class "kpi-label" ] [ Html.text k.label, Html.span [ A.class "icon-badge" ] [ Icon.view k.icon ] ]
        , Html.div [ A.class "kpi-value" ] [ Html.text k.value ]
        , Html.span [ A.class ("kpi-delta " ++ (if k.trend == Up then "up" else "down")) ]
            [ Html.text ((if k.trend == Up then "▲ " else "▼ ") ++ k.delta) ]
        ]


progressBar : { value : Int, label : String, color : Maybe String } -> Html msg
progressBar p =
    Html.div []
        [ Html.small [] [ Html.text p.label ]
        , Html.div [ A.class "progress", role "progressbar", aria "valuenow" (String.fromInt p.value), aria "valuemin" "0", aria "valuemax" "100", aria "label" p.label ]
            [ Html.span ([ A.style "width" (String.fromInt p.value ++ "%") ] ++ (p.color |> Maybe.map (\c -> [ A.style "background" c ]) |> Maybe.withDefault [])) [] ]
        ]


f : Float -> String
f =
    String.fromFloat


{-| Grouped bar chart. -}
barChart : { label : String, labels : List String, series : List { name : String, color : String, values : List Float } } -> Html msg
barChart cfg =
    let
        w =
            560

        h =
            220

        pad =
            28

        maxV =
            List.foldl max 100 (List.concatMap .values cfg.series)

        k =
            (h - 30) / maxV

        bw =
            (w - pad) / toFloat (List.length cfg.labels)

        gw =
            (bw - 8) / toFloat (List.length cfg.series)

        gridLine frac =
            Svg.g []
                [ Svg.line [ S.x1 (f pad), S.x2 (f w), S.y1 (f (h - 20 - frac * maxV * k)), S.y2 (f (h - 20 - frac * maxV * k)), S.stroke "var(--border)" ] []
                , Svg.text_ [ S.x "0", S.y (f (h - 16 - frac * maxV * k)) ] [ Svg.text (String.fromInt (round (frac * maxV))) ]
                ]

        group i l =
            Svg.g []
                (List.indexedMap
                    (\j s ->
                        let
                            v =
                                List.drop i s.values |> List.head |> Maybe.withDefault 0
                        in
                        Svg.rect [ S.x (f (pad + toFloat i * bw + 4 + toFloat j * gw)), S.y (f (h - 20 - v * k)), S.width (f (gw - 3)), S.height (f (v * k)), S.rx "3", S.fill s.color ]
                            [ Svg.title [] [ Svg.text (s.name ++ " " ++ l ++ ": " ++ f v) ] ]
                    )
                    cfg.series
                    ++ [ Svg.text_ [ S.x (f (pad + toFloat i * bw + bw / 2 - 3)), S.y (f (h - 4)) ] [ Svg.text l ] ]
                )
    in
    Html.figure [ A.class "m-0" ]
        [ Svg.svg [ S.class "chart", S.viewBox ("0 0 " ++ f w ++ " " ++ f h), role "img", aria "label" cfg.label ]
            (List.map gridLine [ 0, 0.25, 0.5, 0.75, 1 ] ++ List.indexedMap group cfg.labels)
        , Html.figcaption [ A.class "legend" ] (List.map (\s -> Html.span [] [ Html.i [ A.style "background" s.color ] [], Html.text s.name ]) cfg.series)
        ]


lineChart : { label : String, values : List Float, color : String } -> Html msg
lineChart cfg =
    let
        w =
            360

        h =
            180

        maxV =
            List.foldl max 0 cfg.values * 1.1

        n =
            List.length cfg.values

        pts =
            List.indexedMap (\i v -> ( toFloat i * (w / toFloat (max 1 (n - 1))), h - 10 - (v / maxV) * (h - 20) )) cfg.values

        path =
            pts |> List.indexedMap (\i ( x, y ) -> (if i == 0 then "M" else "L") ++ f x ++ " " ++ f y) |> String.join " "
    in
    Svg.svg [ S.class "chart", S.viewBox ("0 0 " ++ f w ++ " " ++ f h), role "img", aria "label" cfg.label ]
        ([ Svg.defs [] [ Svg.linearGradient [ S.id "lc-fill", S.x1 "0", S.x2 "0", S.y1 "0", S.y2 "1" ] [ Svg.stop [ S.offset "0", S.stopColor cfg.color, S.stopOpacity ".35" ] [], Svg.stop [ S.offset "1", S.stopColor cfg.color, S.stopOpacity "0" ] [] ] ]
         , Svg.path [ S.d (path ++ " L" ++ f w ++ " " ++ f h ++ " L0 " ++ f h ++ "Z"), S.fill "url(#lc-fill)" ] []
         , Svg.path [ S.d path, S.fill "none", S.stroke cfg.color, S.strokeWidth "3", S.strokeLinejoin "round" ] []
         ]
            ++ List.map (\( x, y ) -> Svg.circle [ S.cx (f x), S.cy (f y), S.r "3.5", S.fill "var(--surface)", S.stroke cfg.color, S.strokeWidth "2" ] []) pts
        )


donutChart : { label : String, center : String, sub : String, parts : List { name : String, value : Float, color : String } } -> Html msg
donutChart cfg =
    let
        r =
            60

        circ =
            2 * pi * r

        total =
            List.foldl (\p acc -> acc + p.value) 0 cfg.parts

        arcs =
            List.foldl
                (\p ( off, acc ) ->
                    let
                        len =
                            circ * p.value / total
                    in
                    ( off + len
                    , acc
                        ++ [ Svg.circle [ S.r (f r), S.cx "90", S.cy "90", S.fill "none", S.stroke p.color, S.strokeWidth "26", S.strokeDasharray (f len ++ " " ++ f circ), S.strokeDashoffset (f -off), S.transform "rotate(-90 90 90)" ]
                                [ Svg.title [] [ Svg.text (p.name ++ ": " ++ f p.value) ] ]
                           ]
                    )
                )
                ( 0, [] )
                cfg.parts
                |> Tuple.second
    in
    Html.figure [ A.class "m-0 text-center" ]
        [ Svg.svg [ S.class "chart", S.viewBox "0 0 180 180", S.style "max-width:220px;margin:auto", role "img", aria "label" cfg.label ]
            (arcs
                ++ [ Svg.text_ [ S.x "90", S.y "86", S.textAnchor "middle", S.style "font-size:24px;font-weight:700;fill:var(--text)" ] [ Svg.text cfg.center ]
                   , Svg.text_ [ S.x "90", S.y "106", S.textAnchor "middle" ] [ Svg.text cfg.sub ]
                   ]
            )
        , Html.figcaption [ A.class "legend", A.style "justify-content" "center" ] (List.map (\p -> Html.span [] [ Html.i [ A.style "background" p.color ] [], Html.text p.name ]) cfg.parts)
        ]

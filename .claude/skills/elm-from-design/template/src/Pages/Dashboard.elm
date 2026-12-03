module Pages.Dashboard exposing (view)

import Components.Dashboard as D
import Components.Grid as G
import Components.Icon as Icon
import Components.Panels as P
import Components.Table as Table
import Html exposing (Html)
import Html.Attributes as A
import I18n
import Intl
import Pages.Section exposing (pageShell)
import Shared exposing (Shared)
import Store.DemoData as DemoData


view : Shared -> Html msg
view shared =
    let
        tr =
            I18n.page "dashboard" shared.i18n

        lang =
            shared.i18n.lang

        n =
            Intl.int lang

        recent =
            DemoData.generate 5 7

        kpis =
            [ { label = tr.t "revenue", value = "kr " ++ Intl.compact lang 1240000, delta = "12,4 % " ++ tr.t "vsLast", trend = D.Up, icon = Icon.Chart }
            , { label = tr.t "users", value = n 1284, delta = "8,1 %", trend = D.Up, icon = Icon.User }
            , { label = tr.t "tickets", value = "37", delta = "3 " ++ tr.t "sinceY", trend = D.Down, icon = Icon.Mail }
            , { label = tr.t "satisfaction", value = Intl.decimal lang 1 4.7 ++ " / 5", delta = "0,2", trend = D.Up, icon = Icon.Star }
            ]

        activity =
            [ ( "act1", "ago1", "var(--primary)" ), ( "act2", "ago2", "var(--accent-600)" ), ( "act3", "ago3", "var(--extra1)" ) ]
    in
    pageShell (tr.t "title") (Just (tr.t "intro"))
        [ G.row [ G.g 4 ]
            (List.map (\k -> G.col [ G.xs 12, G.sm 6, G.xl 3 ] [ D.kpiCard k ]) kpis
                ++ [ G.col [ G.xs 12, G.lg 8 ]
                        [ P.panel [ P.title (tr.t "sales") ]
                            [ D.barChart
                                { label = tr.t "sales"
                                , labels = Intl.monthsNarrow lang
                                , series =
                                    [ { name = tr.t "thisYear", color = "var(--primary)", values = [ 42, 55, 48, 62, 70, 66, 78, 74, 85, 80, 92, 98 ] }
                                    , { name = tr.t "lastYear", color = "var(--accent-600)", values = [ 30, 38, 35, 44, 47, 50, 52, 58, 60, 63, 66, 72 ] }
                                    ]
                                }
                            ]
                        ]
                   , G.col [ G.xs 12, G.md 6, G.lg 4 ]
                        [ P.panel [ P.title (tr.t "plans") ]
                            [ D.donutChart
                                { label = tr.t "plans"
                                , center = n 1284
                                , sub = tr.t "usersShort"
                                , parts =
                                    [ { name = "Business", value = 45, color = "var(--primary)" }
                                    , { name = "Pro", value = 25, color = "var(--accent-600)" }
                                    , { name = "Free", value = 18, color = "var(--extra1)" }
                                    , { name = "Enterprise", value = 12, color = "var(--secondary)" }
                                    ]
                                }
                            ]
                        ]
                   , G.col [ G.xs 12, G.md 6, G.lg 4 ]
                        [ P.panel [ P.title (tr.t "growth") ] [ D.lineChart { label = tr.t "growth", values = [ 12, 18, 15, 24, 28, 26, 34, 39, 36, 44, 49, 55 ], color = "var(--extra1)" } ] ]
                   , G.col [ G.xs 12, G.lg 4 ]
                        [ P.panel [ P.title (tr.t "goals") ]
                            [ D.progressBar { label = tr.t "g.sales", value = 82, color = Nothing }
                            , D.progressBar { label = tr.t "g.customers", value = 64, color = Just "var(--accent-600)" }
                            , D.progressBar { label = tr.t "g.sla", value = 95, color = Just "var(--success)" }
                            ]
                        ]
                   , G.col [ G.xs 12, G.lg 4 ]
                        [ P.panel [ P.title (tr.t "activity") ]
                            [ Html.ul [ A.class "activity" ]
                                (List.map
                                    (\( a, g, c ) ->
                                        Html.li [] [ Html.span [ A.class "dot", A.style "background" c ] [], Html.div [] [ Html.text (tr.t a), Html.br [] [], Html.small [ A.class "text-muted" ] [ Html.text (tr.t g) ] ] ]
                                    )
                                    activity
                                )
                            ]
                        ]
                   , G.col [ G.xs 12 ]
                        [ Html.h3 [] [ Html.text (tr.t "recent") ]
                        , Table.simpleTable
                            { variant = "table-hover table-stack"
                            , caption = tr.t "recent"
                            , head = [ tr.t "table:c.name", tr.t "table:c.city", tr.t "table:c.department" ]
                            , rows = List.map (\r -> [ Html.text r.name, Html.text r.city, Html.text r.department ]) recent
                            }
                        ]
                   ]
            )
        ]

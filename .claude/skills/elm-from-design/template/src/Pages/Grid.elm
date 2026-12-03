module Pages.Grid exposing (view)

import Components.Grid as G
import Components.Table as Table
import Html exposing (Html)
import Html.Attributes as A
import I18n
import Pages.Section exposing (demo, pageShell)
import Shared exposing (Shared)


cell : String -> Html msg
cell s =
    Html.div [] [ Html.text s ]


view : Shared -> Html msg
view shared =
    let
        tr =
            I18n.page "grid" shared.i18n

        tiers =
            [ [ "xs", "<576px", ".col-* / .col-xs-*", "100%" ], [ "sm", "576px", ".col-sm-*", "540px" ], [ "md", "768px", ".col-md-*", "720px" ], [ "lg", "992px", ".col-lg-*", "960px" ], [ "xl", "1200px", ".col-xl-*", "1140px" ], [ "xxl", "1400px", ".col-xxl-*", "1320px" ] ]

        times n f =
            List.map f (List.range 1 n)
    in
    pageShell (tr.t "title") (Just (tr.t "intro"))
        [ Html.div [ A.class "grid-demo" ]
            [ Table.simpleTable { variant = "table-sm", caption = tr.t "title", head = [ tr.t "tier", tr.t "min", tr.t "prefix", tr.t "container" ], rows = List.map (List.map Html.text) tiers }
            , demo (Just (tr.t "spans"))
                [ G.row [ G.g 2 ] (times 12 (\_ -> G.col [ G.xs 1 ] [ cell "1" ]))
                , G.row [] (times 3 (\_ -> G.col [ G.md 4 ] [ cell "md-4" ]))
                , G.row [] (times 2 (\_ -> G.col [ G.sm 6 ] [ cell "sm-6" ]))
                ]
            , demo (Just (tr.t "responsive"))
                [ G.row [] (times 4 (\_ -> G.col [ G.xs 12, G.md 6, G.lg 3 ] [ cell "12 / md-6 / lg-3" ])) ]
            , demo (Just (tr.t "auto"))
                [ G.row [] [ G.col [] [ cell "col" ], G.col [] [ cell "col" ], G.col [ G.auto "xs" ] [ cell "col-auto" ], G.col [] [ cell "col" ] ]
                , G.row [] [ G.col [ G.md 4 ] [ cell "md-4" ], G.col [ G.md 4, G.offset "md" 4 ] [ cell "md-4 offset-md-4" ] ]
                , G.row [] [ G.col [ G.md 6, G.offset "md" 3 ] [ cell "md-6 offset-md-3" ] ]
                , G.row []
                    [ G.col [ G.md 8 ] [ Html.div [] [ Html.text "md-8", Html.div [ A.class "row nested-demo mt-3 mb-0" ] [ G.col [ G.xs 6 ] [ cell "6" ], G.col [ G.xs 6 ] [ cell "6" ] ] ] ]
                    , G.col [ G.md 4 ] [ cell "md-4" ]
                    ]
                ]
            , demo (Just (tr.t "gutters"))
                [ G.row [ G.g 0 ] (times 3 (\_ -> G.col [ G.xs 4 ] [ cell "g-0" ]))
                , G.row [ G.g 3 ] (times 3 (\_ -> G.col [ G.xs 4 ] [ cell "g-3" ]))
                , G.row [ G.gx 5, G.gy 2 ] (times 4 (\_ -> G.col [ G.xs 6 ] [ cell "gx-5 gy-2" ]))
                ]
            ]
        ]

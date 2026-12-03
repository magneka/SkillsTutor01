module Components.Table exposing (Column, column, countText, dataTable, pagination, simpleTable)

{-| Presentational tables: `dataTable` (search, filters, sortable headers, page-size select, pagination; the data
logic lives in Store.Table) and `simpleTable` (the design system's table styles).
-}

import Components.Icon as Icon
import Components.Spinner as Spinner
import Components.Util exposing (aria, attrIf, cx)
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import Json.Decode as D
import Html.Keyed as Keyed
import Html.Lazy as Lazy
import I18n exposing (I18n)
import Intl
import Store.Table as Table


type alias Column row msg =
    { key : String, label : String, alignRight : Bool, sortable : Bool, render : row -> Html msg }


column : String -> String -> (row -> Html msg) -> Column row msg
column key label render =
    { key = key, label = label, alignRight = False, sortable = True, render = render }


rightAlign : Bool -> Html.Attribute msg
rightAlign right =
    attrIf right (A.style "text-align" "right")


dataTable :
    { i18n : I18n
    , caption : String
    , columns : List (Column row msg)
    , rowId : row -> String
    , rows : List row
    , total : Int
    , page : Int
    , pageCount : Int
    , pageSize : Int
    , pageSizes : List Int
    , sort : Maybe ( String, Table.Dir )
    , search : String
    , loading : Bool
    , filters : List (Html msg)
    , onSort : String -> msg
    , onSearch : String -> msg
    , onPage : Int -> msg
    , onPageSize : Int -> msg
    }
    -> Html msg
dataTable p =
    let
        t =
            I18n.t p.i18n

        tp =
            I18n.tp p.i18n

        int =
            String.fromInt

        from =
            if p.total > 0 then
                (p.page - 1) * p.pageSize + 1

            else
                0

        to =
            min (p.page * p.pageSize) p.total

        fmt n =
            Intl.int p.i18n.lang n

        colspan =
            A.colspan (List.length p.columns)
    in
    Html.div [ A.class "table-card" ]
        [ Html.div [ A.class "table-toolbar" ]
            ([ Html.input [ A.type_ "search", A.value p.search, A.placeholder (t "table.search"), aria "label" (t "table.search"), E.onInput p.onSearch ] [] ]
                ++ p.filters
                ++ [ Html.span [ A.class "badge badge-neutral", aria "live" "polite" ] [ Html.text (countText p.i18n "table.rowsCount" p.total) ] ]
            )
        , Html.div [ A.class "table-wrap", attrIf p.loading (aria "busy" "true") ]
            [ Html.table [ A.class "table table-hover table-stack" ]
                [ Html.caption [ A.class "sr-only" ] [ Html.text p.caption ]
                , Html.thead []
                    [ Html.tr []
                        (List.map
                            (\c ->
                                let
                                    dir =
                                        case p.sort of
                                            Just ( k, Table.Asc ) ->
                                                if k == c.key then "ascending" else "none"

                                            Just ( k, Table.Desc ) ->
                                                if k == c.key then "descending" else "none"

                                            Nothing ->
                                                "none"
                                in
                                Html.th [ A.scope "col", aria "sort" dir, rightAlign c.alignRight ]
                                    (if c.sortable then
                                        [ Html.button [ A.type_ "button", A.class "sort-btn", aria "label" (tp "table.sortBy" [ ( "col", c.label ) ]), E.onClick (p.onSort c.key) ]
                                            [ Html.text c.label, Icon.view Icon.Sort ]
                                        ]

                                     else
                                        [ Html.text c.label ]
                                    )
                            )
                            p.columns
                        )
                    ]
                , if p.loading then
                    Html.tbody [] [ Html.tr [] [ Html.td [ colspan, A.class "text-center" ] [ Spinner.spinner [ Spinner.label (t "table.loading") ], Html.text (" " ++ t "table.loading") ] ] ]

                  else if List.isEmpty p.rows then
                    Html.tbody [] [ Html.tr [] [ Html.td [ colspan, A.class "text-center text-muted" ] [ Html.text (t "table.noRows") ] ] ]

                  else
                    Keyed.node "tbody"
                        []
                        (List.map
                            (\r ->
                                ( p.rowId r
                                , Html.tr []
                                    (List.map (\c -> Html.td [ A.attribute "data-label" c.label, rightAlign c.alignRight ] [ c.render r ]) p.columns)
                                )
                            )
                            p.rows
                        )
                ]
            ]
        , Html.div [ A.class "table-footer" ]
            [ Html.label []
                [ Html.text (t "table.rows" ++ " ")
                , Html.select [ E.on "change" (D.map (String.toInt >> Maybe.withDefault p.pageSize >> p.onPageSize) E.targetValue) ]
                    (List.map (\n -> Html.option [ A.value (int n), A.selected (n == p.pageSize) ] [ Html.text (int n) ]) p.pageSizes)
                ]
            , Html.span [] [ Html.text (tp "table.range" [ ( "from", fmt from ), ( "to", fmt to ), ( "total", fmt p.total ) ]) ]
            , Lazy.lazy3 pagination p.i18n ( p.page, p.pageCount ) p.onPage
            ]
        ]


{-| Plural text with the count formatted for the language ("10 000 rader"). -}
countText : I18n -> String -> Int -> String
countText i18n key n =
    I18n.tp i18n (if n == 1 then key ++ "_one" else key ++ "_other") [ ( "count", Intl.int i18n.lang n ) ]


{-| Page numbers with ellipses: ‹ 1 … 4 5 [6] 7 8 … 1000 › -}
pagination : I18n -> ( Int, Int ) -> (Int -> msg) -> Html msg
pagination i18n ( page, pageCount ) onChange =
    let
        t =
            I18n.t i18n
    in
    Html.ul [ A.class "pagination", aria "label" (t "table.pagination") ]
        ([ Html.li [] [ Html.button [ A.type_ "button", A.disabled (page <= 1), aria "label" (t "actions.previous"), E.onClick (onChange (page - 1)) ] [ Html.text "‹" ] ] ]
            ++ List.map
                (\entry ->
                    case entry of
                        Nothing ->
                            Html.li [] [ Html.span [ A.class "pagination-gap", aria "hidden" "true" ] [ Html.text "…" ] ]

                        Just n ->
                            Html.li []
                                [ Html.button
                                    [ A.type_ "button"
                                    , attrIf (n == page) (aria "current" "page")
                                    , aria "label" (I18n.tp i18n "table.page" [ ( "n", String.fromInt n ) ])
                                    , E.onClick (onChange n)
                                    ]
                                    [ Html.text (String.fromInt n) ]
                                ]
                )
                (Table.pageList page pageCount)
            ++ [ Html.li [] [ Html.button [ A.type_ "button", A.disabled (page >= pageCount), aria "label" (t "actions.next"), E.onClick (onChange (page + 1)) ] [ Html.text "›" ] ] ]
        )


{-| `variant`: any of table-striped table-hover table-bordered table-sm table-head-primary table-head-dark table-stack -}
simpleTable : { variant : String, caption : String, head : List String, rows : List (List (Html msg)) } -> Html msg
simpleTable cfg =
    Html.div [ A.class "table-wrap" ]
        [ Html.table [ cx [ "table", cfg.variant ] ]
            [ Html.caption [ A.class "sr-only" ] [ Html.text cfg.caption ]
            , Html.thead [] [ Html.tr [] (List.map (\h -> Html.th [ A.scope "col" ] [ Html.text h ]) cfg.head) ]
            , Html.tbody []
                (List.map
                    (\r -> Html.tr [] (List.map2 (\h c -> Html.td [ A.attribute "data-label" h ] [ c ]) (cfg.head ++ List.repeat (List.length r) "") r))
                    cfg.rows
                )
            ]
        ]

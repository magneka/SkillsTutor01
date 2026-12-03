module Pages.Table exposing (Msg, load, update, view)

{-| 10,000 rows fetched asynchronously; search, filter, sort and paging happen in Store.Table. -}

import Components.Buttons as B
import Components.Grid as G
import Components.Icon as Icon
import Components.Table as T
import Effect exposing (Effect)
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import Json.Decode as D
import I18n
import Intl
import Pages.Section exposing (demo, pageShell)
import Shared exposing (Shared)
import Store.DemoData as DemoData exposing (Person)
import Store.Table as Table exposing (SortKey(..))


type Msg
    = Load Bool
    | Store Table.Msg


{-| Fetch the demo rows (or simulate an error). Main toasts the outcome in the current language. -}
load : Shared -> Bool -> Effect msg
load shared fail =
    Effect.Table (Table.Fetch { count = shared.config.demoRows, fail = fail })


update : Shared -> Msg -> Effect Msg
update shared msg =
    case msg of
        Load fail ->
            load shared fail

        Store m ->
            Effect.Table m


sortKey : String -> SortKey
sortKey s =
    case s of
        "id" ->
            Id

        "name" ->
            Name

        "city" ->
            City

        "department" ->
            Department

        "salary" ->
            Salary

        "started" ->
            Started

        _ ->
            Active


view : Shared -> Html Msg
view shared =
    let
        tr =
            I18n.page "table" shared.i18n

        t =
            tr.t

        lang =
            shared.i18n.lang

        table =
            shared.table

        v =
            Table.view table

        loading =
            table.status == Table.Loading

        badge r =
            Html.span [ A.class ("badge " ++ (if r.active then "badge-success" else "badge-neutral")) ] [ Html.text (if r.active then t "active" else t "inactive") ]

        money r =
            Intl.fixed lang 2 r.salary

        right c =
            { c | alignRight = True }

        columns =
            [ right (T.column "id" (t "c.id") (\r -> Html.text (Intl.int lang r.id)))
            , T.column "name" (t "c.name") (\r -> Html.text r.name)
            , T.column "city" (t "c.city") (\r -> Html.text r.city)
            , T.column "department" (t "c.department") (\r -> Html.text r.department)
            , right (T.column "salary" (t "c.salary") (\r -> Html.text (money r)))
            , T.column "started" (t "c.started") (\r -> Html.text (Intl.dateMedium lang r.started))
            , T.column "active" (t "c.active") badge
            ]

        sample =
            List.take 4 v.rows |> List.map (\r -> [ Html.text r.name, Html.text r.city, badge r, Html.text (money r) ])

        head =
            [ t "c.name", t "c.city", t "c.active", t "c.salary" ]

        simple variant key =
            G.col [ G.xs 12, G.lg 6 ] [ Html.h4 [] [ Html.text (t key) ], T.simpleTable { variant = variant, caption = t key, head = head, rows = sample } ]
    in
    pageShell (t "title") (Just (t "intro"))
        [ Html.div [ A.class "demo-row mb-4" ]
            [ B.button [ B.icon Icon.Download, B.onClick (Load False), B.loading loading ] [ Html.text (t "reload") ]
            , B.button [ B.appearance B.Outline, B.variant B.Danger, B.onClick (Load True) ] [ Html.text (t "fail") ]
            ]
        , T.dataTable
            { i18n = shared.i18n
            , caption = t "caption"
            , columns = columns
            , rowId = \r -> String.fromInt r.id
            , rows = v.rows
            , total = v.total
            , page = v.page
            , pageCount = v.pageCount
            , pageSize = table.pageSize
            , pageSizes = shared.config.pageSizes
            , sort = table.sort |> Maybe.map (\( k, d ) -> ( Table.sortKeyName k, d ))
            , search = table.search
            , loading = loading
            , filters =
                [ Html.select [ A.attribute "aria-label" (t "department"), E.on "change" (D.map (Store << Table.SetDepartment) E.targetValue) ]
                    (Html.option [ A.value "", A.selected (table.department == "") ] [ Html.text (t "department" ++ ": " ++ t "common:table.all") ]
                        :: List.map (\d -> Html.option [ A.value d, A.selected (table.department == d) ] [ Html.text d ]) DemoData.departments
                    )
                ]
            , onSort = Store << Table.ToggleSort << sortKey
            , onSearch = Store << Table.SetSearch
            , onPage = Store << Table.SetPage
            , onPageSize = Store << Table.SetPageSize
            }
        , demo (Just (t "styles"))
            [ G.row [ G.g 4 ]
                [ simple "" "s.default"
                , simple "table-striped table-hover" "s.striped"
                , simple "table-bordered table-head-primary" "s.bordered"
                , simple "table-sm table-head-dark" "s.compact"
                ]
            ]
        ]

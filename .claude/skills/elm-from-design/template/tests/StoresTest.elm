module StoresTest exposing (suite)

import Array
import Dict
import Expect
import Store.DemoData as DemoData
import Store.Forms as Forms exposing (Value(..))
import Store.Language exposing (Language(..))
import Store.Table as Table exposing (Dir(..), Msg(..), SortKey(..))
import Store.Ui as Ui
import Test exposing (Test, describe, test)


step : Table.Msg -> Table.Model -> Table.Model
step msg model =
    let
        ( m, _, _ ) =
            Table.update msg model
    in
    m


loaded : Int -> Table.Model
loaded n =
    Table.init Nb 10 |> step (Fetched { count = n, fail = False })


names : Table.Model -> List String
names model =
    (Table.view model).rows |> List.map .name


suite : Test
suite =
    describe "Stores"
        [ describe "DemoData"
            [ test "deterministic, with ids from 1" <|
                \_ ->
                    let
                        rows =
                            DemoData.generate 500 42
                    in
                    Expect.all
                        [ \r -> Expect.equal r (DemoData.generate 500 42)
                        , \r -> Expect.equal (List.map .id r) (List.range 1 500)
                        , \r -> Expect.equal True (List.all (\p -> p.salary >= 420000 && p.salary <= 1400000 && String.length p.started == 10 && p.started >= "2012-01-01" && p.started <= "2025-12-31") r)
                        , \r -> Expect.equal True (List.any (\p -> String.startsWith "Aa" p.name) r && List.any (\p -> String.startsWith "Ø" p.name) r)
                        ]
                        rows
            ]
        , describe "Table"
            [ test "fetch: loading, then 10,000 rows on 1,000 pages" <|
                \_ ->
                    let
                        ( loading, _, _ ) =
                            Table.update (Fetch { count = 10000, fail = False }) (Table.init Nb 10)

                        ( done, _, outcome ) =
                            Table.update (Fetched { count = 10000, fail = False }) loading

                        v =
                            Table.view done
                    in
                    Expect.equal ( ( loading.status, done.status ), outcome, ( v.total, v.pageCount, List.length v.rows ) ) ( ( Table.Loading, Table.Succeeded ), Just (Table.Loaded 10000), ( 10000, 1000, 10 ) )
            , test "failed fetch reports the error" <|
                \_ ->
                    let
                        ( m, _, outcome ) =
                            Table.update (Fetched { count = 10, fail = True }) (Table.init Nb 10)
                    in
                    Expect.equal ( m.status, outcome ) ( Table.Failed "HTTP 503", Just (Table.LoadFailed "HTTP 503") )
            , test "search matches any column, case-insensitive, and resets the page" <|
                \_ ->
                    let
                        m =
                            loaded 2000 |> step (SetPage 5) |> step (SetSearch "ØSTBY")

                        v =
                            Table.view m
                    in
                    Expect.equal ( v.page, v.total > 0, List.all (String.contains "Østby") (names m) ) ( 1, True, True )
            , test "department filter" <|
                \_ -> loaded 1000 |> step (SetDepartment "Salg") |> step (SetPageSize 100) |> Table.view |> .rows |> List.all (\p -> p.department == "Salg") |> Expect.equal True
            , test "sort by name, nb: descending starts with Å / Aa, ascending does not" <|
                \_ ->
                    let
                        asc =
                            loaded 2000 |> step (ToggleSort Name)

                        desc =
                            asc |> step (ToggleSort Name)

                        first m =
                            names m |> List.head |> Maybe.withDefault ""
                    in
                    Expect.equal ( ( asc.sort, desc.sort ), String.startsWith "A" (first asc) && not (String.startsWith "Aa" (first asc)), String.startsWith "Å" (first desc) || String.startsWith "Aa" (first desc) )
                        ( ( Just ( Name, Asc ), Just ( Name, Desc ) ), True, True )
            , test "sort follows the language: in en, Å sorts with A" <|
                \_ ->
                    let
                        m =
                            loaded 2000 |> step (SetLanguage En) |> step (ToggleSort Name) |> step (ToggleSort Name)
                    in
                    names m |> List.head |> Maybe.map (\n -> String.startsWith "Z" n || String.startsWith "Y" n) |> Expect.equal (Just True)
            , test "numbers sort numerically" <|
                \_ ->
                    let
                        m =
                            loaded 300 |> step (ToggleSort Salary) |> step (SetPageSize 100)

                        s =
                            (Table.view m).rows |> List.map .salary
                    in
                    Expect.equal s (List.sort s)
            , test "page is clamped to the page count" <|
                \_ -> loaded 25 |> step (SetPage 9) |> Table.view |> (\v -> ( v.page, List.length v.rows )) |> Expect.equal ( 3, 5 )
            , test "pageList collapses long ranges" <|
                \_ ->
                    Expect.equal [ Table.pageList 6 1000, Table.pageList 1 3 ]
                        [ [ Just 1, Nothing, Just 4, Just 5, Just 6, Just 7, Just 8, Nothing, Just 1000 ], [ Just 1, Just 2, Just 3 ] ]
            ]
        , describe "Forms"
            [ test "drafts, save, reset and discard" <|
                \_ ->
                    let
                        initial =
                            Dict.fromList [ ( "name", Text "" ) ]

                        typed =
                            Dict.fromList [ ( "name", Text "Kari" ) ]

                        saved =
                            Forms.init |> Forms.update (Forms.Save "p" typed)

                        edited =
                            saved |> Forms.update (Forms.UpdateDraft "p" (Dict.fromList [ ( "name", Text "Ola" ) ]))
                    in
                    Expect.equal
                        [ Forms.draft "p" initial Forms.init
                        , Forms.draft "p" initial edited
                        , Forms.draft "p" initial (Forms.update (Forms.Discard "p") edited)
                        , Forms.draft "p" initial (Forms.update (Forms.Reset "p") edited)
                        ]
                        [ initial, Dict.fromList [ ( "name", Text "Ola" ) ], typed, initial ]
            ]
        , describe "Ui"
            [ test "toasts stack newest first and can be dismissed; overlay shows and hides" <|
                \_ ->
                    let
                        ( a, _ ) =
                            Ui.update (Ui.ShowToast Ui.Info "one") Ui.init

                        ( b, _ ) =
                            Ui.update (Ui.ShowToast Ui.Success "two") a

                        ( c, _ ) =
                            Ui.update (Ui.Dismiss 1) b

                        ( d, _ ) =
                            Ui.update (Ui.ShowOverlay "Vent") c
                    in
                    Expect.equal ( List.map .text b.toasts, List.map .text c.toasts, ( d.overlay, (Tuple.first (Ui.update Ui.HideOverlay d)).overlay ) )
                        ( [ "two", "one" ], [ "two" ], ( Just "Vent", Nothing ) )
            ]
        ]

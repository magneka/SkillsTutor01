module DualListTest exposing (suite)

import Components.DualList as DL exposing (Side(..))
import Expect
import Test exposing (Test, describe, test)


settings : List String -> DL.Settings
settings value =
    { id = "dl"
    , options = [ DL.option "a" "Alfa", DL.option "b" "Bravo", DL.option "c" "Charlie", { value = "d", label = "Delta", disabled = True, locked = False }, { value = "e", label = "Echo", disabled = False, locked = True } ]
    , value = value
    , ordered = True
    , disabled = False
    }


withHl : Side -> List String -> DL.State -> DL.State
withHl side vals st =
    if side == A then
        { st | hl = { a = vals, b = st.hl.b } }

    else
        { st | hl = { a = st.hl.a, b = vals } }


key : String -> { key : String, shift : Bool, ctrl : Bool, meta : Bool }
key k =
    { key = k, shift = False, ctrl = False, meta = False }


suite : Test
suite =
    describe "DualList"
        [ test "lists: available = not chosen, chosen in value order" <|
            \_ -> Expect.equal ( List.map .value (DL.items (settings [ "c", "a" ]) A), List.map .value (DL.items (settings [ "c", "a" ]) B) ) ( [ "b", "d", "e" ], [ "c", "a" ] )
        , test "move highlighted items appends them and highlights them in the target list" <|
            \_ ->
                case DL.move (settings []) (withHl A [ "b", "a" ] DL.init) A False Nothing of
                    Just ( st, value ) ->
                        Expect.equal ( value, st.hl.b, st.announce ) ( [ "a", "b" ], [ "a", "b" ], Just (DL.Moved 2 B) )

                    Nothing ->
                        Expect.fail "nothing moved"
        , test "add all skips disabled items; remove all keeps locked items" <|
            \_ ->
                Expect.equal
                    ( DL.move (settings []) DL.init A True Nothing |> Maybe.map Tuple.second
                    , DL.move (settings [ "e", "a", "b" ]) DL.init B True Nothing |> Maybe.map Tuple.second
                    )
                    ( Just [ "a", "b", "c" ], Just [ "e" ] )
        , test "the filter limits what moves" <|
            \_ ->
                let
                    st =
                        DL.init |> (\s -> { s | filter = { a = "char", b = "" } })
                in
                Expect.equal (DL.move (settings []) st A True Nothing |> Maybe.map Tuple.second) (Just [ "c" ])
        , test "reorder moves the highlighted chosen item" <|
            \_ ->
                Expect.equal
                    ( DL.reorder (settings [ "a", "b", "c" ]) (withHl B [ "c" ] DL.init) -1 |> Maybe.map Tuple.second
                    , DL.reorder (settings [ "a", "b", "c" ]) (withHl B [ "a" ] DL.init) 1 |> Maybe.map Tuple.second
                    , DL.reorder (settings [ "a", "b", "c" ]) DL.init 1
                    )
                    ( Just [ "a", "c", "b" ], Just [ "b", "a", "c" ], Nothing )
        , test "shift+click selects a range" <|
            \_ ->
                let
                    s =
                        settings []

                    st =
                        DL.click s (DL.click s DL.init A "a" False) A "c" True
                in
                Expect.equal st.hl.a [ "a", "b", "c" ]
        , test "keyboard: arrows move the active item, Enter moves it, Ctrl+A selects all" <|
            \_ ->
                let
                    s =
                        settings []

                    down =
                        DL.onKey s DL.init A (key "ArrowDown")

                    enter =
                        down |> Maybe.andThen (\r -> DL.onKey s r.state A (key "Enter"))

                    all =
                        DL.onKey s DL.init A { key = "a", shift = False, ctrl = True, meta = False }
                in
                Expect.equal
                    ( ( down |> Maybe.map (\r -> ( r.state.active.a, r.scrollTo )), enter |> Maybe.andThen .value )
                    , all |> Maybe.map (\r -> r.state.hl.a)
                    , DL.onKey s DL.init A (key "x") == Nothing
                    )
                    ( ( Just ( Just "a", Just "dl-o0" ), Just [ "a" ] ), Just [ "a", "b", "c", "d", "e" ], True )
        , test "drag and drop moves the dragged items" <|
            \_ ->
                let
                    s =
                        settings []

                    r1 =
                        DL.update s (DL.DragStart A "b") DL.init

                    r2 =
                        DL.update s (DL.Drop B) r1.state
                in
                Expect.equal r2.value (Just [ "b" ])
        , test "a disabled control ignores clicks and keys" <|
            \_ ->
                let
                    s =
                        settings [] |> (\x -> { x | disabled = True })
                in
                Expect.equal ( (DL.click s DL.init A "a" False).hl.a, DL.onKey s DL.init A (key "ArrowDown") == Nothing ) ( [], True )
        ]

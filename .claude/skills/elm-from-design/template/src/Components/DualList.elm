module Components.DualList exposing
    ( Announce(..), Msg(..), Option, Result, Settings, Side(..), State
    , init, update, view
    , click, items, move, onKey, option, reorder, visible
    )

{-| Dual list selector (accumulator): pick items from an "available" list into a "chosen" list.
Click toggles, Shift+click selects a range, double-click or Enter moves, Space toggles, Shift+arrows extend,
Ctrl/Cmd+A selects all, Delete removes, and items can be dragged between the lists.

The chosen values (in order) belong to the page (`Settings.value`); the component keeps only its UI `State`
(filters, highlighted items, active item). `update` returns the new value when it changes. The logic functions
(`move`, `reorder`, `click`, `onKey`) are pure and tested.

-}

import Components.Buttons as Button
import Components.Icon as Icon
import Components.Util as U exposing (KeyInfo, aria, attrIf, cx, role)
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import Html.Keyed as Keyed
import I18n exposing (I18n)
import Json.Decode as D


type Side
    = A
    | B


other : Side -> Side
other s =
    if s == A then
        B

    else
        A


sideName : Side -> String
sideName s =
    if s == A then
        "a"

    else
        "b"


type alias Option =
    { value : String
    , label : String
    , disabled : Bool -- can't be picked (stays in the available list)
    , locked : Bool -- can't be moved: a chosen locked item always stays chosen
    }


option : String -> String -> Option
option value label =
    { value = value, label = label, disabled = False, locked = False }


type alias Settings =
    { id : String
    , options : List Option
    , value : List String
    , ordered : Bool
    , disabled : Bool
    }


type Announce
    = Moved Int Side
    | MovedUp
    | MovedDown


type alias Pair a =
    { a : a, b : a }


get : Side -> Pair a -> a
get s p =
    if s == A then
        p.a

    else
        p.b


put : Side -> a -> Pair a -> Pair a
put s v p =
    if s == A then
        { p | a = v }

    else
        { p | b = v }


type alias State =
    { filter : Pair String
    , hl : Pair (List String)
    , active : Pair (Maybe String)
    , announce : Maybe Announce
    , over : Maybe Side
    , dragging : Maybe ( Side, List String )
    }


init : State
init =
    { filter = { a = "", b = "" }, hl = { a = [], b = [] }, active = { a = Nothing, b = Nothing }, announce = Nothing, over = Nothing, dragging = Nothing }


type alias Result =
    { state : State, value : Maybe (List String), scrollTo : Maybe String }



-- LOGIC


find : Settings -> String -> Maybe Option
find s v =
    List.filter (\o -> o.value == v) s.options |> List.head


fixed : Settings -> String -> Bool
fixed s v =
    find s v |> Maybe.map (\o -> o.disabled || o.locked) |> Maybe.withDefault False


items : Settings -> Side -> List Option
items s side =
    case side of
        A ->
            List.filter (\o -> not (List.member o.value s.value)) s.options

        B ->
            List.filterMap (find s) s.value


visible : Settings -> State -> Side -> List Option
visible s st side =
    let
        f =
            String.toLower (String.trim (get side st.filter))
    in
    items s side |> List.filter (\o -> String.contains f (String.toLower o.label))


visibleHl : Settings -> State -> Side -> List String
visibleHl s st side =
    let
        vis =
            List.map .value (visible s st side)
    in
    List.filter (\v -> List.member v vis) (get side st.hl)


{-| Moves the highlighted (or all, or `only`) visible, movable items from `side` to the other list. -}
move : Settings -> State -> Side -> Bool -> Maybe (List String) -> Maybe ( State, List String )
move s st side all only =
    let
        chosen =
            Maybe.withDefault (visibleHl s st side) only

        pick =
            visible s st side
                |> List.filter (\o -> not (fixed s o.value) && (all || List.member o.value chosen))
                |> List.map .value

        to =
            other side
    in
    if List.isEmpty pick then
        Nothing

    else
        Just
            ( { st
                | hl = put to pick (put side [] st.hl)
                , active = put to (List.head pick) (put side Nothing st.active)
                , filter = put to "" st.filter
                , announce = Just (Moved (List.length pick) to)
              }
            , if side == A then
                s.value ++ pick

              else
                List.filter (\v -> not (List.member v pick)) s.value
            )


{-| Moves the highlighted chosen items one step up (-1) or down (+1). -}
reorder : Settings -> State -> Int -> Maybe ( State, List String )
reorder s st d =
    let
        sel =
            List.filter (\v -> List.member v s.value) st.hl.b

        idx =
            s.value |> List.indexedMap Tuple.pair |> List.filter (\( _, v ) -> List.member v sel) |> List.map Tuple.first

        order =
            if d < 0 then
                idx

            else
                List.reverse idx

        swap i arr =
            let
                j =
                    i + d
            in
            case ( at i arr, at j arr ) of
                ( Just x, Just y ) ->
                    if List.member y sel then
                        arr

                    else
                        List.indexedMap
                            (\k v ->
                                if k == i then
                                    y

                                else if k == j then
                                    x

                                else
                                    v
                            )
                            arr

                _ ->
                    arr
    in
    if List.isEmpty idx then
        Nothing

    else
        Just ( { st | announce = Just (if d < 0 then MovedUp else MovedDown) }, List.foldl swap s.value order )


at : Int -> List a -> Maybe a
at i list =
    if i < 0 then
        Nothing

    else
        List.head (List.drop i list)


toggle : Side -> String -> State -> State
toggle side v st =
    let
        cur =
            get side st.hl
    in
    { st
        | hl =
            put side
                (if List.member v cur then
                    List.filter ((/=) v) cur

                 else
                    cur ++ [ v ]
                )
                st.hl
    }


{-| Click toggles an item; Shift+click adds the range from the active item. -}
click : Settings -> State -> Side -> String -> Bool -> State
click s st side v shift =
    if s.disabled then
        st

    else
        let
            next =
                case ( shift, get side st.active ) of
                    ( True, Just a ) ->
                        let
                            list =
                                List.map .value (visible s st side)

                            ix x =
                                list |> List.indexedMap Tuple.pair |> List.filter (\( _, y ) -> y == x) |> List.head |> Maybe.map Tuple.first |> Maybe.withDefault 0

                            lo =
                                min (ix a) (ix v)

                            hi =
                                max (ix a) (ix v)

                            range =
                                list |> List.drop lo |> List.take (hi - lo + 1)

                            cur =
                                get side st.hl
                        in
                        { st | hl = put side (cur ++ List.filter (\x -> not (List.member x cur)) range) st.hl }

                    _ ->
                        toggle side v st
        in
        { next | active = put side (Just v) next.active }


optionId : Settings -> String -> String
optionId s v =
    let
        index =
            s.options |> List.indexedMap Tuple.pair |> List.filter (\( _, o ) -> o.value == v) |> List.head |> Maybe.map Tuple.first |> Maybe.withDefault -1
    in
    s.id ++ "-o" ++ String.fromInt index


{-| Keyboard handling for one list; Nothing = the key is not handled (the browser keeps it). -}
onKey : Settings -> State -> Side -> KeyInfo -> Maybe Result
onKey s st side k =
    let
        list =
            List.map .value (visible s st side)

        n =
            List.length list

        i =
            get side st.active
                |> Maybe.andThen (\a -> list |> List.indexedMap Tuple.pair |> List.filter (\( _, v ) -> v == a) |> List.head)
                |> Maybe.map Tuple.first
                |> Maybe.withDefault -1

        go target =
            at (clamp 0 (n - 1) target) list
                |> Maybe.map
                    (\v ->
                        let
                            st1 =
                                { st | active = put side (Just v) st.active }

                            st2 =
                                if k.shift && not (List.member v (get side st.hl)) then
                                    { st1 | hl = put side (get side st.hl ++ [ v ]) st1.hl }

                                else
                                    st1
                        in
                        { state = st2, value = Nothing, scrollTo = Just (optionId s v) }
                    )

        plain st0 =
            Just { state = st0, value = Nothing, scrollTo = Nothing }
    in
    if n == 0 || s.disabled then
        Nothing

    else
        case k.key of
            "ArrowDown" ->
                go (i + 1)

            "ArrowUp" ->
                go (i - 1)

            "Home" ->
                go 0

            "End" ->
                go (n - 1)

            " " ->
                get side st.active |> Maybe.andThen (\a -> plain (toggle side a st))

            _ ->
                if String.toLower k.key == "a" && (k.ctrl || k.meta) then
                    plain { st | hl = put side list st.hl }

                else if k.key == "Enter" || (side == B && (k.key == "Delete" || k.key == "Backspace")) then
                    let
                        sel =
                            visibleHl s st side

                        only =
                            if not (List.isEmpty sel) then
                                sel

                            else
                                get side st.active |> Maybe.map List.singleton |> Maybe.withDefault []
                    in
                    case move s st side False (Just only) of
                        Just ( st2, value ) ->
                            Just { state = st2, value = Just value, scrollTo = Nothing }

                        Nothing ->
                            plain st

                else
                    Nothing



-- UPDATE


type Msg
    = Filter Side String
    | Click Side String Bool
    | DoubleClick Side String
    | Key Side KeyInfo
    | FocusList Side
    | Move Side Bool
    | Reorder Int
    | DragStart Side String
    | DragOver Side
    | DragLeave
    | Drop Side
    | DragEnd


update : Settings -> Msg -> State -> Result
update s msg st =
    let
        just st2 =
            { state = st2, value = Nothing, scrollTo = Nothing }

        moved r =
            case r of
                Just ( st2, value ) ->
                    { state = st2, value = Just value, scrollTo = Nothing }

                Nothing ->
                    just st
    in
    case msg of
        Filter side f ->
            just { st | filter = put side f st.filter }

        Click side v shift ->
            just (click s st side v shift)

        DoubleClick side v ->
            if s.disabled then
                just st

            else
                moved (move s st side False (Just [ v ]))

        Key side k ->
            onKey s st side k |> Maybe.withDefault (just st)

        FocusList side ->
            case ( get side st.active, visible s st side ) of
                ( Nothing, o :: _ ) ->
                    just { st | active = put side (Just o.value) st.active }

                _ ->
                    just st

        Move side all ->
            moved (move s st side all Nothing)

        Reorder d ->
            moved (reorder s st d)

        DragStart side v ->
            let
                sel =
                    if List.member v (get side st.hl) then
                        visibleHl s st side

                    else
                        [ v ]
            in
            just { st | dragging = Just ( side, sel ) }

        DragOver side ->
            just { st | over = Just side }

        DragLeave ->
            just { st | over = Nothing }

        Drop side ->
            case st.dragging of
                Just ( from, vals ) ->
                    if from == other side then
                        moved (move s { st | over = Nothing, dragging = Nothing } from False (Just vals))

                    else
                        just { st | over = Nothing, dragging = Nothing }

                Nothing ->
                    just { st | over = Nothing }

        DragEnd ->
            just { st | over = Nothing, dragging = Nothing }



-- VIEW


view :
    { settings : Settings
    , state : State
    , label : String
    , labels : Maybe ( String, String )
    , help : Maybe String
    , error : Maybe String
    , required : Bool
    , onBlur : Maybe msg
    , toMsg : Msg -> msg
    , i18n : I18n
    }
    -> Html msg
view cfg =
    let
        s =
            cfg.settings

        st =
            cfg.state

        t =
            I18n.t cfg.i18n

        names side =
            case ( cfg.labels, side ) of
                ( Just ( a, _ ), A ) ->
                    a

                ( Just ( _, b ), B ) ->
                    b

                ( Nothing, A ) ->
                    t "dualList.available"

                ( Nothing, B ) ->
                    t "dualList.selected"

        labelId =
            s.id ++ "-l"

        vis =
            visible s st

        movable side =
            List.any (\o -> not (fixed s o.value)) (vis side)

        pane side =
            let
                ul =
                    s.id ++ "-" ++ sideName side

                head =
                    ul ++ "h"

                all =
                    List.length (items s side)

                shown =
                    List.length (vis side)

                active =
                    get side st.active |> Maybe.andThen (\a -> if List.any (\o -> o.value == a) (vis side) then Just a else Nothing)

                keyDecoder =
                    U.keyInfo
                        |> D.andThen
                            (\k ->
                                case onKey s st side k of
                                    Just _ ->
                                        D.succeed ( cfg.toMsg (Key side k), True )

                                    Nothing ->
                                        D.fail "not handled"
                            )
            in
            Html.div [ A.class ("dl-pane dl-" ++ sideName side) ]
                [ Html.div [ A.class "dl-head" ]
                    [ Html.span [ A.id head ] [ Html.text (names side) ]
                    , Html.span [ A.class "badge badge-neutral dl-count" ]
                        [ Html.text (if shown == all then String.fromInt all else String.fromInt shown ++ " / " ++ String.fromInt all) ]
                    ]
                , Html.input
                    [ A.type_ "search"
                    , A.class "dl-filter"
                    , A.placeholder (t "dualList.filter")
                    , aria "label" (I18n.tp cfg.i18n "dualList.filterList" [ ( "list", names side ) ])
                    , aria "controls" ul
                    , A.value (get side st.filter)
                    , A.disabled s.disabled
                    , E.onInput (cfg.toMsg << Filter side)
                    ]
                    []
                , Keyed.node "ul"
                    [ cx [ "dl-list", if st.over == Just side then "dl-over" else "" ]
                    , A.id ul
                    , role "listbox"
                    , aria "multiselectable" "true"
                    , aria "labelledby" (labelId ++ " " ++ head)
                    , A.tabindex (if s.disabled then -1 else 0)
                    , active |> Maybe.map (\a -> aria "activedescendant" (optionId s a)) |> Maybe.withDefault U.none
                    , attrIf (side == B && cfg.error /= Nothing) (aria "invalid" "true")
                    , E.preventDefaultOn "keydown" keyDecoder
                    , E.onFocus (cfg.toMsg (FocusList side))
                    , E.preventDefaultOn "dragover" (if s.disabled then D.fail "disabled" else D.succeed ( cfg.toMsg (DragOver side), True ))
                    , E.on "dragleave" (D.succeed (cfg.toMsg DragLeave))
                    , E.preventDefaultOn "drop" (D.succeed ( cfg.toMsg (Drop side), True ))
                    ]
                    (if List.isEmpty (vis side) then
                        [ ( "empty"
                          , Html.li [ A.class "dl-empty", role "presentation" ]
                                [ Html.text (if get side st.filter /= "" then t "dualList.noMatches" else t "dualList.noItems") ]
                          )
                        ]

                     else
                        List.map
                            (\o ->
                                ( o.value
                                , Html.li
                                    [ A.id (optionId s o.value)
                                    , role "option"
                                    , aria "selected" (if List.member o.value (get side st.hl) then "true" else "false")
                                    , attrIf (fixed s o.value) (aria "disabled" "true")
                                    , A.classList [ ( "active", active == Just o.value ) ]
                                    , A.draggable (if s.disabled || fixed s o.value then "false" else "true")
                                    , E.on "click" (D.field "shiftKey" D.bool |> D.map (cfg.toMsg << Click side o.value))
                                    , E.onDoubleClick (cfg.toMsg (DoubleClick side o.value))
                                    , E.on "dragstart" (D.succeed (cfg.toMsg (DragStart side o.value)))
                                    , E.on "dragend" (D.succeed (cfg.toMsg DragEnd))
                                    ]
                                    [ Html.text o.label ]
                                )
                            )
                            (vis side)
                    )
                ]

        btn act icon text msg off =
            Button.button
                [ Button.appearance Button.Outline
                , Button.size Button.Sm
                , Button.iconOnly text
                , Button.icon icon
                , Button.tooltip text
                , Button.disabled (s.disabled || off)
                , Button.onClick (cfg.toMsg msg)
                , Button.attrs [ A.attribute "data-dl" act ]
                ]
                []

        anyChosenHl =
            List.any (\v -> List.member v s.value) st.hl.b

        describedBy =
            case List.filterMap identity [ if cfg.help /= Nothing && cfg.error == Nothing then Just (s.id ++ "-h") else Nothing, Maybe.map (\_ -> s.id ++ "-e") cfg.error ] of
                [] ->
                    U.none

                ids ->
                    aria "describedby" (String.join " " ids)

        announce =
            case st.announce of
                Just (Moved n side) ->
                    I18n.tp cfg.i18n "dualList.moved" [ ( "count", String.fromInt n ), ( "list", names side ) ]

                Just MovedUp ->
                    t "dualList.movedUp"

                Just MovedDown ->
                    t "dualList.movedDown"

                Nothing ->
                    ""

        blur =
            case cfg.onBlur of
                Just msg ->
                    E.on "focusout"
                        (U.insideId "relatedTarget" s.id
                            |> D.andThen (\inside -> if inside then D.fail "still inside" else D.succeed msg)
                        )

                Nothing ->
                    U.none
    in
    Html.div [ cx [ "field", if cfg.error /= Nothing then "is-invalid" else "", if s.disabled then "is-disabled" else "" ] ]
        ([ Html.span [ A.class "field-label", A.id labelId ]
            (Html.text cfg.label :: (if cfg.required then [ Html.span [ A.class "req", aria "hidden" "true" ] [ Html.text "*" ] ] else []))
         , Html.div [ cx [ "dual-list", if s.disabled then "is-disabled" else "" ], A.id s.id, role "group", aria "labelledby" labelId, describedBy, blur ]
            [ pane A
            , Html.div [ A.class "dl-actions" ]
                ([ btn "add" Icon.Chevron (t "dualList.add") (Move A False) (List.isEmpty (visibleHl s st A))
                 , btn "addAll" Icon.Chevrons (t "dualList.addAll") (Move A True) (not (movable A))
                 , btn "remove" Icon.Chevron (t "dualList.remove") (Move B False) (not (List.any (not << fixed s) (visibleHl s st B)))
                 , btn "removeAll" Icon.Chevrons (t "dualList.removeAll") (Move B True) (not (movable B))
                 ]
                    ++ (if s.ordered then
                            [ Html.hr [] []
                            , btn "up" Icon.Chevron (t "dualList.up") (Reorder -1) (not anyChosenHl)
                            , btn "down" Icon.Chevron (t "dualList.down") (Reorder 1) (not anyChosenHl)
                            ]

                        else
                            []
                       )
                )
            , pane B
            , Html.span [ A.class "sr-only", aria "live" "polite" ] [ Html.text announce ]
            ]
         ]
            ++ List.filterMap identity
                [ cfg.help |> Maybe.map (\h -> Html.small [ A.class "field-help", A.id (s.id ++ "-h") ] [ Html.text h ])
                , cfg.error |> Maybe.map (\e -> Html.small [ A.class "field-error", A.id (s.id ++ "-e"), role "alert" ] [ Html.text e ])
                ]
        )

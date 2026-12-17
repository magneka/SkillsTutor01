module Components.Board exposing
    ( Data, Msg(..), Out(..), State
    , init, update, view
    , cardDomId, handles
    )

{-| Task board with swimlanes: status columns with WIP limits, lanes grouped by assignee, epic or priority.
Drag and drop between columns and lanes; keyboard: arrows move focus, Space picks up / drops, arrows move, Esc
cancels, Enter or click opens the card (a dialog with move buttons for touch).

Controlled, like the dual list: the board data (`Data`: cards, grouping, collapsed lanes, filter) belongs to the
caller (the board store); the component keeps only its UI `State` (grabbed card, open card, drag, announcement).
`update` returns an `Out` when the caller should change the data. Types and pure helpers are in
`Components.Board.Model`.

Focus follows a moved card: `Browser.Dom.focus` on the card's id runs after the next render. Where a dropped card
lands is computed from the drop event alone: `pageY` against each card's page position (its `offsetTop`s up the
`offsetParent` chain, minus the scroll of its scrolled ancestors), so no JavaScript helper is needed.

-}

import Browser.Dom as Dom
import Components.Board.Model as M exposing (Card, Column, GroupBy(..), IssueType(..), Move, Priority(..), laneOf)
import Components.Icon as Icon exposing (Icon)
import Components.Modal as Modal
import Components.Util exposing (aria, cx)
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import Html.Keyed as Keyed
import I18n exposing (I18n)
import Json.Decode as D exposing (Decoder)
import Task


type alias Data =
    { id : String -- prefix for the DOM ids
    , columns : List Column
    , cards : List Card -- in display order, with titles
    , groupBy : GroupBy
    , collapsed : List String -- lane values that are collapsed
    , filter : String
    , i18n : I18n
    , epicName : String -> String -- display name for an epic value (epics can be keys)
    }


type alias State =
    { grabbed : Maybe String
    , snapshot : Maybe (List Card) -- the cards before a keyboard move (restored by Esc)
    , announce : String
    , open : Maybe String
    , drag : Maybe String
    , over : Maybe ( String, String ) -- (lane, column) under a dragged card
    }


init : State
init =
    { grabbed = Nothing, snapshot = Nothing, announce = "", open = Nothing, drag = Nothing, over = Nothing }


type Msg
    = Key String String -- card id, key
    | Open String
    | CloseDetails
    | MoveTo String -- column key, from the details dialog
    | DragStart String
    | DragOver String String
    | DragEnd
    | Drop String String (Maybe String) -- lane, column, before card
    | SetFilter String
    | SetGroupBy GroupBy
    | ToggleLane String
    | Collapse (List String)
    | Focused


{-| What the caller should do with the data. -}
type Out
    = Moved Move
    | Restore (List Card)
    | GroupByChanged GroupBy
    | LaneToggled String
    | CollapseLanes (List String)
    | FilterChanged String


cardDomId : String -> String -> String
cardDomId prefix id =
    prefix ++ "-card-" ++ id


{-| Keys a card handles: `Just preventDefault`. Tab only drops a grabbed card (and still moves focus). -}
handles : State -> String -> Maybe Bool
handles st k =
    if k == "Tab" then
        if st.grabbed /= Nothing then
            Just False

        else
            Nothing

    else if String.startsWith "Arrow" k || k == " " || k == "Enter" || k == "Escape" then
        Just True

    else
        Nothing



-- HELPERS


type alias Ctx =
    { match : Card -> Bool, shown : List Card, allLanes : List String, lanes : List String, openLanes : List String }


context : Data -> Ctx
context data =
    let
        term =
            String.toLower (String.trim data.filter)

        match c =
            term
                == ""
                || List.any (String.toLower >> String.contains term)
                    ([ c.id, Maybe.withDefault "" c.title, Maybe.map data.epicName c.epic |> Maybe.withDefault "", Maybe.withDefault "" c.assignee ] ++ c.labels)

        shown =
            List.filter match data.cards

        allLanes =
            M.lanesFor data.i18n.lang data.groupBy data.cards

        lanes =
            List.filter (\v -> term == "" || List.any (\c -> laneOf data.groupBy c == v) shown) allLanes
    in
    { match = match, shown = shown, allLanes = allLanes, lanes = lanes, openLanes = List.filter (\v -> not (List.member v data.collapsed)) lanes }


t : Data -> String -> String
t data key =
    I18n.t data.i18n ("board." ++ key)


tp : Data -> String -> List ( String, String ) -> String
tp data key =
    I18n.tp data.i18n ("board." ++ key)


laneLabel : Data -> String -> String
laneLabel data v =
    case ( data.groupBy, v ) of
        ( NoGrouping, _ ) ->
            t data "allIssues"

        ( ByAssignee, "" ) ->
            t data "unassigned"

        ( ByEpic, "" ) ->
            t data "noEpic"

        ( ByPriority, "" ) ->
            t data "noPriority"

        ( ByPriority, _ ) ->
            t data ("priority." ++ v)

        ( ByEpic, _ ) ->
            data.epicName v

        ( ByAssignee, _ ) ->
            v


colLabel : Data -> String -> String
colLabel data k =
    List.filter (\c -> c.key == k) data.columns |> List.head |> Maybe.map .label |> Maybe.withDefault k


{-| "Doing, Ada, position 1 of 2" for a card in `list`. -}
position : Data -> List Card -> String -> String
position data list id =
    case find (\x -> x.id == id) list of
        Nothing ->
            ""

        Just c ->
            let
                ctx =
                    context data

                lane =
                    laneOf data.groupBy c

                inCell =
                    List.filter (\x -> laneOf data.groupBy x == lane && x.status == c.status && ctx.match x) list |> List.map .id
            in
            tp data
                "position"
                [ ( "col", colLabel data c.status )
                , ( "lane", if data.groupBy == NoGrouping then "" else ", " ++ laneLabel data lane )
                , ( "n", String.fromInt (Maybe.withDefault 0 (indexOf id inCell) + 1) )
                , ( "total", String.fromInt (List.length inCell) )
                ]


find : (a -> Bool) -> List a -> Maybe a
find ok list =
    List.filter ok list |> List.head


indexOf : a -> List a -> Maybe Int
indexOf x list =
    List.indexedMap Tuple.pair list |> find (\( _, y ) -> y == x) |> Maybe.map Tuple.first


getAt : Int -> List a -> Maybe a
getAt i list =
    if i < 0 then
        Nothing

    else
        List.head (List.drop i list)


focus : Data -> String -> Cmd Msg
focus data id =
    Dom.focus (cardDomId data.id id) |> Task.attempt (\_ -> Focused)



-- UPDATE


update : Data -> Msg -> State -> ( State, Cmd Msg, Maybe Out )
update data msg st =
    case msg of
        Key id k ->
            case find (\c -> c.id == id) data.cards of
                Just c ->
                    onKey data st c k

                Nothing ->
                    ( st, Cmd.none, Nothing )

        Open id ->
            if st.grabbed == Nothing then
                ( { st | open = Just id }, Cmd.none, Nothing )

            else
                ( st, Cmd.none, Nothing )

        CloseDetails ->
            ( { st | open = Nothing }, st.open |> Maybe.map (focus data) |> Maybe.withDefault Cmd.none, Nothing )

        MoveTo col ->
            -- read the open card before closing the dialog
            case st.open |> Maybe.andThen (\id -> find (\c -> c.id == id) data.cards) of
                Just c ->
                    doMove data { st | open = Nothing } { id = c.id, status = col, lane = Just (laneOf data.groupBy c), beforeId = Nothing } (Just "moved")

                Nothing ->
                    ( { st | open = Nothing }, Cmd.none, Nothing )

        DragStart id ->
            ( { st | drag = Just id }, Cmd.none, Nothing )

        DragOver lane col ->
            ( { st | over = Just ( lane, col ) }, Cmd.none, Nothing )

        DragEnd ->
            ( { st | drag = Nothing, over = Nothing }, Cmd.none, Nothing )

        Drop lane col beforeId ->
            case st.drag of
                Just id ->
                    doMove data { st | drag = Nothing, over = Nothing } { id = id, status = col, lane = Just lane, beforeId = beforeId } (Just "moved")

                Nothing ->
                    ( { st | over = Nothing }, Cmd.none, Nothing )

        SetFilter s ->
            ( st, Cmd.none, Just (FilterChanged s) )

        SetGroupBy g ->
            ( st, Cmd.none, Just (GroupByChanged g) )

        ToggleLane v ->
            ( st, Cmd.none, Just (LaneToggled v) )

        Collapse lanes ->
            ( st, Cmd.none, Just (CollapseLanes lanes) )

        Focused ->
            ( st, Cmd.none, Nothing )


doMove : Data -> State -> Move -> Maybe String -> ( State, Cmd Msg, Maybe Out )
doMove data st m msgKey =
    let
        whereNow =
            position data (M.applyMove data.groupBy m data.cards) m.id
    in
    ( { st
        | announce =
            case msgKey of
                Just key ->
                    tp data key [ ( "id", m.id ), ( "where", whereNow ) ]

                Nothing ->
                    whereNow
      }
    , focus data m.id
    , Just (Moved m)
    )


onKey : Data -> State -> Card -> String -> ( State, Cmd Msg, Maybe Out )
onKey data st c k =
    let
        ctx =
            context data

        lane =
            laneOf data.groupBy c

        keys =
            List.map .key data.columns

        ci =
            indexOf c.status keys |> Maybe.withDefault -1

        ids l col =
            List.filter (\x -> laneOf data.groupBy x == l && x.status == col) ctx.shown |> List.map .id

        here =
            ids lane c.status

        idx =
            indexOf c.id here |> Maybe.withDefault -1

        li =
            indexOf lane ctx.openLanes |> Maybe.withDefault -1

        others l col =
            List.filter ((/=) c.id) (ids l col)

        nothing =
            ( st, Cmd.none, Nothing )

        focusOn target =
            case target of
                Just id ->
                    ( st, focus data id, Nothing )

                Nothing ->
                    nothing

        drop =
            ( { st | grabbed = Nothing, snapshot = Nothing, announce = tp data "dropped" [ ( "id", c.id ), ( "where", position data data.cards c.id ) ] }, Cmd.none, Nothing )

        move status l before =
            Just { id = c.id, status = status, lane = Just l, beforeId = before }
    in
    case ( st.grabbed, k ) of
        ( Just _, "Tab" ) ->
            drop

        ( Nothing, " " ) ->
            ( { st | grabbed = Just c.id, snapshot = Just data.cards, announce = tp data "pickedUp" [ ( "id", c.id ), ( "where", position data data.cards c.id ) ] }, Cmd.none, Nothing )

        ( Nothing, "Enter" ) ->
            ( { st | open = Just c.id }, Cmd.none, Nothing )

        ( Nothing, _ ) ->
            if k == "ArrowUp" || k == "ArrowDown" then
                -- previous / next card in this column, across open lanes
                let
                    col =
                        List.concatMap (\v -> ids v c.status) ctx.openLanes
                in
                focusOn (indexOf c.id col |> Maybe.andThen (\i -> getAt (if k == "ArrowUp" then i - 1 else i + 1) col))

            else if k == "ArrowLeft" || k == "ArrowRight" then
                -- nearest card in the next non-empty column of this lane
                let
                    d =
                        if k == "ArrowLeft" then
                            -1

                        else
                            1

                    search i =
                        case getAt i keys of
                            Just key ->
                                case ids lane key of
                                    [] ->
                                        search (i + d)

                                    o ->
                                        getAt (min idx (List.length o - 1)) o

                            Nothing ->
                                Nothing
                in
                focusOn (search (ci + d))

            else
                nothing

        ( Just _, _ ) ->
            if k == " " || k == "Enter" then
                drop

            else if k == "Escape" then
                case st.snapshot of
                    Just s ->
                        ( { st | grabbed = Nothing, snapshot = Nothing, announce = tp data "cancelled" [ ( "where", position data s c.id ) ] }, focus data c.id, Just (Restore s) )

                    Nothing ->
                        ( { st | grabbed = Nothing }, Cmd.none, Nothing )

            else
                let
                    m =
                        case k of
                            "ArrowLeft" ->
                                getAt (ci - 1) keys |> Maybe.andThen (\col -> move col lane (getAt idx (others lane col)))

                            "ArrowRight" ->
                                getAt (ci + 1) keys |> Maybe.andThen (\col -> move col lane (getAt idx (others lane col)))

                            "ArrowUp" ->
                                if idx > 0 then
                                    move c.status lane (getAt (idx - 1) here)

                                else if li > 0 then
                                    getAt (li - 1) ctx.openLanes |> Maybe.andThen (\l -> move c.status l Nothing)

                                else
                                    Nothing

                            "ArrowDown" ->
                                -- down within the cell first; to the next lane only from the last card
                                if idx < List.length here - 1 then
                                    move c.status lane (getAt (idx + 1) (others lane c.status))

                                else if li >= 0 && li < List.length ctx.openLanes - 1 then
                                    getAt (li + 1) ctx.openLanes |> Maybe.andThen (\l -> move c.status l (List.head (ids l c.status)))

                                else
                                    Nothing

                            _ ->
                                Nothing
                in
                case m of
                    Just mv ->
                        doMove data st mv Nothing

                    Nothing ->
                        nothing



-- DRAG AND DROP GEOMETRY


{-| The card to drop before: the first card (other than the dragged one) whose middle is below the pointer. -}
dropDecoder : String -> Decoder (Maybe String)
dropDecoder dragged =
    D.map2
        (\y cards ->
            cards
                |> find (\( id, top, h ) -> id /= dragged && y < top + h / 2)
                |> Maybe.map (\( id, _, _ ) -> id)
        )
        (D.field "pageY" D.float)
        (D.field "currentTarget" (D.field "children" (collection cardGeometry)))


cardGeometry : Decoder ( String, Float, Float )
cardGeometry =
    D.map3 (\id top h -> ( id, top, h ))
        (D.at [ "dataset", "id" ] D.string)
        (D.map2 (-) offsetTop scrolled)
        (D.field "offsetHeight" D.float)


{-| Top of an element in page coordinates, without scrolling (offsetTop up the offsetParent chain). -}
offsetTop : Decoder Float
offsetTop =
    D.map2 (+)
        (D.field "offsetTop" D.float)
        (D.field "offsetParent" (D.oneOf [ D.null 0, D.map2 (+) (D.field "clientTop" D.float) (D.lazy (\_ -> offsetTop)) ]))


{-| How far the element's ancestors (not the page itself) are scrolled. -}
scrolled : Decoder Float
scrolled =
    D.field "parentNode"
        (D.oneOf
            [ D.null 0
            , D.field "nodeName" D.string
                |> D.andThen
                    (\n ->
                        if n == "BODY" || n == "HTML" || n == "#document" then
                            D.succeed 0

                        else
                            D.map2 (+) (D.oneOf [ D.field "scrollTop" D.float, D.succeed 0 ]) (D.lazy (\_ -> scrolled))
                    )
            ]
        )


{-| An HTMLCollection (not a JS array, so `D.list` can't read it). -}
collection : Decoder a -> Decoder (List a)
collection item =
    D.field "length" D.int
        |> D.andThen
            (\n ->
                List.foldr (\i acc -> D.map2 (::) (D.field (String.fromInt i) item) acc) (D.succeed []) (List.range 0 (n - 1))
            )



-- VIEW


tones : List String
tones =
    [ "primary", "accent", "extra1", "extra2", "secondary" ]


tone : String -> String
tone s =
    getAt (modBy (List.length tones) (String.foldl (\ch a -> a + Char.toCode ch) 0 s)) tones |> Maybe.withDefault "primary"


typeIcon : IssueType -> Icon
typeIcon ty =
    case ty of
        Story ->
            Icon.Bookmark

        Bug ->
            Icon.Bug

        Task ->
            Icon.Check


priorityIcon : Priority -> Icon
priorityIcon p =
    case p of
        Highest ->
            Icon.Chevrons

        High ->
            Icon.Chevron

        Medium ->
            Icon.Equal

        Low ->
            Icon.Chevron


srOnly : String -> Html msg
srOnly text =
    Html.span [ A.class "sr-only" ] [ Html.text text ]


view : (Msg -> msg) -> Data -> State -> Html msg
view toMsg data st =
    let
        ctx =
            context data

        tr =
            t data

        helpId =
            data.id ++ "-help"

        avatar name =
            case name of
                Just n ->
                    Html.span
                        [ A.class "avatar", A.attribute "style" ("--av:var(--" ++ tone n ++ ");--avf:var(--" ++ tone n ++ "-fg)"), A.title n ]
                        [ Html.span [ aria "hidden" "true" ] [ Html.text (String.split " " n |> List.map (String.left 1) |> List.take 2 |> String.concat) ]
                        , srOnly (tp data "assignee" [ ( "name", n ) ])
                        ]

                Nothing ->
                    Html.span [ A.class "avatar avatar-empty", A.title (tr "unassigned") ] [ Icon.view Icon.User, srOnly (tr "unassigned") ]

        prio priority =
            case priority of
                Just p ->
                    let
                        label =
                            tp data "priorityOf" [ ( "p", tr ("priority." ++ M.priorityToString p) ) ]
                    in
                    [ Html.span [ A.class ("priority priority-" ++ M.priorityToString p), A.title label ] [ Icon.view (priorityIcon p), srOnly label ] ]

                Nothing ->
                    []

        laneLead v =
            case data.groupBy of
                ByAssignee ->
                    [ avatar (if v == "" then Nothing else Just v) ]

                ByPriority ->
                    prio (M.priorityFromString v)

                _ ->
                    if v == "" then
                        []

                    else
                        [ Html.span [ A.class "epic-dot", A.attribute "style" ("--e:var(--" ++ tone v ++ ")") ] [] ]

        counts =
            List.map (\col -> List.length (List.filter (\c -> c.status == col.key) data.cards)) data.columns

        allCollapsed =
            data.groupBy /= NoGrouping && List.all (\v -> List.member v data.collapsed) ctx.allLanes

        lastCol =
            List.length data.columns - 1

        issues n =
            tp data "issues" [ ( "count", String.fromInt n ) ]

        toolbar =
            Html.div [ A.class "board-toolbar" ]
                [ Html.input [ A.type_ "search", A.placeholder (tr "filter"), aria "label" (tr "filter"), A.value data.filter, E.onInput (toMsg << SetFilter) ] []
                , Html.label []
                    [ Html.text (tr "groupBy" ++ " ")
                    , Html.select [ E.on "change" (D.map (toMsg << SetGroupBy << M.groupByFromString) E.targetValue) ]
                        (List.map
                            (\g ->
                                let
                                    v =
                                        M.groupByToString g
                                in
                                Html.option [ A.value v, A.selected (g == data.groupBy) ] [ Html.text (tr ("group." ++ (if v == "" then "none" else v))) ]
                            )
                            [ ByAssignee, ByEpic, ByPriority, NoGrouping ]
                        )
                    ]
                , Html.button
                    [ A.type_ "button"
                    , A.class "btn btn-ghost btn-sm"
                    , A.disabled (data.groupBy == NoGrouping)
                    , E.onClick (toMsg (Collapse (if allCollapsed then [] else ctx.allLanes)))
                    ]
                    [ Html.text (tr (if allCollapsed then "expandAll" else "collapseAll")) ]
                , Html.span [ A.class "badge badge-neutral" ] [ Html.text (issues (List.length ctx.shown)) ]
                ]

        head =
            Html.div [ A.class "board-row board-head" ]
                (List.map2
                    (\col n ->
                        let
                            overLimit =
                                Maybe.map (\l -> n > l) col.limit |> Maybe.withDefault False
                        in
                        Html.div [ cx [ "board-col-head", if overLimit then "is-over-limit" else "" ] ]
                            [ Html.span [] [ Html.text col.label ]
                            , Html.span [ A.class "board-count" ]
                                (Html.text (String.fromInt n)
                                    :: (case col.limit of
                                            Just l ->
                                                [ Html.small [] [ Html.text (" / " ++ tp data "max" [ ( "n", String.fromInt l ) ]) ] ]

                                            Nothing ->
                                                []
                                       )
                                    ++ (if overLimit then [ srOnly (tr "overLimit") ] else [])
                                )
                            ]
                    )
                    data.columns
                    counts
                )

        card ci c =
            ( c.id
            , Html.li
                [ A.id (cardDomId data.id c.id)
                , A.attribute "data-id" c.id
                , A.tabindex 0
                , A.draggable "true"
                , aria "describedby" helpId
                , cx
                    [ "board-card"
                    , if ci == lastCol then "is-done" else ""
                    , if st.grabbed == Just c.id then "is-grabbed" else ""
                    , if st.drag == Just c.id then "is-dragging" else ""
                    ]
                , E.preventDefaultOn "keydown"
                    (D.field "key" D.string
                        |> D.andThen
                            (\k ->
                                case handles st k of
                                    Just prevent ->
                                        D.succeed ( toMsg (Key c.id k), prevent )

                                    Nothing ->
                                        D.fail "not handled"
                            )
                    )
                , E.onClick (toMsg (Open c.id))
                , E.on "dragstart" (D.succeed (toMsg (DragStart c.id)))
                , E.on "dragend" (D.succeed (toMsg DragEnd))
                ]
                ([ Html.p [ A.class "board-card-title" ] [ Html.text (Maybe.withDefault "" c.title) ] ]
                    ++ (if c.epic /= Nothing || not (List.isEmpty c.labels) then
                            [ Html.div [ A.class "board-card-tags" ]
                                ((case c.epic of
                                    Just e ->
                                        [ Html.span [ A.class "epic-tag", A.attribute "style" ("--e:var(--" ++ tone e ++ ")") ] [ srOnly (tr "epic" ++ ": "), Html.text (data.epicName e) ] ]

                                    Nothing ->
                                        []
                                 )
                                    ++ List.map (\l -> Html.span [ A.class "badge badge-neutral" ] [ Html.text l ]) c.labels
                                )
                            ]

                        else
                            []
                       )
                    ++ [ Html.div [ A.class "board-card-meta" ]
                            ([ Html.span [ A.class ("issue-type type-" ++ M.typeToString c.type_), A.title (tr ("type." ++ M.typeToString c.type_)) ]
                                [ Icon.view (typeIcon c.type_), srOnly (tr ("type." ++ M.typeToString c.type_)) ]
                             , Html.span [ A.class "board-key" ] [ Html.text c.id ]
                             , Html.span [ A.class "board-spacer" ] []
                             ]
                                ++ (case c.points of
                                        Just p ->
                                            [ Html.span [ A.class "board-points", A.title (tr "points") ] [ srOnly (tr "points" ++ ": "), Html.text (String.fromInt p) ] ]

                                        Nothing ->
                                            []
                                   )
                                ++ prio c.priority
                                ++ [ avatar c.assignee ]
                            )
                       ]
                )
            )

        cell v ci col =
            let
                dropHere =
                    case st.drag of
                        Just id ->
                            [ E.preventDefaultOn "dragover" (D.succeed ( toMsg (DragOver v col.key), True ))
                            , E.preventDefaultOn "drop" (dropDecoder id |> D.map (\before -> ( toMsg (Drop v col.key before), True )))
                            ]

                        Nothing ->
                            []
            in
            Keyed.node "ul"
                ([ cx [ "board-cell", if st.over == Just ( v, col.key ) then "drop-target" else "" ]
                 , aria "label" (laneLabel data v ++ ", " ++ col.label)
                 ]
                    ++ dropHere
                )
                (List.filter (\c -> laneOf data.groupBy c == v && c.status == col.key) ctx.shown |> List.map (card ci))

        lane li v =
            let
                isOpen =
                    not (List.member v data.collapsed)

                rowId =
                    data.id ++ "-l" ++ String.fromInt li

                n =
                    List.length (List.filter (\c -> laneOf data.groupBy c == v) ctx.shown)
            in
            ( "lane:" ++ v
            , Html.section [ A.class "board-lane", aria "label" (laneLabel data v) ]
                ((if data.groupBy /= NoGrouping then
                    [ Html.h3 [ A.class "board-lane-head" ]
                        [ Html.button [ A.type_ "button", aria "expanded" (if isOpen then "true" else "false"), aria "controls" rowId, E.onClick (toMsg (ToggleLane v)) ]
                            (Icon.view Icon.Chevron
                                :: laneLead v
                                ++ [ Html.span [ A.class "board-lane-name" ] [ Html.text (laneLabel data v) ]
                                   , Html.span [ A.class "board-lane-count" ] [ Html.text (issues n) ]
                                   ]
                            )
                        ]
                    ]

                  else
                    []
                 )
                    ++ [ Html.div [ A.class "board-row", A.id rowId, A.hidden (not isOpen) ] (List.indexedMap (cell v) data.columns) ]
                )
            )

        openCard =
            st.open |> Maybe.andThen (\id -> find (\c -> c.id == id) data.cards)

        details =
            case openCard of
                Just c ->
                    [ Html.dl [ A.class "board-details" ]
                        [ Html.dt [] [ Html.text (tr "status") ]
                        , Html.dd [] [ Html.text (colLabel data c.status) ]
                        , Html.dt [] [ Html.text (tr "typeLabel") ]
                        , Html.dd [] [ Html.text (tr ("type." ++ M.typeToString c.type_)) ]
                        , Html.dt [] [ Html.text (tr "group.assignee") ]
                        , Html.dd [] [ Html.text (Maybe.withDefault (tr "unassigned") c.assignee) ]
                        , Html.dt [] [ Html.text (tr "epic") ]
                        , Html.dd [] [ Html.text (c.epic |> Maybe.map data.epicName |> Maybe.withDefault (tr "none")) ]
                        , Html.dt [] [ Html.text (tr "group.priority") ]
                        , Html.dd [] [ Html.text (c.priority |> Maybe.map (\p -> tr ("priority." ++ M.priorityToString p)) |> Maybe.withDefault (tr "none")) ]
                        , Html.dt [] [ Html.text (tr "points") ]
                        , Html.dd [] [ Html.text (c.points |> Maybe.map String.fromInt |> Maybe.withDefault "–") ]
                        ]
                    ]

                Nothing ->
                    []
    in
    Html.div [ A.class "board" ]
        [ toolbar
        , Html.div [ A.class "board-scroll" ]
            [ Keyed.node "div"
                [ A.class "board-inner", A.attribute "style" ("--cols:" ++ String.fromInt (List.length data.columns)) ]
                ([ ( "head", head ) ]
                    ++ List.indexedMap lane ctx.lanes
                    ++ (if List.isEmpty ctx.shown then
                            [ ( "empty", Html.p [ A.class "board-empty text-muted" ] [ Html.text (tr "noMatch") ] ) ]

                        else
                            []
                       )
                )
            ]
        , Html.p [ A.class "sr-only", A.id helpId ] [ Html.text (tr "help") ]
        , Html.div [ A.class "sr-only", aria "live" "assertive" ] [ Html.text st.announce ]
        , Modal.modal
            { open = openCard /= Nothing
            , title = openCard |> Maybe.map (\c -> c.id ++ ": " ++ Maybe.withDefault "" c.title) |> Maybe.withDefault ""
            , onClose = toMsg CloseDetails
            , large = False
            , closeLabel = I18n.t data.i18n "actions.close"
            , class = ""
            , footer =
                case openCard of
                    Just c ->
                        Html.span [ A.class "board-move-label" ] [ Html.text (tr "moveTo") ]
                            :: (data.columns
                                    |> List.filter (\col -> col.key /= c.status)
                                    |> List.map (\col -> Html.button [ A.type_ "button", A.class "btn btn-outline btn-sm", E.onClick (toMsg (MoveTo col.key)) ] [ Html.text col.label ])
                               )

                    Nothing ->
                        []
            }
            details
        ]

module BoardTest exposing (suite)

import Components.Board as Board exposing (Msg(..), Out(..))
import Components.Board.Model as M exposing (Card, GroupBy(..), IssueType(..), Priority(..))
import Expect
import Html.Attributes
import I18n exposing (I18n)
import Json.Decode as D
import Store.Board as Store
import Store.Language exposing (Language(..))
import Test exposing (Test, describe, test)
import Test.Html.Event as Event
import Test.Html.Query as Q
import Test.Html.Selector as S


texts : Language -> I18n
texts lang =
    let
        json =
            """
            { "common": { "en": { "actions": { "close": "Close" }, "board": {
                "filter": "Filter cards…", "groupBy": "Group by", "group": { "assignee": "Assignee", "epic": "Epic", "priority": "Priority", "none": "None" },
                "collapseAll": "Collapse all", "expandAll": "Expand all", "issues_one": "{{count}} issue", "issues_other": "{{count}} issues",
                "allIssues": "All issues", "unassigned": "Unassigned", "noEpic": "No epic", "noPriority": "No priority", "max": "max {{n}}",
                "overLimit": ", over the limit", "priority": { "highest": "Highest", "high": "High", "medium": "Medium", "low": "Low" },
                "pickedUp": "{{id}} picked up. {{where}}.", "dropped": "{{id}} dropped. {{where}}", "moved": "{{id}} moved. {{where}}",
                "cancelled": "Move cancelled. {{where}}", "position": "{{col}}{{lane}}, position {{n}} of {{total}}" } } } }
            """
    in
    { lang = lang, texts = D.decodeString I18n.decoder json |> Result.withDefault I18n.empty.texts }


card : String -> String -> Maybe String -> String -> Card
card id status assignee title =
    { id = id, status = status, type_ = Task, priority = Nothing, assignee = assignee, epic = Nothing, points = Nothing, labels = [], title = Just title }


cards : List Card
cards =
    [ { id = "K-1", status = "todo", type_ = Story, priority = Just High, assignee = Just "Ada", epic = Nothing, points = Nothing, labels = [], title = Just "First" }
    , card "K-2" "doing" (Just "Ada") "Second"
    , { id = "K-3", status = "doing", type_ = Task, priority = Nothing, assignee = Just "Alan", epic = Just "search", points = Nothing, labels = [], title = Just "Third" }
    ]


data : Board.Data
data =
    { id = "b"
    , columns = [ { key = "todo", label = "To do", limit = Nothing }, { key = "doing", label = "Doing", limit = Just 1 }, { key = "done", label = "Done", limit = Nothing } ]
    , cards = cards
    , groupBy = ByAssignee
    , collapsed = []
    , filter = ""
    , i18n = texts En
    , epicName = identity
    }


{-| Runs board messages like the page does: outputs change the data. -}
run : List Msg -> ( Board.Data, Board.State ) -> ( Board.Data, Board.State )
run msgs start =
    List.foldl
        (\msg ( d, st ) ->
            let
                ( st2, _, out ) =
                    Board.update d msg st
            in
            case out of
                Just (Moved m) ->
                    ( { d | cards = M.applyMove d.groupBy m d.cards }, st2 )

                Just (Restore cs) ->
                    ( { d | cards = cs }, st2 )

                Just (FilterChanged s) ->
                    ( { d | filter = s }, st2 )

                _ ->
                    ( d, st2 )
        )
        start
        msgs


cellOf : String -> Board.Data -> Maybe ( String, String )
cellOf id d =
    List.filter (\c -> c.id == id) d.cards |> List.head |> Maybe.map (\c -> ( c.status, M.laneOf d.groupBy c ))


keys : List String -> List Msg
keys =
    List.map (Key "K-1")


label : String -> S.Selector
label v =
    S.attribute (Html.Attributes.attribute "aria-label" v)


suite : Test
suite =
    describe "Board"
        [ test "lanes are sorted for the language with \"none\" last; priorities highest → low" <|
            \_ ->
                let
                    cs =
                        [ card "A" "todo" (Just "Øyvind") "", card "B" "todo" (Just "Anne") "", card "C" "done" Nothing "", card "D" "done" (Just "Zoe") "" ]
                            |> List.map2 (\p c -> { c | priority = p }) [ Just Low, Just Highest, Just Medium, Nothing ]
                in
                Expect.equal
                    [ M.lanesFor Nb ByAssignee cs, M.lanesFor En ByAssignee cs, M.lanesFor Nb ByPriority cs, M.lanesFor Nb NoGrouping cs ]
                    [ [ "Anne", "Zoe", "Øyvind", "" ], [ "Anne", "Øyvind", "Zoe", "" ], [ "highest", "medium", "low", "" ], [ "" ] ]
        , test "applyMove: to another column and lane, before a card; the none lane clears the field and appends" <|
            \_ ->
                let
                    moved =
                        M.applyMove ByAssignee { id = "K-3", status = "todo", lane = Just "Ada", beforeId = Just "K-1" } cards

                    cleared =
                        M.applyMove ByPriority { id = "K-1", status = "done", lane = Just "", beforeId = Nothing } cards
                in
                Expect.all
                    [ \_ -> Expect.equal ( List.map .id moved, List.filter (\c -> c.id == "K-3") moved |> List.map (\c -> ( c.status, c.assignee )) ) ( [ "K-3", "K-1", "K-2" ], [ ( "todo", Just "Ada" ) ] )
                    , \_ -> Expect.equal ( List.map .id cleared, List.filter (\c -> c.id == "K-1") cleared |> List.map .priority ) ( [ "K-2", "K-3", "K-1" ], [ Nothing ] )
                    ]
                    ()
        , test "store: moves, restores, toggles lanes and regrouping clears collapsed" <|
            \_ ->
                let
                    s0 =
                        Store.init

                    s1 =
                        Store.update (Store.MoveCard { id = "DS-101", status = "done", lane = Nothing, beforeId = Nothing }) s0

                    s2 =
                        Store.update (Store.RestoreCards s0.cards) s1

                    s3 =
                        Store.update (Store.ToggleLane "Ada Lovelace") s2

                    s4 =
                        Store.update (Store.SetGroupBy ByEpic) s3

                    status s =
                        List.filter (\c -> c.id == "DS-101") s.cards |> List.map .status
                in
                Expect.equal [ status s1, status s2, s3.collapsed, s4.collapsed ] [ [ "done" ], [ "todo" ], [ "Ada Lovelace" ], [] ]
        , test "keyboard: Space picks up, arrows move (down within the cell first, then to the next lane), Space drops" <|
            \_ ->
                let
                    ( d1, _ ) =
                        run (keys [ " ", "ArrowRight" ]) ( data, Board.init )

                    ( d2, _ ) =
                        run (keys [ " ", "ArrowRight", "ArrowDown" ]) ( data, Board.init )

                    ( d3, st3 ) =
                        run (keys [ " ", "ArrowRight", "ArrowDown", "ArrowDown", " " ]) ( data, Board.init )
                in
                Expect.equal
                    [ ( cellOf "K-1" d1, "" ), ( cellOf "K-1" d2, "" ), ( cellOf "K-1" d3, st3.announce ) ]
                    [ ( Just ( "doing", "Ada" ), "" ), ( Just ( "doing", "Ada" ), "" ), ( Just ( "doing", "Alan" ), "K-1 dropped. Doing, Alan, position 1 of 2" ) ]
        , test "keyboard: Escape puts the cards back" <|
            \_ ->
                run (keys [ " ", "ArrowRight", "ArrowRight", "Escape" ]) ( data, Board.init )
                    |> Tuple.first
                    |> cellOf "K-1"
                    |> Expect.equal (Just ( "todo", "Ada" ))
        , test "handles only the board keys; Tab only while a card is grabbed (without preventDefault)" <|
            \_ ->
                Expect.equal
                    [ Board.handles Board.init " ", Board.handles Board.init "Tab", Board.handles { grabbed = Just "K-1", snapshot = Nothing, announce = "", open = Nothing, drag = Nothing, over = Nothing } "Tab", Board.handles Board.init "a" ]
                    [ Just True, Nothing, Just False, Nothing ]
        , test "the details dialog moves the open card and closes" <|
            \_ ->
                let
                    ( d, st ) =
                        run [ Open "K-1", MoveTo "done" ] ( data, Board.init )
                in
                Expect.equal ( cellOf "K-1" d, st.open ) ( Just ( "done", "Ada" ), Nothing )
        , test "view: a lane per assignee, the column over its limit, cell labels, lane toggle and card click" <|
            \_ ->
                Board.view identity data Board.init
                    |> Q.fromHtml
                    |> Expect.all
                        [ Q.findAll [ S.tag "section" ] >> Q.count (Expect.equal 2)
                        , Q.findAll [ S.tag "section" ] >> Q.index 0 >> Q.has [ label "Ada" ]
                        , Q.findAll [ S.tag "section" ] >> Q.index 1 >> Q.has [ label "Alan" ]
                        , Q.find [ S.class "is-over-limit" ] >> Q.has [ S.text "Doing", S.text " / max 1" ]
                        , Q.find [ S.attribute (Html.Attributes.attribute "data-id" "K-1") ] >> Q.has [ S.classes [ "board-card" ], S.attribute (Html.Attributes.tabindex 0) ]
                        , Q.find [ label "Ada, To do" ] >> Q.has [ S.text "First" ]
                        , Q.findAll [ S.class "board-lane-head" ] >> Q.first >> Q.find [ S.tag "button" ] >> Event.simulate Event.click >> Event.expect (ToggleLane "Ada")
                        , Q.find [ S.attribute (Html.Attributes.attribute "data-id" "K-2") ] >> Event.simulate Event.click >> Event.expect (Open "K-2")
                        ]
        , test "view: collapsed lane, filter and the issue count" <|
            \_ ->
                Board.view identity { data | collapsed = [ "Ada" ], filter = "third" } Board.init
                    |> Q.fromHtml
                    |> Expect.all
                        [ Q.findAll [ S.class "board-card" ] >> Q.count (Expect.equal 1)
                        , Q.find [ S.class "board-toolbar" ] >> Q.find [ S.class "badge" ] >> Q.has [ S.text "1 issue" ]
                        , Q.findAll [ S.tag "section" ] >> Q.count (Expect.equal 1)
                        ]
        , test "view: a collapsed lane has aria-expanded=false and a hidden row" <|
            \_ ->
                Board.view identity { data | collapsed = [ "Ada" ] } Board.init
                    |> Q.fromHtml
                    |> Q.findAll [ S.class "board-lane-head" ]
                    |> Q.first
                    |> Q.find [ S.tag "button" ]
                    |> Q.has [ S.attribute (Html.Attributes.attribute "aria-expanded" "false") ]
        ]

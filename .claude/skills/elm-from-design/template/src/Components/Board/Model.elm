module Components.Board.Model exposing
    ( Card, Column, GroupBy(..), IssueType(..), Move, Priority(..)
    , applyMove, groupByFromString, groupByToString, laneOf, lanesFor, priorities, priorityFromString, priorityToString, typeToString
    )

{-| Board model: types and pure helpers, shared by the Board component (`Components.Board`) and the board store
(`Store.Board`).
-}

import Intl
import Store.Language exposing (Language)


type IssueType
    = Story
    | Bug
    | Task


type Priority
    = Highest
    | High
    | Medium
    | Low


type GroupBy
    = ByAssignee
    | ByEpic
    | ByPriority
    | NoGrouping


{-| `title` Nothing = the page supplies it (the demo takes titles from the page's language files). -}
type alias Card =
    { id : String
    , status : String
    , type_ : IssueType
    , priority : Maybe Priority
    , assignee : Maybe String
    , epic : Maybe String
    , points : Maybe Int
    , labels : List String
    , title : Maybe String
    }


type alias Column =
    { key : String, label : String, limit : Maybe Int }


{-| Move a card to a column (`status`) and lane (changes the grouped field), before another card or last. -}
type alias Move =
    { id : String, status : String, lane : Maybe String, beforeId : Maybe String }


priorities : List Priority
priorities =
    [ Highest, High, Medium, Low ]


priorityToString : Priority -> String
priorityToString p =
    case p of
        Highest ->
            "highest"

        High ->
            "high"

        Medium ->
            "medium"

        Low ->
            "low"


priorityFromString : String -> Maybe Priority
priorityFromString s =
    List.filter (\p -> priorityToString p == s) priorities |> List.head


typeToString : IssueType -> String
typeToString t =
    case t of
        Story ->
            "story"

        Bug ->
            "bug"

        Task ->
            "task"


groupByToString : GroupBy -> String
groupByToString g =
    case g of
        ByAssignee ->
            "assignee"

        ByEpic ->
            "epic"

        ByPriority ->
            "priority"

        NoGrouping ->
            ""


groupByFromString : String -> GroupBy
groupByFromString s =
    case s of
        "assignee" ->
            ByAssignee

        "epic" ->
            ByEpic

        "priority" ->
            ByPriority

        _ ->
            NoGrouping


{-| The value a card has for the grouped field ("" = none: Unassigned, No epic, ...). -}
laneOf : GroupBy -> Card -> String
laneOf groupBy c =
    case groupBy of
        ByAssignee ->
            Maybe.withDefault "" c.assignee

        ByEpic ->
            Maybe.withDefault "" c.epic

        ByPriority ->
            c.priority |> Maybe.map priorityToString |> Maybe.withDefault ""

        NoGrouping ->
            ""


{-| Lane values in display order: priorities highest → low, otherwise sorted for the language (nb/nn: Æ Ø Å after Z),
"none" last.
-}
lanesFor : Language -> GroupBy -> List Card -> List String
lanesFor lang groupBy cards =
    let
        vals =
            List.foldl (\c acc -> if List.member (laneOf groupBy c) acc then acc else acc ++ [ laneOf groupBy c ]) [] cards

        rank v =
            priorityFromString v |> Maybe.andThen (\p -> indexOf p priorities) |> Maybe.withDefault 9
    in
    if groupBy == ByPriority then
        List.sortBy rank vals

    else
        List.sortWith
            (\a b ->
                case ( a == "", b == "" ) of
                    ( True, False ) ->
                        GT

                    ( False, True ) ->
                        LT

                    _ ->
                        Intl.compare lang a b
            )
            vals


indexOf : a -> List a -> Maybe Int
indexOf x list =
    List.indexedMap Tuple.pair list |> List.filter (\( _, y ) -> y == x) |> List.head |> Maybe.map Tuple.first


nonEmpty : String -> Maybe String
nonEmpty s =
    if s == "" then
        Nothing

    else
        Just s


{-| Moves a card to a column and lane (changing the grouped field), before another card or last. -}
applyMove : GroupBy -> Move -> List Card -> List Card
applyMove groupBy m cards =
    case List.filter (\c -> c.id == m.id) cards |> List.head of
        Nothing ->
            cards

        Just c0 ->
            let
                rest =
                    List.filter (\x -> x.id /= m.id) cards

                c1 =
                    { c0 | status = m.status }

                c =
                    case m.lane of
                        Just lane ->
                            if laneOf groupBy c1 == lane then
                                c1

                            else
                                case groupBy of
                                    ByAssignee ->
                                        { c1 | assignee = nonEmpty lane }

                                    ByEpic ->
                                        { c1 | epic = nonEmpty lane }

                                    ByPriority ->
                                        { c1 | priority = priorityFromString lane }

                                    NoGrouping ->
                                        c1

                        Nothing ->
                            c1
            in
            case m.beforeId |> Maybe.andThen (\b -> indexOf b (List.map .id rest)) of
                Just j ->
                    List.take j rest ++ c :: List.drop j rest

                Nothing ->
                    rest ++ [ c ]

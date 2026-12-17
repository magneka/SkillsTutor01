module Pages.Board exposing (Model, Msg, init, update, view)

{-| Task board with swimlanes. The cards, grouping, collapsed lanes and filter live in Store.Board (so moves are kept
when you leave the page); the board's UI state (grabbed card, open card, drag) is page-local.
-}

import Components.Board as Board
import Components.Board.Model exposing (Column)
import Effect exposing (Effect)
import Html exposing (Html)
import I18n
import Pages.Section exposing (demo, pageShell)
import Shared exposing (Shared)
import Store.Board as Store


type alias Model =
    { board : Board.State }


init : Model
init =
    { board = Board.init }


type Msg
    = BoardMsg Board.Msg


{-| Columns, card titles and epic names are translated here (page texts), so the demo follows the language. -}
data : Shared -> Board.Data
data shared =
    let
        tr =
            I18n.page "board" shared.i18n

        col key limit =
            Column key (tr.t ("col." ++ key)) limit

        epicName e =
            let
                text =
                    tr.t ("epics." ++ e)
            in
            if text == "board:epics." ++ e then
                e

            else
                text
    in
    { id = "board"
    , columns = [ col "todo" Nothing, col "progress" (Just 3), col "review" (Just 3), col "done" Nothing ]
    , cards = List.map (\c -> { c | title = Just (c.title |> Maybe.withDefault (tr.t ("cards." ++ c.id))) }) shared.board.cards
    , groupBy = shared.board.groupBy
    , collapsed = shared.board.collapsed
    , filter = shared.board.filter
    , i18n = shared.i18n
    , epicName = epicName
    }


update : Shared -> Msg -> Model -> ( Model, Effect Msg )
update shared msg model =
    case msg of
        BoardMsg m ->
            let
                ( board, cmd, out ) =
                    Board.update (data shared) m model.board

                store =
                    case out of
                        Just (Board.Moved mv) ->
                            Effect.Board (Store.MoveCard mv)

                        Just (Board.Restore cards) ->
                            -- titles come from the texts, not the store
                            Effect.Board (Store.RestoreCards (List.map (\c -> { c | title = Nothing }) cards))

                        Just (Board.GroupByChanged g) ->
                            Effect.Board (Store.SetGroupBy g)

                        Just (Board.LaneToggled v) ->
                            Effect.Board (Store.ToggleLane v)

                        Just (Board.CollapseLanes lanes) ->
                            Effect.Board (Store.SetCollapsed lanes)

                        Just (Board.FilterChanged s) ->
                            Effect.Board (Store.SetFilter s)

                        Nothing ->
                            Effect.none
            in
            ( { model | board = board }, Effect.batch [ store, Effect.Cmd (Cmd.map BoardMsg cmd) ] )


view : Shared -> Model -> Html Msg
view shared model =
    let
        tr =
            I18n.page "board" shared.i18n
    in
    pageShell (tr.t "title")
        (Just (tr.t "intro"))
        [ Html.p [] [ Html.text (tr.t "keyboard") ]
        , demo Nothing [ Board.view BoardMsg (data shared) model.board ]
        ]

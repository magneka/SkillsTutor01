module Store.Board exposing (Model, Msg(..), demoCards, init, update)

{-| The board slice: cards (in display order), how lanes are grouped, which lanes are collapsed, and the filter.
It lives in Main's model, so moves are kept when you leave the board page.
-}

import Components.Board.Model as M exposing (Card, GroupBy(..), IssueType(..), Move, Priority(..))


type alias Model =
    { cards : List Card
    , groupBy : GroupBy
    , collapsed : List String
    , filter : String
    }


init : Model
init =
    { cards = demoCards, groupBy = ByAssignee, collapsed = [], filter = "" }


type Msg
    = MoveCard Move
    | RestoreCards (List Card) -- put the cards back (Esc while moving with the keyboard)
    | SetGroupBy GroupBy
    | ToggleLane String
    | SetCollapsed (List String)
    | SetFilter String


update : Msg -> Model -> Model
update msg model =
    case msg of
        MoveCard m ->
            { model | cards = M.applyMove model.groupBy m model.cards }

        RestoreCards cards ->
            { model | cards = cards }

        SetGroupBy g ->
            { model | groupBy = g, collapsed = [] }

        ToggleLane v ->
            { model
                | collapsed =
                    if List.member v model.collapsed then
                        List.filter ((/=) v) model.collapsed

                    else
                        model.collapsed ++ [ v ]
            }

        SetCollapsed lanes ->
            { model | collapsed = lanes }

        SetFilter s ->
            { model | filter = s }


{-| Demo issues. Titles come from the page's language files (Pages/Board/*.json → cards.<id>), epics are keys
(epics.<key>).
-}
demoCards : List Card
demoCards =
    let
        card id status type_ priority assignee epic points labels =
            { id = id, status = status, type_ = type_, priority = Just priority, assignee = assignee, epic = epic, points = Just points, labels = labels, title = Nothing }
    in
    [ card "DS-101" "todo" Story High (Just "Ada Lovelace") (Just "checkout") 5 [ "ux" ]
    , card "DS-102" "progress" Bug Highest (Just "Ada Lovelace") (Just "checkout") 3 []
    , card "DS-103" "review" Task Medium (Just "Ada Lovelace") (Just "checkout") 2 []
    , card "DS-104" "progress" Story Medium (Just "Alan Turing") (Just "onboarding") 3 [ "email" ]
    , card "DS-105" "todo" Bug High (Just "Alan Turing") (Just "onboarding") 1 []
    , card "DS-106" "done" Story Low (Just "Alan Turing") (Just "onboarding") 8 []
    , card "DS-107" "progress" Story High (Just "Grace Hopper") (Just "search") 5 [ "i18n" ]
    , card "DS-108" "progress" Task Medium (Just "Grace Hopper") (Just "search") 3 []
    , card "DS-109" "done" Bug Medium (Just "Grace Hopper") (Just "search") 1 []
    , card "DS-110" "todo" Task Low Nothing Nothing 2 [ "tech debt" ]
    , card "DS-111" "todo" Story Medium Nothing (Just "search") 5 []
    , card "DS-112" "review" Task High (Just "Margaret Hamilton") (Just "checkout") 3 [ "a11y" ]
    ]

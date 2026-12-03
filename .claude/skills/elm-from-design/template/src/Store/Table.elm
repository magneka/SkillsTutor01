module Store.Table exposing (Dir(..), Model, Msg(..), Outcome(..), SortKey(..), Status(..), View, filterSort, init, pageList, sortKeyName, update, view)

{-| The table slice: rows, loading status, search, department filter, sort and paging. Filtering and sorting happen
here (in `update`, only when search, department, sort, rows or language change). The result is kept as row indices
(`visible`), and `view` slices one page. Sort keys and the search text per row are computed once per language.
-}

import Array exposing (Array)
import Intl
import Process
import Store.DemoData as DemoData exposing (Person)
import Store.Language exposing (Language)
import Task


type Status
    = Idle
    | Loading
    | Succeeded
    | Failed String


type SortKey
    = Id
    | Name
    | City
    | Department
    | Salary
    | Started
    | Active


type Dir
    = Asc
    | Desc


type alias Indexed =
    { hay : String, name : List Int, city : List Int, department : List Int }


type alias Model =
    { rows : Array Person
    , index : Array Indexed
    , visible : Array Int
    , status : Status
    , search : String
    , department : String
    , sort : Maybe ( SortKey, Dir )
    , page : Int
    , pageSize : Int
    , lang : Language
    }


init : Language -> Int -> Model
init lang pageSize =
    { rows = Array.empty, index = Array.empty, visible = Array.empty, status = Idle, search = "", department = "", sort = Nothing, page = 1, pageSize = pageSize, lang = lang }


type Msg
    = Fetch { count : Int, fail : Bool }
    | Fetched { count : Int, fail : Bool }
    | SetSearch String
    | SetDepartment String
    | ToggleSort SortKey
    | SetPage Int
    | SetPageSize Int
    | SetLanguage Language


{-| What the page should tell the user about (as a toast). -}
type Outcome
    = Loaded Int
    | LoadFailed String


update : Msg -> Model -> ( Model, Cmd Msg, Maybe Outcome )
update msg model =
    case msg of
        Fetch req ->
            -- simulated API call: resolves after a short delay, or fails on request
            ( { model | status = Loading }, Process.sleep 700 |> Task.perform (\_ -> Fetched req), Nothing )

        Fetched { count, fail } ->
            if fail then
                ( { model | status = Failed "HTTP 503" }, Cmd.none, Just (LoadFailed "HTTP 503") )

            else
                let
                    rows =
                        Array.fromList (DemoData.generate count 42)
                in
                ( refresh (reindex { model | rows = rows, status = Succeeded, page = 1 }), Cmd.none, Just (Loaded count) )

        SetSearch s ->
            ( refresh { model | search = s, page = 1 }, Cmd.none, Nothing )

        SetDepartment d ->
            ( refresh { model | department = d, page = 1 }, Cmd.none, Nothing )

        ToggleSort key ->
            let
                sort =
                    case model.sort of
                        Just ( k, Asc ) ->
                            if k == key then
                                ( key, Desc )

                            else
                                ( key, Asc )

                        _ ->
                            ( key, Asc )
            in
            ( refresh { model | sort = Just sort, page = 1 }, Cmd.none, Nothing )

        SetPage p ->
            ( { model | page = p }, Cmd.none, Nothing )

        SetPageSize n ->
            ( { model | pageSize = n, page = 1 }, Cmd.none, Nothing )

        SetLanguage lang ->
            if lang == model.lang then
                ( model, Cmd.none, Nothing )

            else
                ( refresh (reindex { model | lang = lang }), Cmd.none, Nothing )


{-| Search text and collation keys per row, for the current language. -}
reindex : Model -> Model
reindex model =
    let
        l =
            model.lang

        one p =
            { hay =
                String.toLower
                    (String.join "\u{0000}" [ p.name, p.city, p.department, String.fromInt p.id, Intl.fixed l 2 p.salary, Intl.dateNumeric l p.started ])
            , name = Intl.collationKey l p.name
            , city = Intl.collationKey l p.city
            , department = Intl.collationKey l p.department
            }
    in
    { model | index = Array.map one model.rows }


refresh : Model -> Model
refresh model =
    { model | visible = Array.fromList (filterSort model) }


{-| Indices of the rows that match search + department, in sort order. -}
filterSort : Model -> List Int
filterSort model =
    let
        term =
            String.toLower (String.trim model.search)

        keep i =
            case ( Array.get i model.rows, Array.get i model.index ) of
                ( Just p, Just ix ) ->
                    (model.department == "" || p.department == model.department)
                        && (term == "" || String.contains term ix.hay)

                _ ->
                    False

        matching =
            List.filter keep (List.range 0 (Array.length model.rows - 1))
    in
    case model.sort of
        Nothing ->
            matching

        Just ( key, dir ) ->
            let
                cmp a b =
                    case ( ( Array.get a model.rows, Array.get a model.index ), ( Array.get b model.rows, Array.get b model.index ) ) of
                        ( ( Just p, Just x ), ( Just q, Just y ) ) ->
                            case key of
                                Id ->
                                    compare p.id q.id

                                Name ->
                                    compare x.name y.name

                                City ->
                                    compare x.city y.city

                                Department ->
                                    compare x.department y.department

                                Salary ->
                                    compare p.salary q.salary

                                Started ->
                                    compare p.started q.started

                                Active ->
                                    compare (boolInt p.active) (boolInt q.active)

                        _ ->
                            EQ

                directed a b =
                    if dir == Asc then
                        cmp a b

                    else
                        cmp b a
            in
            List.sortWith directed matching


boolInt : Bool -> Int
boolInt b =
    if b then
        1

    else
        0


type alias View =
    { rows : List Person, total : Int, page : Int, pageCount : Int }


{-| The current page of visible rows (page is clamped to the page count). -}
view : Model -> View
view model =
    let
        total =
            Array.length model.visible

        pageCount =
            max 1 ((total + model.pageSize - 1) // model.pageSize)

        page =
            clamp 1 pageCount model.page

        ids =
            Array.slice ((page - 1) * model.pageSize) (page * model.pageSize) model.visible |> Array.toList
    in
    { rows = List.filterMap (\i -> Array.get i model.rows) ids, total = total, page = page, pageCount = pageCount }


sortKeyName : SortKey -> String
sortKeyName key =
    case key of
        Id ->
            "id"

        Name ->
            "name"

        City ->
            "city"

        Department ->
            "department"

        Salary ->
            "salary"

        Started ->
            "started"

        Active ->
            "active"


{-| Page numbers with gaps (Nothing = "…"), so 1000+ pages stay usable: 1 … 4 5 [6] 7 8 … 1000 -}
pageList : Int -> Int -> List (Maybe Int)
pageList page count =
    let
        pages =
            [ 1, count, page - 2, page - 1, page, page + 1, page + 2 ]
                |> List.filter (\p -> p >= 1 && p <= count)
                |> List.sort
                |> dedupe
    in
    List.foldl
        (\p ( prev, acc ) ->
            case prev of
                Just q ->
                    if p - q > 1 then
                        ( Just p, Just p :: Nothing :: acc )

                    else
                        ( Just p, Just p :: acc )

                Nothing ->
                    ( Just p, Just p :: acc )
        )
        ( Nothing, [] )
        pages
        |> Tuple.second
        |> List.reverse


dedupe : List Int -> List Int
dedupe list =
    case list of
        a :: b :: rest ->
            if a == b then
                dedupe (b :: rest)

            else
                a :: dedupe (b :: rest)

        _ ->
            list

module Components.Grid exposing (ColOption, RowOption, auto, col, colClasses, container, containerFluid, equal, g, gx, gy, lg, md, offset, row, rowClass, sm, span, xl, xs, xxl)

{-| Bootstrap-compatible grid: `row [ g 4 ] [ col [ xs 12, md 6, lg 4 ] [ … ] ]`.
-}

import Html exposing (Html)
import Html.Attributes as A


container : List (Html.Attribute msg) -> List (Html msg) -> Html msg
container attrs =
    Html.div (A.class "container-xl" :: attrs)


containerFluid : List (Html.Attribute msg) -> List (Html msg) -> Html msg
containerFluid attrs =
    Html.div (A.class "container-fluid" :: attrs)


type RowOption
    = RowClass String


g : Int -> RowOption
g n =
    RowClass ("g-" ++ String.fromInt n)


gx : Int -> RowOption
gx n =
    RowClass ("gx-" ++ String.fromInt n)


gy : Int -> RowOption
gy n =
    RowClass ("gy-" ++ String.fromInt n)


rowClass : String -> RowOption
rowClass =
    RowClass


row : List RowOption -> List (Html msg) -> Html msg
row options =
    Html.div [ A.class (String.join " " ("row" :: List.map (\(RowClass c) -> c) options)) ]


type ColOption
    = ColClass String


infix : String -> String
infix bp =
    if bp == "xs" then
        ""

    else
        "-" ++ bp


{-| Span `n` of 12 columns from breakpoint `bp` ("xs", "sm", "md", "lg", "xl", "xxl"). -}
span : String -> Int -> ColOption
span bp n =
    ColClass ("col" ++ infix bp ++ "-" ++ String.fromInt n)


xs : Int -> ColOption
xs =
    span "xs"


sm : Int -> ColOption
sm =
    span "sm"


md : Int -> ColOption
md =
    span "md"


lg : Int -> ColOption
lg =
    span "lg"


xl : Int -> ColOption
xl =
    span "xl"


xxl : Int -> ColOption
xxl =
    span "xxl"


{-| Width of the content (.col-auto, .col-md-auto). -}
auto : String -> ColOption
auto bp =
    ColClass ("col" ++ infix bp ++ "-auto")


{-| Equal-width column (.col, .col-md). -}
equal : String -> ColOption
equal bp =
    ColClass ("col" ++ infix bp)


offset : String -> Int -> ColOption
offset bp n =
    ColClass ("offset" ++ infix bp ++ "-" ++ String.fromInt n)


colClasses : List ColOption -> String
colClasses options =
    case options of
        [] ->
            "col"

        _ ->
            String.join " " (List.map (\(ColClass c) -> c) options)


col : List ColOption -> List (Html msg) -> Html msg
col options =
    Html.div [ A.class (colClasses options) ]

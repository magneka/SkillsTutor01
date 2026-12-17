module Components.Icon exposing (Icon(..), all, name, view, viewWith)

{-| Line icons (24×24, stroke = currentColor), styled by the design system's `.icon` class.
-}

import Html exposing (Html)
import Html.Attributes
import Svg exposing (Svg)
import Svg.Attributes as S


type Icon
    = Search
    | Menu
    | Chevron
    | Chevrons
    | X
    | Check
    | Info
    | Alert
    | Plus
    | Trash
    | Edit
    | Download
    | User
    | Heart
    | Star
    | Arrow
    | Bell
    | Image
    | Copy
    | External
    | Chart
    | Mail
    | Sort
    | Globe
    | Bookmark
    | Bug
    | Equal


all : List Icon
all =
    [ Search, Menu, Chevron, Chevrons, X, Check, Info, Alert, Plus, Trash, Edit, Download, User, Heart, Star, Arrow, Bell, Image, Copy, External, Chart, Mail, Sort, Globe, Bookmark, Bug, Equal ]


name : Icon -> String
name icon =
    case icon of
        Search ->
            "search"

        Menu ->
            "menu"

        Chevron ->
            "chevron"

        Chevrons ->
            "chevrons"

        X ->
            "x"

        Check ->
            "check"

        Info ->
            "info"

        Alert ->
            "alert"

        Plus ->
            "plus"

        Trash ->
            "trash"

        Edit ->
            "edit"

        Download ->
            "download"

        User ->
            "user"

        Heart ->
            "heart"

        Star ->
            "star"

        Arrow ->
            "arrow"

        Bell ->
            "bell"

        Image ->
            "image"

        Copy ->
            "copy"

        External ->
            "external"

        Chart ->
            "chart"

        Mail ->
            "mail"

        Sort ->
            "sort"

        Globe ->
            "globe"

        Bookmark ->
            "bookmark"

        Bug ->
            "bug"

        Equal ->
            "equal"


p : String -> Svg msg
p d =
    Svg.path [ S.d d ] []


circle : String -> String -> String -> Svg msg
circle cx cy r =
    Svg.circle [ S.cx cx, S.cy cy, S.r r ] []


rect : String -> String -> String -> String -> Svg msg
rect x y w h =
    Svg.rect [ S.x x, S.y y, S.width w, S.height h, S.rx "2" ] []


shapes : Icon -> List (Svg msg)
shapes icon =
    case icon of
        Search ->
            [ circle "11" "11" "8", p "m21 21-4.35-4.35" ]

        Menu ->
            [ p "M3 6h18M3 12h18M3 18h18" ]

        Chevron ->
            [ p "m6 9 6 6 6-6" ]

        Chevrons ->
            [ p "m7 6 5 5 5-5M7 13l5 5 5-5" ]

        X ->
            [ p "M18 6 6 18M6 6l12 12" ]

        Check ->
            [ p "M20 6 9 17l-5-5" ]

        Info ->
            [ circle "12" "12" "10", p "M12 16v-4M12 8h.01" ]

        Alert ->
            [ p "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z", p "M12 9v4M12 17h.01" ]

        Plus ->
            [ p "M12 5v14M5 12h14" ]

        Trash ->
            [ p "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" ]

        Edit ->
            [ p "M12 20h9", p "M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" ]

        Download ->
            [ p "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" ]

        User ->
            [ circle "12" "7" "4", p "M20 21a8 8 0 0 0-16 0" ]

        Heart ->
            [ p "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" ]

        Star ->
            [ p "m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" ]

        Arrow ->
            [ p "M5 12h14M12 5l7 7-7 7" ]

        Bell ->
            [ p "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9", p "M13.73 21a2 2 0 0 1-3.46 0" ]

        Image ->
            [ rect "3" "3" "18" "18", circle "8.5" "8.5" "1.5", p "m21 15-5-5L5 21" ]

        Copy ->
            [ rect "9" "9" "13" "13", p "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" ]

        External ->
            [ p "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" ]

        Chart ->
            [ p "M18 20V10M12 20V4M6 20v-6" ]

        Mail ->
            [ rect "2" "4" "20" "16", p "m22 6-10 7L2 6" ]

        Sort ->
            [ p "m7 9 5-5 5 5", Svg.path [ S.d "m7 15 5 5 5-5", S.opacity ".35" ] [] ]

        Globe ->
            [ circle "12" "12" "10", p "M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" ]

        Bookmark ->
            [ p "M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" ]

        Bug ->
            [ circle "12" "12" "5" ]

        Equal ->
            [ p "M5 9h14M5 15h14" ]


{-| Decorative icon (hidden from screen readers). -}
view : Icon -> Html msg
view icon =
    viewWith { label = Nothing, style = Nothing } icon


{-| `label` makes it a labelled image; `style` is an inline style string. -}
viewWith : { label : Maybe String, style : Maybe String } -> Icon -> Html msg
viewWith opts icon =
    Svg.svg
        ([ S.class ("icon i-" ++ name icon), S.viewBox "0 0 24 24" ]
            ++ (case opts.label of
                    Just l ->
                        [ Html.Attributes.attribute "role" "img", Html.Attributes.attribute "aria-label" l ]

                    Nothing ->
                        [ Html.Attributes.attribute "aria-hidden" "true" ]
               )
            ++ (opts.style |> Maybe.map (\s -> [ S.style s ]) |> Maybe.withDefault [])
        )
        (shapes icon)

module Components.Spinner exposing (Color(..), Option, Size(..), color, dots, label, overlay, size, spinner)

{-| Spinners (ring or dots) and the full-page loading overlay.
-}

import Components.Util exposing (aria, cx, role)
import Html exposing (Html)
import Html.Attributes as A


type Size
    = Sm
    | Md
    | Lg


type Color
    = Primary
    | Accent
    | Secondary


type alias Config =
    { size : Size, color : Color, dots : Bool, label : String }


type alias Option =
    Config -> Config


size : Size -> Option
size s c =
    { c | size = s }


color : Color -> Option
color x c =
    { c | color = x }


dots : Option
dots c =
    { c | dots = True }


label : String -> Option
label s c =
    { c | label = s }


spinner : List Option -> Html msg
spinner options =
    let
        c =
            List.foldl (<|) { size = Md, color = Primary, dots = False, label = "Loading" } options
    in
    if c.dots then
        Html.span [ A.class "dots", role "status", aria "label" c.label ] [ Html.i [] [], Html.i [] [], Html.i [] [] ]

    else
        Html.span
            [ cx
                [ "spinner"
                , case c.size of
                    Sm ->
                        "spinner-sm"

                    Md ->
                        ""

                    Lg ->
                        "spinner-lg"
                , case c.color of
                    Primary ->
                        ""

                    Accent ->
                        "spinner-accent"

                    Secondary ->
                        "spinner-secondary"
                ]
            , role "status"
            , aria "label" c.label
            ]
            []


{-| Full-page overlay; Main makes the page `inert` while it shows. -}
overlay : Maybe String -> Html msg
overlay text =
    Html.div
        [ cx [ "overlay", if text /= Nothing then "show" else "" ]
        , role "alert"
        , aria "live" "assertive"
        , aria "hidden" (if text == Nothing then "true" else "false")
        ]
        (case text of
            Just t ->
                [ spinner [ size Lg, label t ], Html.span [ A.class "overlay-text" ] [ Html.text t ] ]

            Nothing ->
                []
        )

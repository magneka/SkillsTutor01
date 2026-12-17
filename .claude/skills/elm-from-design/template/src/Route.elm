module Route exposing (Route(..), all, fromUrl, href, toPath)

{-| One route per component family. Unknown paths show the home page.
-}

import Html
import Html.Attributes
import Url exposing (Url)
import Url.Parser as P exposing ((</>))


type Route
    = Home
    | Colors
    | Typography
    | Grid
    | Buttons
    | Tabs
    | Forms
    | Table
    | Board
    | Modals
    | Spinner
    | Panels
    | Media
    | Dashboard
    | HeaderFooter


all : List Route
all =
    [ Home, Colors, Typography, Grid, Buttons, Tabs, Forms, Table, Board, Modals, Spinner, Panels, Media, Dashboard, HeaderFooter ]


toPath : Route -> String
toPath route =
    case route of
        Home ->
            "/"

        Colors ->
            "/colors"

        Typography ->
            "/typography"

        Grid ->
            "/grid"

        Buttons ->
            "/buttons"

        Tabs ->
            "/tabs"

        Forms ->
            "/forms"

        Table ->
            "/table"

        Board ->
            "/board"

        Modals ->
            "/modals"

        Spinner ->
            "/spinner"

        Panels ->
            "/panels"

        Media ->
            "/media"

        Dashboard ->
            "/dashboard"

        HeaderFooter ->
            "/header-footer"


{-| `base` is Vite's base URL ("/" or "/sub/"). -}
fromUrl : String -> Url -> Route
fromUrl base url =
    let
        prefix =
            String.dropRight 1 base

        path =
            if prefix /= "" && String.startsWith prefix url.path then
                String.dropLeft (String.length prefix) url.path

            else
                url.path

        parser =
            P.oneOf (List.map (\r -> P.map r (segments r)) all)

        segments r =
            case String.split "/" (toPath r) |> List.filter ((/=) "") of
                [ s ] ->
                    P.s s

                _ ->
                    P.top
    in
    P.parse parser { url | path = path } |> Maybe.withDefault Home


href : String -> Route -> Html.Attribute msg
href base route =
    Html.Attributes.href (String.dropRight 1 base ++ toPath route)

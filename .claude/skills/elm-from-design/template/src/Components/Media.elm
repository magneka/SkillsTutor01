module Components.Media exposing (MenuItem, Variant(..), art, contextMenu, lightbox, mediaCard, menuItemId)

{-| Images with caption, hover zoom, click-to-open (lightbox) and a context menu (right click, ContextMenu key or
Shift+F10), plus on-brand placeholder art.
-}

import Components.Icon as Icon exposing (Icon)
import Components.Util exposing (aria, cx, maybeAttr, role, styleVar)
import Dict exposing (Dict)
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import Json.Decode as D
import Url


type Variant
    = Default
    | Framed
    | Overlay
    | Rounded


{-| `onMenu`: Just (x, y) for a right click (viewport pixels), Nothing for the keyboard (place it at the card). -}
mediaCard :
    { id : String, src : String, alt : String, title : String, caption : String, ratio : Maybe String, variant : Variant, openLabel : String, onOpen : msg, onMenu : Maybe ( Float, Float ) -> msg }
    -> Html msg
mediaCard cfg =
    let
        variantClass =
            case cfg.variant of
                Default ->
                    ""

                Framed ->
                    "media-framed"

                Overlay ->
                    "media-overlay"

                Rounded ->
                    "media-rounded"

        onContext =
            E.preventDefaultOn "contextmenu"
                (D.map2 (\x y -> ( cfg.onMenu (Just ( x, y )), True )) (D.field "clientX" D.float) (D.field "clientY" D.float))

        onKey =
            E.preventDefaultOn "keydown"
                (D.map2 Tuple.pair (D.field "key" D.string) (D.field "shiftKey" D.bool)
                    |> D.andThen
                        (\( key, shift ) ->
                            if key == "ContextMenu" || (shift && key == "F10") then
                                D.succeed ( cfg.onMenu Nothing, True )

                            else
                                D.fail "other key"
                        )
                )
    in
    Html.figure [ cx [ "media-card", variantClass ], maybeAttr (styleVar "--ar") cfg.ratio ]
        [ Html.button [ A.type_ "button", A.class "media-frame", A.id cfg.id, aria "label" (cfg.openLabel ++ ": " ++ cfg.title), E.onClick cfg.onOpen, onContext, onKey ]
            [ Html.img [ A.src cfg.src, A.alt cfg.alt ] [] ]
        , Html.figcaption [] [ Html.b [] [ Html.text cfg.title ], Html.text cfg.caption ]
        ]


lightbox :
    { images : List { src : String, alt : String, title : String }, index : Maybe Int, onIndex : Int -> msg, onClose : msg, labels : { previous : String, next : String, close : String, viewer : String } }
    -> Html msg
lightbox cfg =
    let
        n =
            List.length cfg.images

        go step =
            cfg.onIndex (modBy (max 1 n) (Maybe.withDefault 0 cfg.index + step))

        current =
            cfg.index |> Maybe.andThen (\i -> List.drop i cfg.images |> List.head)
    in
    Html.node "dialog"
        [ A.class "modal lightbox"
        , A.attribute "data-open" (if cfg.index /= Nothing then "true" else "false")
        , aria "label" cfg.labels.viewer
        , E.preventDefaultOn "cancel" (D.succeed ( cfg.onClose, True ))
        , E.on "keydown"
            (D.field "key" D.string
                |> D.andThen
                    (\k ->
                        if k == "ArrowLeft" then
                            D.succeed (go -1)

                        else if k == "ArrowRight" then
                            D.succeed (go 1)

                        else
                            D.fail "other key"
                    )
            )
        , E.on "click" (D.at [ "target", "nodeName" ] D.string |> D.andThen (\nn -> if nn == "DIALOG" then D.succeed cfg.onClose else D.fail "inside"))
        ]
        ((case current of
            Just img ->
                [ Html.img [ A.src img.src, A.alt img.alt ] [], Html.p [] [ Html.text img.title ] ]

            Nothing ->
                []
         )
            ++ [ Html.button [ A.type_ "button", A.class "lb-btn lb-prev", aria "label" cfg.labels.previous, E.onClick (go -1) ] [ Icon.viewWith { label = Nothing, style = Just "transform:rotate(180deg)" } Icon.Arrow ]
               , Html.button [ A.type_ "button", A.class "lb-btn lb-next", aria "label" cfg.labels.next, E.onClick (go 1) ] [ Icon.view Icon.Arrow ]
               , Html.button [ A.type_ "button", A.class "lb-btn lb-close", aria "label" cfg.labels.close, E.onClick cfg.onClose ] [ Icon.view Icon.X ]
               ]
        )


type alias MenuItem =
    { id : String, label : String, icon : Icon }


menuItemId : Int -> String
menuItemId i =
    "ctx-menu-" ++ String.fromInt i


{-| Positioned menu (`at` = left/top in viewport pixels) with arrow-key navigation. The page closes it on Escape
or an outside click (see Pages.Media subscriptions).
-}
contextMenu : { at : Maybe ( Float, Float ), items : List MenuItem, label : String, onSelect : String -> msg, onArrow : Int -> msg } -> Html msg
contextMenu cfg =
    case cfg.at of
        Nothing ->
            Html.text ""

        Just ( x, y ) ->
            Html.ul
                [ A.class "ctx-menu"
                , A.id "ctx-menu"
                , role "menu"
                , aria "label" cfg.label
                , A.style "left" (String.fromFloat x ++ "px")
                , A.style "top" (String.fromFloat y ++ "px")
                , E.preventDefaultOn "keydown"
                    (D.field "key" D.string
                        |> D.andThen
                            (\k ->
                                if k == "ArrowDown" then
                                    D.succeed ( cfg.onArrow 1, True )

                                else if k == "ArrowUp" then
                                    D.succeed ( cfg.onArrow -1, True )

                                else
                                    D.fail "other key"
                            )
                    )
                ]
                (List.indexedMap
                    (\i item ->
                        Html.li [ role "none" ]
                            [ Html.button [ A.type_ "button", role "menuitem", A.id (menuItemId i), E.onClick (cfg.onSelect item.id) ] [ Icon.view item.icon, Html.text item.label ] ]
                    )
                    cfg.items
                )


{-| On-brand placeholder image as a self-contained SVG data URI, coloured with the theme tokens. -}
art : Dict String String -> Int -> String
art theme i =
    let
        css n =
            Dict.get n theme |> Maybe.withDefault "#888888"

        c =
            List.map css [ "--primary", "--secondary", "--accent", "--extra1", "--extra2", "--primary-300", "--accent-300" ]

        pick k =
            List.drop k c |> List.head |> Maybe.withDefault "#888888"

        w =
            800

        h =
            600

        f x =
            String.fromFloat x

        a =
            pick (modBy 5 i)

        b =
            pick (modBy 7 (i + 2))

        d =
            pick (modBy 7 (i + 4))

        svg =
            "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 800 600\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\""
                ++ a
                ++ "\"/><stop offset=\"1\" stop-color=\""
                ++ b
                ++ "\"/></linearGradient></defs><rect width=\"800\" height=\"600\" fill=\"url(#g)\"/><circle cx=\""
                ++ f (w * (0.2 + toFloat (modBy 3 i) * 0.25))
                ++ "\" cy=\""
                ++ f (h * 0.32)
                ++ "\" r=\""
                ++ f (h * 0.14)
                ++ "\" fill=\""
                ++ d
                ++ "\" opacity=\".9\"/><path d=\"M0 600 L"
                ++ f (w * 0.3)
                ++ " "
                ++ f (h * (0.45 + toFloat (modBy 2 i) * 0.1))
                ++ " L"
                ++ f (w * 0.55)
                ++ " "
                ++ f (h * 0.75)
                ++ " L"
                ++ f (w * 0.75)
                ++ " "
                ++ f (h * 0.5)
                ++ " L800 "
                ++ f (h * 0.8)
                ++ " V600Z\" fill=\""
                ++ pick 1
                ++ "\" opacity=\".55\"/><path d=\"M0 600 L"
                ++ f (w * 0.25)
                ++ " "
                ++ f (h * 0.7)
                ++ " L"
                ++ f (w * 0.6)
                ++ " "
                ++ f (h * 0.9)
                ++ " L800 "
                ++ f (h * 0.65)
                ++ " V600Z\" fill=\""
                ++ pick 1
                ++ "\" opacity=\".8\"/></svg>"
    in
    "data:image/svg+xml," ++ Url.percentEncode svg

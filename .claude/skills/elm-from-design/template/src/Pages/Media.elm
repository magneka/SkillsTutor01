module Pages.Media exposing (Model, Msg, init, subscriptions, update, view)

import Browser.Dom as Dom
import Browser.Events
import Components.Grid as G
import Components.Icon as Icon
import Components.Media as M
import Components.Util as U
import Effect exposing (Effect)
import Html exposing (Html)
import Html.Attributes as A
import I18n exposing (Translator)
import Json.Decode as D
import Json.Encode as JE
import Pages.Section exposing (demo, pageShell)
import Ports
import Shared exposing (Shared)
import Store.Ui as Ui
import Task


type alias Model =
    { index : Maybe Int
    , menu : Maybe { x : Float, y : Float, i : Int }
    , focus : Int
    }


init : Model
init =
    { index = Nothing, menu = Nothing, focus = 0 }


type Msg
    = SetIndex (Maybe Int)
    | OpenMenu Int (Maybe ( Float, Float ))
    | Place Float Float
    | CloseMenu
    | Arrow Int
    | Select String
    | Noop


cards : Translator -> List { title : String, caption : String, ratio : Maybe String, variant : M.Variant, span : List G.ColOption }
cards tr =
    let
        t =
            tr.t
    in
    [ { title = t "feature", caption = t "featureC", ratio = Just "16/9", variant = M.Default, span = [ G.xs 12, G.lg 8 ] }
    , { title = t "portrait", caption = t "portraitC", ratio = Just "4/5", variant = M.Default, span = [ G.xs 12, G.sm 6, G.lg 4 ] }
    , { title = t "standard", caption = t "standardC", ratio = Nothing, variant = M.Default, span = [ G.xs 12, G.sm 6, G.lg 4 ] }
    , { title = t "framed", caption = t "framedC", ratio = Nothing, variant = M.Framed, span = [ G.xs 12, G.sm 6, G.lg 4 ] }
    , { title = t "overlay", caption = t "overlayC", ratio = Nothing, variant = M.Overlay, span = [ G.xs 12, G.sm 6, G.lg 4 ] }
    , { title = t "square", caption = t "small", ratio = Just "1", variant = M.Rounded, span = [ G.xs 6, G.lg 3 ] }
    , { title = t "thumb", caption = t "small", ratio = Just "1", variant = M.Default, span = [ G.xs 6, G.lg 3 ] }
    ]


images : Shared -> List { src : String, alt : String, title : String }
images shared =
    cards (I18n.page "media" shared.i18n) |> List.indexedMap (\i c -> { src = M.art shared.theme i, alt = c.title, title = c.title })


menuItems : Translator -> List M.MenuItem
menuItems tr =
    [ { id = "open", label = tr.t "open", icon = Icon.External }
    , { id = "download", label = tr.t "download", icon = Icon.Download }
    , { id = "copy", label = tr.t "copy", icon = Icon.Copy }
    , { id = "info", label = tr.t "info", icon = Icon.Info }
    ]


cardId : Int -> String
cardId i =
    "media-card-" ++ String.fromInt i


focusItem : Int -> Effect Msg
focusItem i =
    Effect.Cmd (Dom.focus (M.menuItemId i) |> Task.attempt (\_ -> Noop))


{-| After the menu renders: keep it inside the viewport and focus its first item. -}
placeMenu : Float -> Float -> Effect Msg
placeMenu x y =
    Effect.Cmd
        (Task.map2 (\vp el -> ( vp.viewport, el.element )) Dom.getViewport (Dom.getElement "ctx-menu")
            |> Task.attempt
                (\r ->
                    case r of
                        Ok ( vp, el ) ->
                            Place (min x (vp.width - el.width - 8)) (min y (vp.height - el.height - 8))

                        Err _ ->
                            Noop
                )
        )


update : Shared -> Msg -> Model -> ( Model, Effect Msg )
update shared msg model =
    let
        tr =
            I18n.page "media" shared.i18n
    in
    case msg of
        SetIndex i ->
            ( { model | index = i }, Effect.none )

        OpenMenu i (Just ( x, y )) ->
            ( { model | menu = Just { x = x, y = y, i = i }, focus = 0 }, placeMenu x y )

        OpenMenu i Nothing ->
            -- keyboard: place the menu at the card
            ( model
            , Effect.Cmd
                (Task.map2 (\vp el -> ( vp.viewport, el.element )) Dom.getViewport (Dom.getElement (cardId i))
                    |> Task.attempt
                        (\r ->
                            case r of
                                Ok ( vp, el ) ->
                                    OpenMenu i (Just ( el.x - vp.x + 20, el.y - vp.y + 20 ))

                                Err _ ->
                                    Noop
                        )
                )
            )

        Place x y ->
            ( { model | menu = Maybe.map (\m -> { m | x = x, y = y }) model.menu }, focusItem 0 )

        CloseMenu ->
            ( { model | menu = Nothing }, Effect.none )

        Arrow step ->
            let
                n =
                    List.length (menuItems tr)

                next =
                    modBy n (model.focus + step)
            in
            ( { model | focus = next }, focusItem next )

        Select id ->
            case model.menu of
                Just m ->
                    let
                        img =
                            images shared |> List.drop m.i |> List.head |> Maybe.withDefault { src = "", alt = "", title = "" }

                        closed =
                            { model | menu = Nothing }
                    in
                    case id of
                        "open" ->
                            ( { closed | index = Just m.i }, Effect.none )

                        "download" ->
                            ( closed, Effect.Cmd (Ports.download (JE.object [ ( "url", JE.string img.src ), ( "name", JE.string "image.svg" ) ])) )

                        "copy" ->
                            ( closed, Effect.batch [ Effect.Cmd (Ports.copyText img.title), Effect.toast Ui.Info (tr.t "copied") ] )

                        _ ->
                            ( closed, Effect.toast Ui.Info (img.title ++ " · SVG") )

                Nothing ->
                    ( model, Effect.none )

        Noop ->
            ( model, Effect.none )


{-| The open menu closes on Escape or a mouse press outside it. -}
subscriptions : Model -> Sub Msg
subscriptions model =
    case model.menu of
        Just _ ->
            Sub.batch
                [ Browser.Events.onMouseDown (U.insideClass "target" "ctx-menu" |> D.andThen (\inside -> if inside then D.fail "inside" else D.succeed CloseMenu))
                , Browser.Events.onKeyDown (D.field "key" D.string |> D.andThen (\k -> if k == "Escape" then D.succeed CloseMenu else D.fail "other"))
                ]

        Nothing ->
            Sub.none


view : Shared -> Model -> Html Msg
view shared model =
    let
        tr =
            I18n.page "media" shared.i18n

        t =
            tr.t

        imgs =
            images shared

        srcOf i =
            imgs |> List.drop i |> List.head |> Maybe.map .src |> Maybe.withDefault ""
    in
    pageShell (t "title") (Just (t "intro"))
        [ demo Nothing
            [ G.row [ G.g 4 ]
                (List.indexedMap
                    (\i c ->
                        G.col c.span
                            [ M.mediaCard
                                { id = cardId i, src = srcOf i, alt = c.title, title = c.title, caption = c.caption, ratio = c.ratio, variant = c.variant, openLabel = t "openImage", onOpen = SetIndex (Just i), onMenu = OpenMenu i }
                            ]
                    )
                    (cards tr)
                    ++ [ G.col [ G.xs 12, G.lg 6 ]
                            [ Html.figure [ A.class "media-card" ]
                                [ Html.div [ A.class "ratio-16x9" ]
                                    [ Html.video [ A.controls True, A.attribute "preload" "none", A.attribute "poster" (srcOf 3) ]
                                        [ Html.source [ A.src "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4", A.type_ "video/mp4" ] [] ]
                                    ]
                                , Html.figcaption [] [ Html.b [] [ Html.text (t "video") ], Html.text (t "videoC") ]
                                ]
                            ]
                       ]
                )
            ]
        , M.lightbox
            { images = imgs
            , index = model.index
            , onIndex = SetIndex << Just
            , onClose = SetIndex Nothing
            , labels = { previous = t "prev", next = t "next", close = t "common:actions.close", viewer = t "viewer" }
            }
        , M.contextMenu { at = model.menu |> Maybe.map (\m -> ( m.x, m.y )), items = menuItems tr, label = t "viewer", onSelect = Select, onArrow = Arrow }
        ]

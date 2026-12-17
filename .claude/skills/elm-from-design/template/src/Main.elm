module Main exposing (Model, Msg, main)

{-| The app: one model with the stores (language, ui, forms, table, board), the header and each page's local state.
Pages return `Effect`s; this module turns them into store updates and commands.
-}

import Browser
import Browser.Dom as Dom
import Browser.Navigation as Nav
import Components.Footer as Footer
import Components.Header as Header
import Components.Panels as Panels
import Components.Spinner as Spinner
import Components.Util exposing (aria, attrIf)
import Config exposing (Config)
import Dict exposing (Dict)
import Effect exposing (Effect)
import Html exposing (Html)
import Html.Attributes as A
import I18n exposing (I18n)
import Intl
import Json.Decode as D
import Pages.Board
import Pages.Buttons
import Pages.Colors
import Pages.Dashboard
import Pages.Forms
import Pages.Grid
import Pages.HeaderFooter
import Pages.Home
import Pages.Media
import Pages.Modals
import Pages.Panels
import Pages.Spinner
import Pages.Table
import Pages.Tabs
import Pages.Typography
import Ports
import Route exposing (Route)
import Shared exposing (Shared)
import Store.Board as Board
import Store.Forms as Forms
import Store.Language as Language exposing (Language)
import Store.Table as Table
import Store.Ui as Ui
import Task
import Theme
import Url exposing (Url)


main : Program D.Value Model Msg
main =
    Browser.application
        { init = init
        , view = view
        , update = update
        , subscriptions = subscriptions
        , onUrlRequest = UrlRequested
        , onUrlChange = UrlChanged
        }



-- MODEL


type alias Pages =
    { buttons : Pages.Buttons.Model
    , tabs : Pages.Tabs.Model
    , forms : Pages.Forms.Model
    , board : Pages.Board.Model
    , modals : Pages.Modals.Model
    , spinner : Pages.Spinner.Model
    , panels : Pages.Panels.Model
    , media : Pages.Media.Model
    , headerFooter : Pages.HeaderFooter.Model
    }


initPages : Pages
initPages =
    { buttons = Pages.Buttons.init
    , tabs = Pages.Tabs.init
    , forms = Pages.Forms.init
    , board = Pages.Board.init
    , modals = Pages.Modals.init
    , spinner = Pages.Spinner.init
    , panels = Pages.Panels.init
    , media = Pages.Media.init
    , headerFooter = Pages.HeaderFooter.init
    }


type alias Model =
    { key : Nav.Key
    , base : String
    , year : Int
    , config : Config
    , theme : Dict String String
    , i18n : I18n
    , route : Route
    , ui : Ui.Model
    , forms : Forms.Model
    , table : Table.Model
    , board : Board.Model
    , header : Header.Model
    , pages : Pages
    }


type alias Flags =
    { config : Config, texts : I18n.Texts, year : Int, base : String }


flagsDecoder : D.Decoder Flags
flagsDecoder =
    D.map4 Flags
        (D.oneOf [ D.field "config" Config.decoder, D.succeed Config.default ])
        (D.oneOf [ D.field "texts" I18n.decoder, D.succeed Dict.empty ])
        (D.oneOf [ D.field "year" D.int, D.succeed 2025 ])
        (D.oneOf [ D.field "base" D.string, D.succeed "/" ])


init : D.Value -> Url -> Nav.Key -> ( Model, Cmd Msg )
init json url key =
    let
        flags =
            D.decodeValue flagsDecoder json
                |> Result.withDefault { config = Config.default, texts = Dict.empty, year = 2025, base = "/" }

        config =
            flags.config

        lang =
            Language.fromString config.defaultLanguage |> Maybe.withDefault Language.Nb

        model =
            { key = key
            , base = flags.base
            , year = flags.year
            , config = config
            , theme = Dict.fromList (Theme.vars config)
            , i18n = { lang = lang, texts = flags.texts }
            , route = Route.fromUrl flags.base url
            , ui = Ui.init
            , forms = Forms.init
            , table = Table.init lang config.defaultPageSize
            , board = Board.init
            , header = Header.init
            , pages = initPages
            }

        ( model2, cmd ) =
            enterRoute model
    in
    ( model2, Cmd.batch [ Theme.apply config, Ports.setLanguage (Language.toString lang), cmd ] )


shared : Model -> Shared
shared model =
    { config = model.config
    , theme = model.theme
    , i18n = model.i18n
    , route = model.route
    , forms = model.forms
    , table = model.table
    , board = model.board
    , year = model.year
    , base = model.base
    }



-- UPDATE


type Msg
    = UrlRequested Browser.UrlRequest
    | UrlChanged Url
    | Navigate Route
    | HeaderMsg Header.Msg
    | UiMsg Ui.Msg
    | TableMsg Table.Msg
    | ButtonsMsg Pages.Buttons.Msg
    | TabsMsg Pages.Tabs.Msg
    | FormsMsg Pages.Forms.Msg
    | TableMsgPage Pages.Table.Msg
    | BoardMsg Pages.Board.Msg
    | ModalsMsg Pages.Modals.Msg
    | SpinnerMsg Pages.Spinner.Msg
    | PanelsMsg Pages.Panels.Msg
    | MediaMsg Pages.Media.Msg
    | HeaderFooterMsg Pages.HeaderFooter.Msg
    | NoOp


update : Msg -> Model -> ( Model, Cmd Msg )
update msg model =
    let
        pages =
            model.pages

        sh =
            shared model
    in
    case msg of
        UrlRequested (Browser.Internal url) ->
            if url.fragment /= Nothing && Route.fromUrl model.base url == model.route then
                -- in-page link (skip link, #top)
                ( model, Dom.focus (Maybe.withDefault "" url.fragment) |> Task.attempt (\_ -> NoOp) )

            else
                ( model, Nav.pushUrl model.key (Url.toString url) )

        UrlRequested (Browser.External href) ->
            ( model, Nav.load href )

        UrlChanged url ->
            let
                route =
                    Route.fromUrl model.base url
            in
            if route == model.route then
                ( model, Cmd.none )

            else
                let
                    ( model2, cmd ) =
                        enterRoute { model | route = route, header = Header.init, pages = initPages }
                in
                ( model2, Cmd.batch [ cmd, Dom.setViewport 0 0 |> Task.perform (\_ -> NoOp) ] )

        Navigate route ->
            ( model, Nav.pushUrl model.key (String.dropRight 1 model.base ++ Route.toPath route) )

        HeaderMsg m ->
            let
                ( header, out ) =
                    Header.update m model.header
            in
            case out of
                Just (Header.SearchFor q) ->
                    applyEffect identity
                        (Effect.toast Ui.Info (I18n.tp model.i18n "app.searchToast" [ ( "q", if String.isEmpty (String.trim q) then "…" else q ) ]))
                        { model | header = header }

                Just (Header.LanguageChanged lang) ->
                    setLanguage lang { model | header = header }

                Nothing ->
                    ( { model | header = header }, Cmd.none )

        UiMsg m ->
            let
                ( ui, cmd ) =
                    Ui.update m model.ui
            in
            ( { model | ui = ui }, Cmd.map UiMsg cmd )

        TableMsg m ->
            applyEffect identity (Effect.Table m) model

        ButtonsMsg m ->
            let
                ( p, eff ) =
                    Pages.Buttons.update m pages.buttons
            in
            applyEffect ButtonsMsg eff { model | pages = { pages | buttons = p } }

        TabsMsg m ->
            let
                ( p, eff ) =
                    Pages.Tabs.update m pages.tabs
            in
            applyEffect TabsMsg eff { model | pages = { pages | tabs = p } }

        FormsMsg m ->
            let
                ( p, eff ) =
                    Pages.Forms.update sh m pages.forms
            in
            applyEffect FormsMsg eff { model | pages = { pages | forms = p } }

        TableMsgPage m ->
            applyEffect TableMsgPage (Pages.Table.update sh m) model

        BoardMsg m ->
            let
                ( p, eff ) =
                    Pages.Board.update sh m pages.board
            in
            applyEffect BoardMsg eff { model | pages = { pages | board = p } }

        ModalsMsg m ->
            let
                ( p, eff ) =
                    Pages.Modals.update sh m pages.modals
            in
            applyEffect ModalsMsg eff { model | pages = { pages | modals = p } }

        SpinnerMsg m ->
            let
                ( p, eff ) =
                    Pages.Spinner.update sh m pages.spinner
            in
            applyEffect SpinnerMsg eff { model | pages = { pages | spinner = p } }

        PanelsMsg m ->
            let
                ( p, eff ) =
                    Pages.Panels.update sh m pages.panels
            in
            applyEffect PanelsMsg eff { model | pages = { pages | panels = p } }

        MediaMsg m ->
            let
                ( p, eff ) =
                    Pages.Media.update sh m pages.media
            in
            applyEffect MediaMsg eff { model | pages = { pages | media = p } }

        HeaderFooterMsg m ->
            ( { model | pages = { pages | headerFooter = Pages.HeaderFooter.update m pages.headerFooter } }, Cmd.none )

        NoOp ->
            ( model, Cmd.none )


{-| The table page fetches its rows the first time it is shown. -}
enterRoute : Model -> ( Model, Cmd Msg )
enterRoute model =
    if model.route == Route.Table && model.table.status == Table.Idle then
        applyEffect identity (Pages.Table.load (shared model) False) model

    else
        ( model, Cmd.none )


setLanguage : Language -> Model -> ( Model, Cmd Msg )
setLanguage lang model =
    let
        ( model2, cmd ) =
            applyEffect identity (Effect.Table (Table.SetLanguage lang)) { model | i18n = I18n.withLanguage lang model.i18n }
    in
    ( model2, Cmd.batch [ cmd, Ports.setLanguage (Language.toString lang) ] )


applyEffect : (pageMsg -> Msg) -> Effect pageMsg -> Model -> ( Model, Cmd Msg )
applyEffect toMsg effect model =
    case effect of
        Effect.None ->
            ( model, Cmd.none )

        Effect.Batch effects ->
            List.foldl
                (\e ( m, cmds ) ->
                    let
                        ( m2, c ) =
                            applyEffect toMsg e m
                    in
                    ( m2, c :: cmds )
                )
                ( model, [] )
                effects
                |> Tuple.mapSecond (Cmd.batch << List.reverse)

        Effect.Cmd cmd ->
            ( model, Cmd.map toMsg cmd )

        Effect.Ui m ->
            update (UiMsg m) model

        Effect.Forms m ->
            ( { model | forms = Forms.update m model.forms }, Cmd.none )

        Effect.Table m ->
            let
                ( table, cmd, outcome ) =
                    Table.update m model.table

                model2 =
                    { model | table = table }

                ( model3, toastCmd ) =
                    case outcome of
                        Just (Table.Loaded n) ->
                            update (UiMsg (Ui.ShowToast Ui.Success (I18n.tp model.i18n "table.loaded" [ ( "count", Intl.int model.i18n.lang n ) ]))) model2

                        Just (Table.LoadFailed e) ->
                            update (UiMsg (Ui.ShowToast Ui.Danger (I18n.tp model.i18n "table.failed" [ ( "error", e ) ]))) model2

                        Nothing ->
                            ( model2, Cmd.none )
            in
            ( model3, Cmd.batch [ Cmd.map TableMsg cmd, toastCmd ] )

        Effect.Board m ->
            ( { model | board = Board.update m model.board }, Cmd.none )

        Effect.Navigate url ->
            ( model, Nav.pushUrl model.key url )



-- SUBSCRIPTIONS


subscriptions : Model -> Sub Msg
subscriptions model =
    Sub.batch
        [ Sub.map HeaderMsg (Header.subscriptions model.header)
        , if model.route == Route.Media then
            Sub.map MediaMsg (Pages.Media.subscriptions model.pages.media)

          else
            Sub.none
        ]



-- VIEW


view : Model -> Browser.Document Msg
view model =
    let
        sh =
            shared model

        overlay =
            model.ui.overlay /= Nothing
    in
    { title = model.config.brand.name ++ " Design System"
    , body =
        [ Html.a [ A.class "skip-link", A.href "#main" ] [ Html.text (I18n.t model.i18n "app.skip") ]
        , Html.div [ A.id "page", attrIf overlay (A.attribute "inert" ""), attrIf overlay (aria "busy" "true") ]
            [ Header.view sh model.header HeaderMsg
            , Html.main_ [ A.id "main", A.tabindex -1 ] [ page sh model ]
            , Footer.view sh
            ]
        , Panels.toaster { closeLabel = I18n.t model.i18n "actions.close", onDismiss = UiMsg << Ui.Dismiss } model.ui.toasts
        , Spinner.overlay model.ui.overlay
        ]
    }


page : Shared -> Model -> Html Msg
page sh model =
    let
        p =
            model.pages
    in
    case model.route of
        Route.Home ->
            Pages.Home.view sh Navigate

        Route.Colors ->
            Pages.Colors.view sh

        Route.Typography ->
            Pages.Typography.view sh

        Route.Grid ->
            Pages.Grid.view sh

        Route.Buttons ->
            Html.map ButtonsMsg (Pages.Buttons.view sh p.buttons)

        Route.Tabs ->
            Html.map TabsMsg (Pages.Tabs.view sh p.tabs)

        Route.Forms ->
            Html.map FormsMsg (Pages.Forms.view sh p.forms)

        Route.Table ->
            Html.map TableMsgPage (Pages.Table.view sh)

        Route.Board ->
            Html.map BoardMsg (Pages.Board.view sh p.board)

        Route.Modals ->
            Html.map ModalsMsg (Pages.Modals.view sh p.modals)

        Route.Spinner ->
            Html.map SpinnerMsg (Pages.Spinner.view sh p.spinner)

        Route.Panels ->
            Html.map PanelsMsg (Pages.Panels.view sh p.panels)

        Route.Media ->
            Html.map MediaMsg (Pages.Media.view sh p.media)

        Route.Dashboard ->
            Pages.Dashboard.view sh

        Route.HeaderFooter ->
            Html.map HeaderFooterMsg (Pages.HeaderFooter.view sh p.headerFooter)

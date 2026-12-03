module Components.Header exposing (Model, Msg(..), Out(..), init, languageSwitcher, logo, subscriptions, update, view)

{-| Sticky header in the site's own menu style: logo, the design-system pages as a top menu (groups as dropdowns,
active page and group marked), language switcher and search. Closes on route change, Escape or an outside click.
-}

import Browser.Events
import Components.Icon as Icon
import Components.Util as U exposing (aria, attrIf, cx)
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import I18n
import Json.Decode as D
import Navigation exposing (Entry(..))
import Route
import Shared exposing (Shared)
import Store.Language as Language exposing (Language)


type alias Model =
    { open : Maybe String, mobile : Bool, query : String }


init : Model
init =
    { open = Nothing, mobile = False, query = "" }


type Msg
    = Toggle String
    | ToggleMobile
    | Close
    | SetQuery String
    | Search
    | ChangeLanguage String


{-| What Main has to do. -}
type Out
    = SearchFor String
    | LanguageChanged Language


update : Msg -> Model -> ( Model, Maybe Out )
update msg model =
    case msg of
        Toggle key ->
            ( { model | open = if model.open == Just key then Nothing else Just key }, Nothing )

        ToggleMobile ->
            ( { model | mobile = not model.mobile }, Nothing )

        Close ->
            ( { model | open = Nothing }, Nothing )

        SetQuery q ->
            ( { model | query = q }, Nothing )

        Search ->
            ( model, Just (SearchFor model.query) )

        ChangeLanguage s ->
            ( model, Language.fromString s |> Maybe.map LanguageChanged )


subscriptions : Model -> Sub Msg
subscriptions model =
    if model.open == Nothing then
        Sub.none

    else
        Sub.batch
            [ Browser.Events.onClick (U.insideId "target" "main-nav" |> D.andThen (\inside -> if inside then D.fail "inside" else D.succeed Close))
            , Browser.Events.onKeyDown (D.field "key" D.string |> D.andThen (\k -> if k == "Escape" then D.succeed Close else D.fail "other"))
            ]


logo : Shared -> Bool -> Html msg
logo shared footer =
    let
        b =
            shared.config.brand

        file =
            if footer then
                case b.logoFooter of
                    Just f ->
                        Just f

                    Nothing ->
                        b.logo

            else
                b.logo
    in
    case file of
        Just f ->
            Html.img [ A.src (Shared.asset shared f), A.alt b.name ] []

        Nothing ->
            Html.span [ A.class "wordmark" ] [ Html.text b.name ]


{-| The language is stored in the model; every text re-renders on change (no reload). -}
languageSwitcher : Shared -> (Msg -> msg) -> Html msg
languageSwitcher shared toMsg =
    let
        t =
            I18n.t shared.i18n
    in
    Html.label [ A.class "lang-switch" ]
        [ Icon.view Icon.Globe
        , Html.span [ A.class "sr-only" ] [ Html.text (t "app.language") ]
        , Html.select [ E.on "change" (D.map (toMsg << ChangeLanguage) E.targetValue) ]
            (List.map
                (\l -> Html.option [ A.value l, A.selected (l == Language.toString shared.i18n.lang) ] [ Html.text (t ("lang." ++ l)) ])
                shared.config.languages
            )
        ]


view : Shared -> Model -> (Msg -> msg) -> Html msg
view shared model toMsg =
    let
        t =
            I18n.t shared.i18n

        link page attrs =
            Html.a ([ Route.href shared.base page.route, attrIf (shared.route == page.route) (aria "current" "page") ] ++ attrs) [ Html.text (t ("menu." ++ page.key)) ]

        entry e =
            case e of
                Group key pages ->
                    Html.li [ A.class "nav-item has-sub" ]
                        [ Html.button
                            [ A.type_ "button"
                            , A.class "nav-link"
                            , aria "haspopup" "true"
                            , aria "expanded" (if model.open == Just key then "true" else "false")
                            , attrIf (List.any (\p -> p.route == shared.route) pages) (aria "current" "page")
                            , E.onClick (toMsg (Toggle key))
                            ]
                            [ Html.text (t ("menu." ++ key)), Icon.view Icon.Chevron ]
                        , Html.ul [ A.class "sub-menu" ] (List.map (\p -> Html.li [] [ link p [] ]) pages)
                        ]

                Single page ->
                    Html.li [ A.class "nav-item" ] [ link page [ A.class "nav-link" ] ]
    in
    Html.header [ A.class "site-header", A.id "top" ]
        [ Html.div [ A.class "container-xl header-inner" ]
            [ Html.a [ A.class "brand", Route.href shared.base Route.Home, aria "label" (shared.config.brand.name ++ " – " ++ t "app.home") ] [ logo shared False ]
            , Html.button
                [ A.type_ "button", A.class "nav-toggle", aria "expanded" (if model.mobile then "true" else "false"), aria "controls" "main-nav", aria "label" (t "app.openMenu"), E.onClick (toMsg ToggleMobile) ]
                [ Icon.view Icon.Menu ]
            , Html.nav [ A.id "main-nav", cx [ "main-nav", if model.mobile then "open" else "" ], aria "label" (t "app.designSystem") ]
                [ Html.ul [ A.class "nav-list" ] (List.map entry Navigation.nav)
                , languageSwitcher shared toMsg
                , Html.form [ A.class "nav-search", A.attribute "role" "search", E.onSubmit (toMsg Search) ]
                    [ Html.input [ A.type_ "search", A.name "q", A.placeholder (t "app.search"), aria "label" (t "app.search"), A.value model.query, E.onInput (toMsg << SetQuery) ] []
                    , Html.button [ A.type_ "submit", aria "label" (t "app.search") ] [ Icon.view Icon.Search ]
                    ]
                ]
            ]
        ]

module Pages.Panels exposing (Model, Msg, init, update, view)

import Components.Buttons as B
import Components.Dashboard as D
import Components.Grid as G
import Components.Icon as Icon
import Components.Panels as P exposing (PanelVariant(..))
import Effect exposing (Effect)
import Html exposing (Html)
import Html.Attributes as A
import I18n
import Pages.Section exposing (demo, demoRow, pageShell)
import Set exposing (Set)
import Shared exposing (Shared)
import Store.Ui as Ui


{-| Dismissed alerts. -}
type alias Model =
    Set String


init : Model
init =
    Set.empty


type Msg
    = Dismiss String
    | Notify Ui.ToastKind String


update : Shared -> Msg -> Model -> ( Model, Effect Msg )
update shared msg model =
    case msg of
        Dismiss id ->
            ( Set.insert id model, Effect.none )

        Notify kind key ->
            ( model, Effect.toast kind (I18n.page "panels" shared.i18n |> (\tr -> tr.t ("t." ++ key))) )


view : Shared -> Model -> Html Msg
view shared dismissed =
    let
        tr =
            I18n.page "panels" shared.i18n

        t =
            tr.t

        surfaces =
            List.indexedMap (\i s -> ( i + 1, s )) shared.config.surfaces

        cards =
            List.filter (\( _, s ) -> s.kind == "card") surfaces

        bands =
            List.filter (\( _, s ) -> s.kind == "band") surfaces

        variants =
            [ Default, PPrimary, PSecondary, PAccent, Soft, SoftAccent, Edge, Dashed, Dark ]

        alert id kind options body =
            if Set.member id dismissed then
                Html.text ""

            else
                P.alert kind options body

        closeLabel =
            t "common:actions.dismiss"
    in
    pageShell (t "title") (Just (t "intro")) <|
        [ demo (Just (t "styles"))
            [ G.row [ G.g 4 ]
                (List.map
                    (\v ->
                        let
                            name =
                                P.panelVariantName v

                            plain =
                                v == Edge || v == Dashed
                        in
                        G.col [ G.xs 12, G.md 6, G.lg 4 ]
                            [ P.panel
                                ([ P.panelVariant v ]
                                    ++ (if plain then [] else [ P.title name ])
                                    ++ (if v == Default || v == Dark then [ P.footer [ Html.text (t "footer") ] ] else [])
                                )
                                ((if plain then [ Html.h4 [] [ Html.text name ] ] else []) ++ [ Html.p [] [ Html.text (t "body") ] ])
                            ]
                    )
                    variants
                )
            ]
        , demo (Just (t "gridIn"))
            [ P.panel
                [ P.panelVariant Thick
                , P.panelIcon Icon.User
                , P.title (t "profile")
                , P.footer [ Html.div [ A.class "d-flex justify-between align-center flex-wrap gap-2" ] [ Html.span [] [ Html.text (t "updated") ], B.button [ B.size B.Sm ] [ Html.text (t "edit") ] ] ]
                ]
                [ G.row [ G.g 4 ]
                    [ G.col [ G.xs 12, G.md 4 ] [ Html.h4 [] [ Html.text (t "contact") ], Html.p [] [ Html.text "Kari Nordmann", Html.br [] [], Html.text "kari@example.com" ] ]
                    , G.col [ G.xs 12, G.md 4 ] [ Html.h4 [] [ Html.text (t "plan") ], Html.p [] [ Html.span [ A.class "badge" ] [ Html.text "Business" ] ] ]
                    , G.col [ G.xs 12, G.md 4 ] [ Html.h4 [] [ Html.text (t "usage") ], D.progressBar { value = 72, label = t "used", color = Nothing } ]
                    ]
                ]
            ]
        ]
            ++ (if List.isEmpty cards then
                    []

                else
                    [ demo (Just (t "site"))
                        [ G.row [ G.g 4 ]
                            (List.map
                                (\( n, s ) ->
                                    G.col [ G.xs 12, G.md 6, G.lg 4 ]
                                        [ P.panel [ P.surface n, P.title (Maybe.withDefault ("Card " ++ String.fromInt n) s.label) ]
                                            [ Html.p [] [ Html.text (t "siteText" ++ " "), Html.code [] [ Html.text (".surface-" ++ String.fromInt n) ] ] ]
                                        ]
                                )
                                cards
                            )
                        ]
                    ]
               )
            ++ [ demo (Just (t "alerts"))
                    [ alert "info" P.AInfo [ P.alertTitle (t "a.infoT") ] [ Html.text (t "a.info") ]
                    , alert "success" P.ASuccess [ P.alertTitle (t "a.successT") ] [ Html.text (t "a.success") ]
                    , alert "warning" P.AWarning [ P.alertTitle (t "a.warningT") ] [ Html.text (t "a.warning") ]
                    , alert "danger" P.ADanger [ P.alertTitle (t "a.dangerT"), P.dismissible closeLabel (Dismiss "danger") ] [ Html.text (t "a.danger") ]
                    , alert "primary" P.APrimary [ P.dismissible closeLabel (Dismiss "primary") ] [ Html.text (t "a.primary") ]
                    ]
               , demoRow (Just (t "toasts"))
                    [ B.button [ B.variant B.Secondary, B.onClick (Notify Ui.Info "info") ] [ Html.text (t "b.info") ]
                    , B.button [ B.variant B.Success, B.onClick (Notify Ui.Success "success") ] [ Html.text (t "b.success") ]
                    , B.button [ B.variant B.Danger, B.onClick (Notify Ui.Danger "error") ] [ Html.text (t "b.error") ]
                    ]
               , demo (Just (t "jumbos"))
                    [ P.jumbotron [ P.actions [ B.button [ B.size B.Lg, B.variant B.Accent ] [ Html.text (t "j.start") ] ] ] (t "j.primary") [ Html.text (t "j.text") ]
                    , P.jumbotron [ P.jumboVariant P.JSecondary ] (t "j.secondary") [ Html.text (t "j.text") ]
                    , G.row [ G.g 4 ]
                        [ G.col [ G.xs 12, G.md 6 ] [ P.jumbotron [ P.jumboVariant P.JAccent, P.small, P.jumboClass "mb-0" ] (t "j.accent") [] ]
                        , G.col [ G.xs 12, G.md 6 ] [ P.jumbotron [ P.jumboVariant P.JOutline, P.small, P.jumboClass "mb-0" ] (t "j.outline") [] ]
                        ]
                    , P.jumbotron [ P.jumboVariant P.JGradient, P.jumboClass "mt-4" ] (t "j.gradient") [ Html.text (t "j.text") ]
                    ]
               ]
            ++ (if List.isEmpty bands then
                    []

                else
                    [ demo (Just (t "siteBands"))
                        (List.map (\( n, s ) -> P.jumbotron [ P.small, P.jumboSurface n ] (Maybe.withDefault ("Section " ++ String.fromInt n) s.label) [ Html.text (t "siteBandText") ]) bands)
                    ]
               )

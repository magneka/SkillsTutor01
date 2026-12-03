module Components.Panels exposing
    ( AlertType(..), JumboVariant(..), PanelVariant(..)
    , PanelOption, panel, panelVariant, surface, title, panelIcon, footer, panelClass, panelVariantName
    , AlertOption, alert, alertTitle, dismissible
    , JumboOption, jumbotron, jumboVariant, small, full, jumboSurface, eyebrow, actions, jumboClass
    , toaster
    )

{-| Panels, alerts, jumbotrons and the toast stack, in the design system's own styles.
-}

import Components.Icon as Icon exposing (Icon)
import Components.Util exposing (aria, cx, role)
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import Html.Keyed as Keyed
import Store.Ui as Ui



-- PANEL


type PanelVariant
    = Default
    | PPrimary
    | PSecondary
    | PAccent
    | Extra
    | Soft
    | SoftAccent
    | Edge
    | Dashed
    | Dark
    | Thick


panelVariantName : PanelVariant -> String
panelVariantName v =
    case v of
        Default ->
            "default"

        PPrimary ->
            "primary"

        PSecondary ->
            "secondary"

        PAccent ->
            "accent"

        Extra ->
            "extra"

        Soft ->
            "soft"

        SoftAccent ->
            "soft-accent"

        Edge ->
            "edge"

        Dashed ->
            "dashed"

        Dark ->
            "dark"

        Thick ->
            "thick"


type alias PanelConfig msg =
    { variant : PanelVariant, surface : Maybe Int, title : Maybe String, icon : Maybe Icon, footer : List (Html msg), class : String }


type alias PanelOption msg =
    PanelConfig msg -> PanelConfig msg


panelVariant : PanelVariant -> PanelOption msg
panelVariant v c =
    { c | variant = v }


{-| One of the site's own surfaces (.surface-N from the design system). -}
surface : Int -> PanelOption msg
surface n c =
    { c | surface = Just n }


title : String -> PanelOption msg
title s c =
    { c | title = Just s }


panelIcon : Icon -> PanelOption msg
panelIcon i c =
    { c | icon = Just i }


footer : List (Html msg) -> PanelOption msg
footer f c =
    { c | footer = f }


panelClass : String -> PanelOption msg
panelClass s c =
    { c | class = s }


panel : List (PanelOption msg) -> List (Html msg) -> Html msg
panel options children =
    let
        c =
            List.foldl (<|) { variant = Default, surface = Nothing, title = Nothing, icon = Nothing, footer = [], class = "" } options
    in
    Html.section
        [ cx
            [ "panel"
            , if c.variant == Default then "" else "panel-" ++ panelVariantName c.variant
            , c.surface |> Maybe.map (\n -> "surface-" ++ String.fromInt n) |> Maybe.withDefault ""
            , c.class
            ]
        ]
        (List.filterMap identity
            [ c.title |> Maybe.map (\t -> Html.div [ A.class "panel-header" ] (List.filterMap identity [ Maybe.map Icon.view c.icon ] ++ [ Html.text t ]))
            , Just (Html.div [ A.class "panel-body" ] children)
            , if List.isEmpty c.footer then Nothing else Just (Html.div [ A.class "panel-footer" ] c.footer)
            ]
        )



-- ALERT


type AlertType
    = AInfo
    | ASuccess
    | AWarning
    | ADanger
    | APrimary


type alias AlertConfig msg =
    { title : Maybe String, dismiss : Maybe ( String, msg ) }


type alias AlertOption msg =
    AlertConfig msg -> AlertConfig msg


alertTitle : String -> AlertOption msg
alertTitle s c =
    { c | title = Just s }


{-| Shows a close button with this label; the page hides the alert on the message. -}
dismissible : String -> msg -> AlertOption msg
dismissible label msg c =
    { c | dismiss = Just ( label, msg ) }


alert : AlertType -> List (AlertOption msg) -> List (Html msg) -> Html msg
alert kind options children =
    let
        c =
            List.foldl (<|) { title = Nothing, dismiss = Nothing } options

        ( name, icon ) =
            case kind of
                AInfo ->
                    ( "info", Icon.Info )

                ASuccess ->
                    ( "success", Icon.Check )

                AWarning ->
                    ( "warning", Icon.Alert )

                ADanger ->
                    ( "danger", Icon.Alert )

                APrimary ->
                    ( "primary", Icon.Bell )
    in
    Html.div [ A.class ("alert alert-" ++ name), role (if kind == ADanger then "alert" else "status") ]
        (Icon.view icon
            :: Html.div []
                (List.filterMap identity
                    [ c.title |> Maybe.map (\t -> Html.span [ A.class "alert-title" ] [ Html.text t ])
                    , if List.isEmpty children then Nothing else Just (Html.p [] children)
                    ]
                )
            :: (case c.dismiss of
                    Just ( label, msg ) ->
                        [ Html.button [ A.type_ "button", A.class "alert-close", aria "label" label, E.onClick msg ] [ Icon.view Icon.X ] ]

                    Nothing ->
                        []
               )
        )



-- JUMBOTRON


type JumboVariant
    = JPrimary
    | JSecondary
    | JAccent
    | JSoft
    | JOutline
    | JGradient


type alias JumboConfig msg =
    { variant : JumboVariant, small : Bool, full : Bool, surface : Maybe Int, eyebrow : Maybe String, actions : List (Html msg), class : String }


type alias JumboOption msg =
    JumboConfig msg -> JumboConfig msg


jumboVariant : JumboVariant -> JumboOption msg
jumboVariant v c =
    { c | variant = v }


small : JumboOption msg
small c =
    { c | small = True }


{-| Full page width (the hero). -}
full : JumboOption msg
full c =
    { c | full = True }


jumboSurface : Int -> JumboOption msg
jumboSurface n c =
    { c | surface = Just n }


eyebrow : String -> JumboOption msg
eyebrow s c =
    { c | eyebrow = Just s }


actions : List (Html msg) -> JumboOption msg
actions a c =
    { c | actions = a }


jumboClass : String -> JumboOption msg
jumboClass s c =
    { c | class = s }


jumbotron : List (JumboOption msg) -> String -> List (Html msg) -> Html msg
jumbotron options heading children =
    let
        c =
            List.foldl (<|) { variant = JPrimary, small = False, full = False, surface = Nothing, eyebrow = Nothing, actions = [], class = "" } options

        variantClass =
            case c.variant of
                JPrimary ->
                    ""

                JSecondary ->
                    "jumbotron-secondary"

                JAccent ->
                    "jumbotron-accent"

                JSoft ->
                    "jumbotron-soft"

                JOutline ->
                    "jumbotron-outline"

                JGradient ->
                    "jumbotron-gradient"

        body =
            List.filterMap identity
                [ c.eyebrow |> Maybe.map (\e -> Html.p [ A.class "eyebrow" ] [ Html.text e ])
                , Just ((if c.full then Html.h1 else Html.h2) [] [ Html.text heading ])
                , if List.isEmpty children then Nothing else Just (Html.p [] children)
                , if List.isEmpty c.actions then Nothing else Just (Html.div [ A.class "demo-row mt-4" ] c.actions)
                ]
    in
    Html.section
        [ cx
            [ "jumbotron"
            , variantClass
            , if c.small then "jumbotron-sm" else ""
            , if c.full then "jumbotron-full" else ""
            , c.surface |> Maybe.map (\n -> "surface-" ++ String.fromInt n) |> Maybe.withDefault ""
            , c.class
            ]
        ]
        (if c.full then
            [ Html.div [ A.class "container-xl" ] body ]

         else
            body
        )



-- TOASTS


{-| Toast stack in the design system's own `.toast` styles (newest on top). -}
toaster : { closeLabel : String, onDismiss : Int -> msg } -> List Ui.Toast -> Html msg
toaster cfg toasts =
    Keyed.node "div"
        [ A.class "toast-stack", role "status", aria "live" "polite" ]
        (List.map
            (\t ->
                ( String.fromInt t.id
                , Html.div [ cx [ "toast", Ui.kindClass t.kind ] ]
                    [ Icon.view
                        (case t.kind of
                            Ui.Danger ->
                                Icon.Alert

                            Ui.Success ->
                                Icon.Check

                            _ ->
                                Icon.Bell
                        )
                    , Html.div [ A.style "flex" "1" ] [ Html.text t.text ]
                    , Html.button [ A.type_ "button", A.class "alert-close", aria "label" cfg.closeLabel, E.onClick (cfg.onDismiss t.id) ] [ Icon.view Icon.X ]
                    ]
                )
            )
            toasts
        )

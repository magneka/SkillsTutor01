module Components.Modal exposing (Kind(..), confirm, modal)

{-| Native <dialog> (focus trap, Esc to close, focus returns to the opener). Elm renders `data-open`; main.js calls
showModal()/close() when it changes. Esc and a click on the backdrop call `onClose`.
-}

import Components.Buttons as Button
import Components.Icon as Icon exposing (Icon)
import Components.Util exposing (aria, cx)
import Html exposing (Html)
import Html.Attributes as A
import Html.Events as E
import Json.Decode as D


modal :
    { open : Bool, title : String, onClose : msg, large : Bool, closeLabel : String, footer : List (Html msg), class : String }
    -> List (Html msg)
    -> Html msg
modal cfg children =
    Html.node "dialog"
        [ cx [ "modal", if cfg.large then "modal-lg" else "", cfg.class ]
        , A.attribute "data-open" (if cfg.open then "true" else "false")
        , aria "label" cfg.title
        , E.preventDefaultOn "cancel" (D.succeed ( cfg.onClose, True ))
        , E.on "click" (D.at [ "target", "nodeName" ] D.string |> D.andThen (\n -> if n == "DIALOG" then D.succeed cfg.onClose else D.fail "inside"))
        ]
        ([ Html.div [ A.class "modal-header" ]
            [ Html.h2 [] [ Html.text cfg.title ]
            , Html.button [ A.type_ "button", A.class "btn btn-ghost btn-icon btn-sm", aria "label" cfg.closeLabel, E.onClick cfg.onClose ] [ Icon.view Icon.X ]
            ]
         , Html.div [ A.class "modal-body" ] children
         ]
            ++ (if List.isEmpty cfg.footer then
                    []

                else
                    [ Html.div [ A.class "modal-footer" ] cfg.footer ]
               )
        )


type Kind
    = Primary
    | Info
    | Danger


{-| OK/Cancel, confirm and alert (`alert = True`: one button) dialogs. -}
confirm :
    { open : Bool, title : String, message : String, kind : Kind, icon : Icon, confirmLabel : String, cancelLabel : String, closeLabel : String, alert : Bool, onConfirm : msg, onCancel : msg }
    -> Html msg
confirm cfg =
    let
        ( variant, kindClass ) =
            case cfg.kind of
                Primary ->
                    ( Button.Primary, "primary" )

                Info ->
                    ( Button.Info, "info" )

                Danger ->
                    ( Button.Danger, "danger" )
    in
    modal
        { open = cfg.open
        , title = cfg.title
        , onClose = cfg.onCancel
        , large = False
        , closeLabel = cfg.closeLabel
        , class = ""
        , footer =
            (if cfg.alert then
                []

             else
                [ Button.button [ Button.appearance Button.Outline, Button.onClick cfg.onCancel ] [ Html.text cfg.cancelLabel ] ]
            )
                ++ [ Button.button [ Button.variant variant, Button.onClick cfg.onConfirm ] [ Html.text cfg.confirmLabel ] ]
        }
        [ Html.div [ A.class ("modal-icon " ++ kindClass) ] [ Icon.view cfg.icon ]
        , Html.p [] [ Html.text cfg.message ]
        ]

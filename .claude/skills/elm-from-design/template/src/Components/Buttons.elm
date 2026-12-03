module Components.Buttons exposing
    ( Appearance(..), Option, Size(..), Variant(..)
    , appearance, attrs, block, button, classes, disabled, group, icon, iconOnly, iconRight, loading, onClick, pressed, size, submit, tooltip, variant, variantName
    )

{-| Buttons in the design system's styles. Options are a list, so a plain button is `button [] [ text "OK" ]`:

    button [ variant Danger, appearance Outline, icon Icon.Trash, onClick Delete ] [ text "Delete" ]

-}

import Components.Icon as Icon exposing (Icon)
import Components.Util exposing (aria, attrIf, cx, maybeAttr, role)
import Html exposing (Attribute, Html)
import Html.Attributes as A
import Html.Events as E


type Variant
    = Primary
    | Secondary
    | Accent
    | Success
    | Warning
    | Danger
    | Info


type Appearance
    = Solid
    | Outline
    | Ghost
    | Link


type Size
    = Sm
    | Md
    | Lg


type alias Config msg =
    { variant : Variant
    , appearance : Appearance
    , size : Size
    , icon : Maybe Icon
    , iconRight : Maybe Icon
    , iconOnly : Maybe String
    , loading : Bool
    , block : Bool
    , tooltip : Maybe String
    , disabled : Bool
    , onClick : Maybe msg
    , submit : Bool
    , pressed : Maybe Bool
    , attrs : List (Attribute msg)
    }


type alias Option msg =
    Config msg -> Config msg


defaults : Config msg
defaults =
    { variant = Primary, appearance = Solid, size = Md, icon = Nothing, iconRight = Nothing, iconOnly = Nothing, loading = False, block = False, tooltip = Nothing, disabled = False, onClick = Nothing, submit = False, pressed = Nothing, attrs = [] }


variant : Variant -> Option msg
variant v c =
    { c | variant = v }


appearance : Appearance -> Option msg
appearance a c =
    { c | appearance = a }


size : Size -> Option msg
size s c =
    { c | size = s }


icon : Icon -> Option msg
icon i c =
    { c | icon = Just i }


iconRight : Icon -> Option msg
iconRight i c =
    { c | iconRight = Just i }


{-| Icon-only button; the string is its accessible name (aria-label). -}
iconOnly : String -> Option msg
iconOnly label c =
    { c | iconOnly = Just label }


loading : Bool -> Option msg
loading b c =
    { c | loading = b }


block : Option msg
block c =
    { c | block = True }


{-| Hover message. -}
tooltip : String -> Option msg
tooltip s c =
    { c | tooltip = Just s }


disabled : Bool -> Option msg
disabled b c =
    { c | disabled = b }


onClick : msg -> Option msg
onClick m c =
    { c | onClick = Just m }


submit : Option msg
submit c =
    { c | submit = True }


{-| Toggle button state (aria-pressed). -}
pressed : Bool -> Option msg
pressed b c =
    { c | pressed = Just b }


attrs : List (Attribute msg) -> Option msg
attrs list c =
    { c | attrs = c.attrs ++ list }


variantName : Variant -> String
variantName v =
    case v of
        Primary ->
            "primary"

        Secondary ->
            "secondary"

        Accent ->
            "accent"

        Success ->
            "success"

        Warning ->
            "warning"

        Danger ->
            "danger"

        Info ->
            "info"


{-| The class list a set of options gives (exposed for tests). -}
classes : List (Option msg) -> List String
classes options =
    configClasses (List.foldl (<|) defaults options)


configClasses : Config msg -> List String
configClasses c =
    [ "btn"
    , if c.variant == Primary then "" else "btn-" ++ variantName c.variant
    , case c.appearance of
        Solid ->
            ""

        Outline ->
            "btn-outline"

        Ghost ->
            "btn-ghost"

        Link ->
            "btn-link"
    , case c.size of
        Sm ->
            "btn-sm"

        Md ->
            ""

        Lg ->
            "btn-lg"
    , if c.iconOnly /= Nothing then "btn-icon" else ""
    , if c.block then "btn-block" else ""
    , if c.loading then "is-loading" else ""
    ]
        |> List.filter (not << String.isEmpty)


button : List (Option msg) -> List (Html msg) -> Html msg
button options children =
    let
        c =
            List.foldl (<|) defaults options
    in
    Html.button
        ([ A.type_ (if c.submit then "submit" else "button")
         , cx (configClasses c)
         , maybeAttr (A.attribute "data-tip") c.tooltip
         , attrIf c.loading (aria "busy" "true")
         , maybeAttr (aria "label") c.iconOnly
         , maybeAttr (\b -> aria "pressed" (if b then "true" else "false")) c.pressed
         , A.disabled c.disabled
         , maybeAttr E.onClick c.onClick
         ]
            ++ c.attrs
        )
        (List.filterMap identity [ Maybe.map Icon.view c.icon ] ++ children ++ List.filterMap identity [ Maybe.map Icon.view c.iconRight ])


group : String -> List (Html msg) -> Html msg
group label children =
    Html.div [ A.class "btn-group", role "group", aria "label" label ] children

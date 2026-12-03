module Components.Forms exposing
    ( ChoiceKind(..), FieldOption
    , choiceGroup, describedBy, formAlert, multiSelect, selectField, shell, textArea, textField
    , disabled, error, help, inputType, onBlur, placeholder, required, autocomplete, inputAttrs
    )

{-| Form fields in the design system's styles: label above, help text below; an error replaces the help text.
Disabled greys out label, help and control. Every field needs a unique `id`.
-}

import Components.Icon as Icon
import Components.Util exposing (aria, attrIf, cx, maybeAttr, role)
import Html exposing (Attribute, Html)
import Html.Attributes as A
import Html.Events as E
import Json.Decode as D


type alias Config msg =
    { help : Maybe String
    , error : Maybe String
    , required : Bool
    , disabled : Bool
    , inputType : String
    , placeholder : Maybe String
    , autocomplete : Maybe String
    , onBlur : Maybe msg
    , attrs : List (Attribute msg)
    }


type alias FieldOption msg =
    Config msg -> Config msg


defaults : Config msg
defaults =
    { help = Nothing, error = Nothing, required = False, disabled = False, inputType = "text", placeholder = Nothing, autocomplete = Nothing, onBlur = Nothing, attrs = [] }


help : String -> FieldOption msg
help s c =
    { c | help = Just s }


{-| The (translated) error, if any: `error (Form.err …)`. -}
error : Maybe String -> FieldOption msg
error e c =
    { c | error = e }


required : FieldOption msg
required c =
    { c | required = True }


disabled : Bool -> FieldOption msg
disabled b c =
    { c | disabled = b }


inputType : String -> FieldOption msg
inputType s c =
    { c | inputType = s }


placeholder : String -> FieldOption msg
placeholder s c =
    { c | placeholder = Just s }


autocomplete : String -> FieldOption msg
autocomplete s c =
    { c | autocomplete = Just s }


onBlur : msg -> FieldOption msg
onBlur m c =
    { c | onBlur = Just m }


{-| Extra attributes on the control (min, max, …). -}
inputAttrs : List (Attribute msg) -> FieldOption msg
inputAttrs a c =
    { c | attrs = c.attrs ++ a }


build : List (FieldOption msg) -> Config msg
build =
    List.foldl (<|) defaults


fieldClass : Config msg -> Attribute msg
fieldClass c =
    cx [ "field", if c.error /= Nothing then "is-invalid" else "", if c.disabled then "is-disabled" else "" ]


reqMark : Bool -> List (Html msg)
reqMark req =
    if req then
        [ Html.span [ A.class "req", aria "hidden" "true" ] [ Html.text "*" ] ]

    else
        []


helpAndError : String -> Config msg -> List (Html msg)
helpAndError id c =
    List.filterMap identity
        [ c.help |> Maybe.map (\h -> Html.small [ A.class "field-help", A.id (id ++ "-h") ] [ Html.text h ])
        , c.error |> Maybe.map (\e -> Html.small [ A.class "field-error", A.id (id ++ "-e"), role "alert" ] [ Html.text e ])
        ]


describedBy : String -> { a | help : Maybe String, error : Maybe String } -> Attribute msg
describedBy id c =
    case List.filterMap identity [ Maybe.map (\_ -> id ++ "-h") c.help, Maybe.map (\_ -> id ++ "-e") c.error ] of
        [] ->
            A.classList []

        ids ->
            aria "describedby" (String.join " " ids)


{-| Label + control + help/error, for custom controls. -}
shell : String -> String -> List (FieldOption msg) -> Html msg -> Html msg
shell id label options control =
    let
        c =
            build options
    in
    Html.div [ fieldClass c ] (Html.label [ A.class "field-label", A.for id ] (Html.text label :: reqMark c.required) :: control :: helpAndError id c)


controlAttrs : String -> Config msg -> List (Attribute msg)
controlAttrs id c =
    [ A.id id
    , A.required c.required
    , A.disabled c.disabled
    , aria "invalid" (if c.error /= Nothing then "true" else "false")
    , describedBy id c
    , maybeAttr E.onBlur c.onBlur
    ]
        ++ c.attrs


textField : String -> String -> List (FieldOption msg) -> { value : String, onInput : String -> msg } -> Html msg
textField id label options { value, onInput } =
    let
        c =
            build options
    in
    shell id label options <|
        Html.input
            (controlAttrs id c
                ++ [ A.type_ c.inputType
                   , A.value value
                   , E.onInput onInput
                   , maybeAttr A.placeholder c.placeholder
                   , maybeAttr (A.attribute "autocomplete") c.autocomplete
                   ]
            )
            []


textArea : String -> String -> List (FieldOption msg) -> { value : String, onInput : String -> msg } -> Html msg
textArea id label options { value, onInput } =
    let
        c =
            build options
    in
    shell id label options <|
        Html.textarea (controlAttrs id c ++ [ A.value value, E.onInput onInput, maybeAttr A.placeholder c.placeholder ]) []


{-| Single choice; `placeholder` adds an empty first option. -}
selectField : String -> String -> List (FieldOption msg) -> { value : String, options : List ( String, String ), onInput : String -> msg } -> Html msg
selectField id label options cfg =
    let
        c =
            build options
    in
    shell id label options <|
        Html.select (controlAttrs id c ++ [ E.on "change" (D.map cfg.onInput E.targetValue) ])
            ((c.placeholder |> Maybe.map (\p -> [ Html.option [ A.value "", A.selected (cfg.value == "") ] [ Html.text p ] ]) |> Maybe.withDefault [])
                ++ List.map (\( v, l ) -> Html.option [ A.value v, A.selected (v == cfg.value) ] [ Html.text l ]) cfg.options
            )


multiSelect : String -> String -> List (FieldOption msg) -> { values : List String, options : List ( String, String ), onChange : List String -> msg } -> Html msg
multiSelect id label options cfg =
    let
        c =
            build options
    in
    shell id label options <|
        Html.select (controlAttrs id c ++ [ A.multiple True, E.on "change" (D.map cfg.onChange selectedValues) ])
            (List.map (\( v, l ) -> Html.option [ A.value v, A.selected (List.member v cfg.values) ] [ Html.text l ]) cfg.options)


{-| `target.selectedOptions` (an HTMLCollection) → values. -}
selectedValues : D.Decoder (List String)
selectedValues =
    D.at [ "target", "selectedOptions", "length" ] D.int
        |> D.andThen
            (\n ->
                List.range 0 (n - 1)
                    |> List.map (\i -> D.at [ "target", "selectedOptions", String.fromInt i, "value" ] D.string)
                    |> List.foldr (D.map2 (::)) (D.succeed [])
            )


type ChoiceKind
    = Radio
    | Checkbox
    | Switch


{-| Radio buttons, checkboxes or switches in a fieldset. `selected` holds the checked values (one for radios). -}
choiceGroup :
    String
    -> String
    -> List (FieldOption msg)
    -> { kind : ChoiceKind, options : List { value : String, label : String, disabled : Bool }, selected : List String, onChange : List String -> msg }
    -> Html msg
choiceGroup name legend options cfg =
    let
        c =
            build options

        toggle v =
            if cfg.kind == Radio then
                [ v ]

            else if List.member v cfg.selected then
                List.filter ((/=) v) cfg.selected

            else
                cfg.selected ++ [ v ]
    in
    Html.fieldset [ fieldClass c, A.disabled c.disabled ]
        (Html.legend [ A.class "field-label" ] (Html.text legend :: reqMark c.required)
            :: List.map
                (\o ->
                    Html.label [ cx [ "check", if cfg.kind == Switch then "switch" else "" ] ]
                        [ Html.input
                            [ A.type_ (if cfg.kind == Radio then "radio" else "checkbox")
                            , attrIf (cfg.kind == Switch) (role "switch")
                            , A.name name
                            , A.value o.value
                            , A.checked (List.member o.value cfg.selected)
                            , A.disabled (c.disabled || o.disabled)
                            , aria "invalid" (if c.error /= Nothing then "true" else "false")
                            , E.onCheck (\_ -> cfg.onChange (toggle o.value))
                            ]
                            []
                        , Html.text o.label
                        ]
                )
                cfg.options
            ++ helpAndError name c
        )


{-| Shown on top of a form while it has (touched) invalid fields. -}
formAlert : { title : String, text : String } -> Int -> Html msg
formAlert texts count =
    if count == 0 then
        Html.text ""

    else
        Html.div [ A.class "alert alert-danger form-alert show", role "alert" ]
            [ Icon.view Icon.Alert
            , Html.div [] [ Html.span [ A.class "alert-title" ] [ Html.text texts.title ], Html.p [] [ Html.text texts.text ] ]
            ]

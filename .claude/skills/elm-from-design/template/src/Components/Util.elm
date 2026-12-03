module Components.Util exposing (aria, attrIf, cx, insideClass, insideId, keyInfo, KeyInfo, maybeAttr, none, role, styleVar)

{-| Small helpers shared by the components.
-}

import Html exposing (Attribute, Html)
import Html.Attributes as A
import Json.Decode as D exposing (Decoder)


{-| Joins the non-empty class names. -}
cx : List String -> Attribute msg
cx names =
    A.class (String.join " " (List.filter (not << String.isEmpty) names))


aria : String -> String -> Attribute msg
aria name value =
    A.attribute ("aria-" ++ name) value


role : String -> Attribute msg
role =
    A.attribute "role"


none : Attribute msg
none =
    A.classList []


attrIf : Bool -> Attribute msg -> Attribute msg
attrIf ok attr =
    if ok then
        attr

    else
        none


maybeAttr : (a -> Attribute msg) -> Maybe a -> Attribute msg
maybeAttr f m =
    Maybe.map f m |> Maybe.withDefault none


{-| Sets a CSS custom property inline (e.g. "--ar"). -}
styleVar : String -> String -> Attribute msg
styleVar name value =
    A.attribute "style" (name ++ ":" ++ value)


type alias KeyInfo =
    { key : String, shift : Bool, ctrl : Bool, meta : Bool }


keyInfo : Decoder KeyInfo
keyInfo =
    D.map4 KeyInfo
        (D.field "key" D.string)
        (D.field "shiftKey" D.bool)
        (D.field "ctrlKey" D.bool)
        (D.field "metaKey" D.bool)


{-| Decodes True when the DOM node at `field` (e.g. "target") is inside an element with this id. -}
insideId : String -> String -> Decoder Bool
insideId field id =
    D.field field (ancestor (D.field "id" D.string |> D.map ((==) id)))


{-| Decodes True when the DOM node at `field` is inside an element with this class. -}
insideClass : String -> String -> Decoder Bool
insideClass field cls =
    D.field field (ancestor (D.field "className" D.string |> D.map (String.words >> List.member cls)))


ancestor : Decoder Bool -> Decoder Bool
ancestor test =
    D.oneOf
        [ D.null False
        , D.oneOf [ test, D.succeed False ]
            |> D.andThen
                (\hit ->
                    if hit then
                        D.succeed True

                    else
                        D.oneOf [ D.field "parentNode" (D.lazy (\_ -> ancestor test)), D.succeed False ]
                )
        ]

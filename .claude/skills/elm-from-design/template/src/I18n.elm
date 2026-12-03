module I18n exposing (I18n, Texts, Translator, decoder, empty, interpolate, page, t, tp, withLanguage)

{-| i18next-compatible JSON texts: nested keys, `{{x}}` interpolation, `_one`/`_other` plurals, `ns:key`
namespaces and fallback nb → en. Shared texts are the `common` namespace (src/i18n/locales/<lang>.json); each page
folder adds its own (src/Pages/<Page>/<lang>.json → namespace `<page>`). A missing key renders as the key itself.
-}

import Dict exposing (Dict)
import Json.Decode as D exposing (Decoder)
import Store.Language as Language exposing (Language)


{-| language → flat key ("ns:a.b.c") → text -}
type alias Texts =
    Dict String (Dict String String)


type alias I18n =
    { lang : Language, texts : Texts }


empty : I18n
empty =
    { lang = Language.Nb, texts = Dict.empty }


withLanguage : Language -> I18n -> I18n
withLanguage lang i18n =
    { i18n | lang = lang }


{-| Decodes `{ ns: { lang: { nested json } } }` (what main.js passes as flags). -}
decoder : Decoder Texts
decoder =
    D.dict (D.dict nested)
        |> D.map
            (\byNs ->
                Dict.foldl
                    (\ns byLang acc ->
                        Dict.foldl
                            (\lang pairs acc2 ->
                                let
                                    entries =
                                        List.map (\( k, v ) -> ( ns ++ ":" ++ k, v )) pairs
                                in
                                Dict.update lang (\m -> Just (Dict.union (Dict.fromList entries) (Maybe.withDefault Dict.empty m))) acc2
                            )
                            acc
                            byLang
                    )
                    Dict.empty
                    byNs
            )


type Node
    = Leaf String
    | Branch (List ( String, Node ))


nested : Decoder (List ( String, String ))
nested =
    nodeDecoder |> D.map (flatten "")


nodeDecoder : Decoder Node
nodeDecoder =
    D.oneOf
        [ D.map Leaf D.string
        , D.map (Leaf << String.fromFloat) D.float
        , D.map Branch (D.keyValuePairs (D.lazy (\_ -> nodeDecoder)))
        ]


flatten : String -> Node -> List ( String, String )
flatten prefix node =
    case node of
        Leaf s ->
            [ ( prefix, s ) ]

        Branch kids ->
            List.concatMap (\( k, v ) -> flatten (if prefix == "" then k else prefix ++ "." ++ k) v) kids


qualify : String -> String
qualify key =
    if String.contains ":" key then
        key

    else
        "common:" ++ key


lookup : I18n -> String -> Maybe String
lookup i18n key =
    [ Language.toString i18n.lang, "nb", "en" ]
        |> List.filterMap (\l -> Dict.get l i18n.texts |> Maybe.andThen (Dict.get key))
        |> List.head


{-| Plain text by key ("ns:key", or "key" in common). -}
t : I18n -> String -> String
t i18n key =
    tp i18n key []


{-| Text with `{{param}}` values. A `count` param picks `key_one` / `key_other`. -}
tp : I18n -> String -> List ( String, String ) -> String
tp i18n key0 params =
    let
        key =
            qualify key0

        plural =
            case List.filter (\( k, _ ) -> k == "count") params of
                ( _, n ) :: _ ->
                    if n == "1" then
                        [ key ++ "_one", key ++ "_other" ]

                    else
                        [ key ++ "_other" ]

                [] ->
                    []

        found =
            (plural ++ [ key ]) |> List.filterMap (lookup i18n) |> List.head
    in
    case found of
        Just s ->
            interpolate params s

        Nothing ->
            key0


interpolate : List ( String, String ) -> String -> String
interpolate params s =
    List.foldl (\( k, v ) acc -> String.replace ("{{" ++ k ++ "}}") v acc) s params


{-| A page's translator: keys are looked up in the page namespace unless they name one (`common:actions.save`). -}
type alias Translator =
    { t : String -> String
    , tp : String -> List ( String, String ) -> String
    , lang : Language
    }


page : String -> I18n -> Translator
page ns i18n =
    let
        q key =
            if String.contains ":" key then
                key

            else
                ns ++ ":" ++ key
    in
    { t = \key -> tp i18n (q key) []
    , tp = \key params -> tp i18n (q key) params
    , lang = i18n.lang
    }

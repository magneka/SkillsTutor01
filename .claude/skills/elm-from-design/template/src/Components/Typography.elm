module Components.Typography exposing (fontSpecimen, richText)

{-| Font specimens, and inline rich text from translations (<strong>, <em>, <code>, <a href>).
-}

import Html exposing (Html)
import Html.Attributes as A
import Regex


weightName : Int -> String
weightName w =
    case w of
        100 ->
            "Thin"

        200 ->
            "ExtraLight"

        300 ->
            "Light"

        400 ->
            "Regular"

        500 ->
            "Medium"

        600 ->
            "SemiBold"

        700 ->
            "Bold"

        800 ->
            "ExtraBold"

        900 ->
            "Black"

        _ ->
            ""


{-| Shows a font in every available weight, with italics. -}
fontSpecimen : { family : String, role : String, weights : List Int, sample : String } -> Html msg
fontSpecimen cfg =
    let
        ff =
            A.style "font-family" ("'" ++ cfg.family ++ "'")

        line w italic =
            Html.div [ ff, A.style "font-weight" (String.fromInt w), A.style "font-style" (if italic then "italic" else "normal") ]
                [ Html.small [] [ Html.text (String.fromInt w ++ " " ++ (if italic then "Italic" else weightName w)) ], Html.span [] [ Html.text cfg.sample ] ]
    in
    Html.div [ A.class "font-card" ]
        [ Html.h3 [ A.class "mt-0" ] [ Html.text cfg.family ]
        , Html.p [ A.class "font-role" ] [ Html.text cfg.role ]
        , Html.div [ A.class "specimen", ff ] [ Html.text "Aa Gg 123" ]
        , Html.div [ A.class "weights" ] (List.concatMap (\w -> [ line w False, line w True ]) cfg.weights)
        ]


tagRe : Regex.Regex
tagRe =
    Regex.fromString "<(strong|em|code|a)(?:\\s+href=\"([^\"]*)\")?>(.*?)</\\1>" |> Maybe.withDefault Regex.never


{-| Renders the few inline tags translations may use; everything else stays plain text. -}
richText : String -> List (Html msg)
richText s =
    let
        go rest matches =
            case matches of
                [] ->
                    [ Html.text rest ]

                m :: more ->
                    let
                        before =
                            String.left (m.index - (String.length s - String.length rest)) rest

                        after =
                            String.dropLeft (String.length before + String.length m.match) rest

                        inner =
                            List.drop 2 m.submatches |> List.head |> Maybe.andThen identity |> Maybe.withDefault ""

                        node =
                            case m.submatches of
                                (Just "strong") :: _ ->
                                    Html.strong [] [ Html.text inner ]

                                (Just "em") :: _ ->
                                    Html.em [] [ Html.text inner ]

                                (Just "code") :: _ ->
                                    Html.code [] [ Html.text inner ]

                                (Just "a") :: href :: _ ->
                                    Html.a [ A.href (Maybe.withDefault "#" href) ] [ Html.text inner ]

                                _ ->
                                    Html.text m.match
                    in
                    Html.text before :: node :: go after more
    in
    go s (Regex.find tagRe s)

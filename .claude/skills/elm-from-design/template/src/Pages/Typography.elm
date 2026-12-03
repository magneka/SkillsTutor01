module Pages.Typography exposing (fonts, view)

import Components.Typography as T
import Dict
import Html exposing (Html)
import Html.Attributes as A
import I18n
import Pages.Section exposing (demo, pageShell)
import Shared exposing (Shared)
import Config exposing (Fonts)


{-| One card per distinct family, with its roles. -}
fonts : Fonts -> List { family : String, roles : List String, weights : List Int }
fonts f =
    [ ( "body", Just f.body ), ( "heading", Just f.heading ), ( "nav", Just f.nav ), ( "accent", f.accent ), ( "mono", Just f.mono ) ]
        |> List.filterMap (\( role, fam ) -> Maybe.map (\x -> ( role, x )) fam)
        |> List.foldl
            (\( role, fam ) acc ->
                if List.any (\( x, _ ) -> x == fam) acc then
                    List.map (\( x, rs ) -> if x == fam then ( x, rs ++ [ role ] ) else ( x, rs )) acc

                else
                    acc ++ [ ( fam, [ role ] ) ]
            )
            []
        |> List.map
            (\( fam, roles ) ->
                { family = fam
                , roles = roles
                , weights =
                    case Dict.get fam f.weights of
                        Just (w :: ws) ->
                            w :: ws

                        _ ->
                            [ 300, 400, 500, 600, 700 ]
                }
            )


view : Shared -> Html msg
view shared =
    let
        tr =
            I18n.page "typography" shared.i18n

        f =
            shared.config.fonts
    in
    pageShell (tr.t "title") (if f.note == "" then Nothing else Just f.note) <|
        List.map
            (\x ->
                T.fontSpecimen
                    { family = x.family
                    , role = String.join " · " (List.map (\r -> tr.t ("r." ++ r)) x.roles)
                    , weights = x.weights
                    , sample = if List.member "mono" x.roles then "const x = await fetch(url); // 0O 1lI {}" else "The quick brown fox jumps over the lazy dog"
                    }
            )
            (fonts f)
            ++ [ demo (Just (tr.t "headings"))
                    [ Html.h1 [] [ Html.text (tr.t "h1") ]
                    , Html.h2 [] [ Html.text (tr.t "h2") ]
                    , Html.h3 [] [ Html.text (tr.t "h3") ]
                    , Html.h4 [] [ Html.text (tr.t "h4") ]
                    , Html.h5 [] [ Html.text (tr.t "h5") ]
                    , Html.h6 [] [ Html.text (tr.t "h6") ]
                    , Html.p [ A.class "lead" ] [ Html.text (tr.t "lead") ]
                    , Html.p [] (T.richText (tr.t "body"))
                    , Html.blockquote [] [ Html.text (tr.t "quote") ]
                    ]
               , demo (Just (tr.t "code"))
                    [ Html.pre [] [ Html.code [] [ Html.text ("-- " ++ tr.t "code" ++ "\nprimary : Config -> String\nprimary config =\n    Theme.color config \"primary\"") ] ] ]
               ]

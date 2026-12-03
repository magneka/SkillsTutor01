module Theme exposing (apply, color, fontsUrl, vars)

{-| Computes every CSS variable from the config (raw design-system vars first, then scales from the base colours)
and hands them to main.js, which sets them on <html>.
-}

import Config exposing (Config)
import Dict exposing (Dict)
import Json.Encode as E
import Ports
import Regex
import Theme.Color as C
import Url


families : List String
families =
    [ "primary", "secondary", "accent", "extra1", "extra2", "success", "warning", "danger", "info" ]


color : Config -> String -> String
color config name =
    Dict.get name config.colors |> Maybe.withDefault "#888888"


serifRe : Regex.Regex
serifRe =
    Regex.fromStringWith { caseInsensitive = True, multiline = False } "serif|slab|garamond|playfair|merriweather|lora|bitter|georgia" |> Maybe.withDefault Regex.never


stack : String -> Bool -> String
stack family mono =
    let
        fall =
            if mono then
                "ui-monospace, 'Cascadia Code', Consolas, monospace"

            else if Regex.contains serifRe family && not (String.contains "sans" (String.toLower family)) then
                "Georgia, serif"

            else
                "system-ui, -apple-system, 'Segoe UI', sans-serif"
    in
    if String.isEmpty family then
        fall

    else
        "'" ++ String.replace "'" "" family ++ "', " ++ fall


{-| All theme variables, in the order they are applied (later wins). -}
vars : Config -> List ( String, String )
vars config =
    let
        c =
            color config

        text =
            c "text"

        familyVars n =
            let
                sc =
                    C.scale (c n)

                at k =
                    Dict.get k sc |> Maybe.withDefault (c n)
            in
            [ ( "--" ++ n, at 500 ) ]
                ++ List.filterMap (\k -> if k == 500 || k == 700 then Nothing else Just ( "--" ++ n ++ "-" ++ String.fromInt k, at k )) C.steps
                ++ [ ( "--" ++ n ++ "-fg", C.onColor (at 500) (if C.isDark text then text else "#111111") )
                   , ( "--" ++ n ++ "-700", C.ensureContrast (at 700) (at 50) 4.5 )
                   ]

        f =
            config.fonts

        r =
            config.shape.radius

        primary700 =
            C.scale (c "primary") |> Dict.get 700 |> Maybe.withDefault (c "primary")
    in
    config.vars
        ++ List.concatMap familyVars families
        ++ [ ( "--bg", c "bg" )
           , ( "--surface", c "surface" )
           , ( "--surface-2", C.mix (c "surface") text 0.04 )
           , ( "--text", text )
           , ( "--muted", C.ensureContrast (c "muted") (c "surface") 4.5 )
           , ( "--border", c "border" )
           , ( "--link", C.ensureContrast (c "primary") (c "bg") 4.5 )
           , ( "--link-hover", C.ensureContrast primary700 (c "bg") 4.5 )
           , ( "--primary-text", C.ensureContrast (c "primary") (c "surface") 4.5 )
           , ( "--focus", C.ensureContrast (c "primary") (c "bg") 3 )
           , ( "--focus-ring", C.mix (c "primary") (c "bg") 0.75 )
           , ( "--font-body", stack f.body False )
           , ( "--font-heading", stack f.heading False )
           , ( "--font-nav", stack f.nav False )
           , ( "--font-mono", stack f.mono True )
           , ( "--font-accent", stack (Maybe.withDefault f.heading f.accent) False )
           , ( "--body-weight", String.fromInt f.bodyWeight )
           , ( "--heading-weight", String.fromInt f.headingWeight )
           , ( "--radius", "min(" ++ r ++ ", 20px)" )
           , ( "--radius-sm", "calc(min(" ++ r ++ ", 20px) * .5)" )
           , ( "--radius-lg", "min(" ++ config.shape.radiusLg ++ ", 28px)" )
           , ( "--btn-radius", config.shape.btnRadius )
           , ( "--input-radius", config.shape.inputRadius )
           ]


{-| Google Fonts URL for the configured families (weights from the design system when known). -}
fontsUrl : Config -> String
fontsUrl config =
    let
        f =
            config.fonts

        fams =
            [ f.body, f.heading, f.nav ] ++ List.filterMap identity [ f.accent ] ++ [ f.mono ] |> unique

        weights fam =
            case Dict.get fam f.weights of
                Just (w :: ws) ->
                    w :: ws

                _ ->
                    [ 300, 400, 500, 600, 700 ]

        one fam =
            let
                w =
                    List.map String.fromInt (weights fam)
            in
            String.replace "%20" "+" (Url.percentEncode fam) ++ ":" ++ String.join "," (w ++ List.map (\x -> x ++ "i") w)
    in
    "https://fonts.googleapis.com/css?family=" ++ String.join "|" (List.map one fams) ++ "&display=swap"


unique : List String -> List String
unique =
    List.foldl (\x acc -> if List.member x acc || String.isEmpty x then acc else acc ++ [ x ]) []


apply : Config -> Cmd msg
apply config =
    Ports.applyTheme
        (E.object
            [ ( "vars", E.list (\( k, v ) -> E.list E.string [ k, v ]) (vars config) )
            , ( "indicator", E.string config.indicator )
            , ( "fontsUrl", E.string (fontsUrl config) )
            , ( "title", E.string (config.brand.name ++ " Design System") )
            ]
        )

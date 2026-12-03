module ThemeTest exposing (suite)

import Config
import Dict
import Expect
import Test exposing (Test, describe, test)
import Theme
import Theme.Color as C


suite : Test
suite =
    describe "Theme"
        [ test "parses and normalises colours" <|
            \_ ->
                [ C.hex "#fff", C.hex "#405b06", C.hex "rgb(64, 91, 6)", C.hex "rgba(64 91 6 / .5)", C.hex "not a colour" ]
                    |> Expect.equal [ "#FFFFFF", "#405B06", "#405B06", "#405B06", "not a colour" ]
        , test "mixes colours" <|
            \_ -> Expect.equal (C.mix "#000000" "#FFFFFF" 0.5) "#808080"
        , test "contrast of black on white is 21" <|
            \_ -> Expect.within (Expect.Absolute 0.01) 21 (C.contrast "#000" "#fff")
        , test "scale: 500 is the base, lighter and darker steps around it" <|
            \_ ->
                let
                    sc =
                        C.scale "#405B06"
                in
                Expect.all
                    [ \s -> Expect.equal (Dict.get 500 s) (Just "#405B06")
                    , \s -> Expect.equal (Dict.size s) 10
                    , \s -> Expect.greaterThan (C.lum (Dict.get 500 s |> Maybe.withDefault "")) (C.lum (Dict.get 50 s |> Maybe.withDefault ""))
                    , \s -> Expect.lessThan (C.lum (Dict.get 500 s |> Maybe.withDefault "")) (C.lum (Dict.get 900 s |> Maybe.withDefault ""))
                    ]
                    sc
        , test "ensureContrast reaches the ratio" <|
            \_ -> Expect.atLeast 4.5 (C.contrast (C.ensureContrast "#FFF1A9" "#FFFFFF" 4.5) "#FFFFFF")
        , test "onColor picks white on dark and dark on light" <|
            \_ -> Expect.equal [ C.onColor "#262C03" "#111111", C.onColor "#FFF1A9" "#111111" ] [ "#FFFFFF", "#111111" ]
        , test "vars: --primary is the config colour and radius is capped" <|
            \_ ->
                let
                    v =
                        Dict.fromList (Theme.vars Config.default)
                in
                Expect.equal [ Dict.get "--primary" v, Dict.get "--radius" v ] [ Just "#405B06", Just "min(8px, 20px)" ]
        , test "vars: raw design-system vars come first and are overridden" <|
            \_ ->
                let
                    c =
                        Config.default
                in
                Theme.vars { c | vars = [ ( "--primary", "#000000" ), ( "--space-1", "4px" ) ] }
                    |> Dict.fromList
                    |> (\v -> Expect.equal [ Dict.get "--primary" v, Dict.get "--space-1" v ] [ Just "#405B06", Just "4px" ])
        , test "fonts URL lists each family once with weights and italics" <|
            \_ ->
                let
                    c =
                        Config.default

                    f =
                        c.fonts
                in
                Theme.fontsUrl { c | fonts = { f | body = "Open Sans", heading = "Open Sans", nav = "Open Sans", mono = "JetBrains Mono", weights = Dict.fromList [ ( "Open Sans", [ 400, 700 ] ) ] } }
                    |> Expect.equal "https://fonts.googleapis.com/css?family=Open+Sans:400,700,400i,700i|JetBrains+Mono:300,400,500,600,700,300i,400i,500i,600i,700i&display=swap"
        ]

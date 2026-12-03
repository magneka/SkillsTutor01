module I18nTest exposing (suite, sample)

import Expect
import I18n exposing (I18n)
import Json.Decode as D
import Store.Language exposing (Language(..))
import Test exposing (Test, describe, test)


sample : Language -> I18n
sample lang =
    let
        json =
            """
            { "common": { "nb": { "app": { "home": "Hjem" }, "table": { "rowsCount_one": "{{count}} rad", "rowsCount_other": "{{count}} rader" }, "onlyNb": "bare nb", "lang": { "en": "Engelsk" } },
                          "nn": { "app": { "home": "Heim" }, "table": { "rowsCount_one": "{{count}} rad", "rowsCount_other": "{{count}} rader" } },
                          "en": { "app": { "home": "Home" }, "table": { "rowsCount_one": "{{count}} row", "rowsCount_other": "{{count}} rows" }, "onlyEn": "only en" } },
              "buttons": { "nb": { "title": "Knapper", "tip": "Knapp: {{name}}" }, "en": { "title": "Buttons", "tip": "Button: {{name}}" } } }
            """
    in
    { lang = lang, texts = D.decodeString I18n.decoder json |> Result.withDefault I18n.empty.texts }


suite : Test
suite =
    describe "I18n"
        [ test "nested keys in the common namespace" <|
            \_ -> Expect.equal (List.map (\l -> I18n.t (sample l) "app.home") [ Nb, Nn, En ]) [ "Hjem", "Heim", "Home" ]
        , test "page namespace and interpolation" <|
            \_ ->
                let
                    tr =
                        I18n.page "buttons" (sample En)
                in
                Expect.equal [ tr.t "title", tr.tp "tip" [ ( "name", "primary" ) ], tr.t "common:app.home" ] [ "Buttons", "Button: primary", "Home" ]
        , test "plurals pick _one / _other from count" <|
            \_ ->
                Expect.equal
                    [ I18n.tp (sample Nb) "table.rowsCount" [ ( "count", "1" ) ], I18n.tp (sample Nb) "table.rowsCount" [ ( "count", "10 000" ) ] ]
                    [ "1 rad", "10 000 rader" ]
        , test "falls back nb then en, and shows the key when missing" <|
            \_ ->
                Expect.equal [ I18n.t (sample Nn) "onlyNb", I18n.t (sample Nn) "onlyEn", I18n.t (sample En) "missing.key", I18n.t (sample Nn) "buttons:title" ]
                    [ "bare nb", "only en", "missing.key", "Knapper" ]
        ]

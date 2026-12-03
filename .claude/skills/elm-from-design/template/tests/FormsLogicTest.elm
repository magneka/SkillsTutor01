module FormsLogicTest exposing (suite)

import Dict
import Expect
import Form
import I18nTest
import Pages.Forms.Logic as Profile
import Pages.Modals.Logic as Invite
import Set
import Store.Forms as Forms exposing (Value(..))
import Store.Language exposing (Language(..))
import Test exposing (Test, describe, test)


valid : Forms.Values
valid =
    Dict.union
        (Dict.fromList
            [ ( "name", Text "Kari Nordmann" ), ( "email", Text "kari@example.com" ), ( "password", Text "hemmelig1" ), ( "start", Text "2025-01-01" )
            , ( "country", Text "no" ), ( "members", Many [ "Ada Lovelace" ] ), ( "message", Text "Hei, dette er en melding." ), ( "contact", Text "email" ), ( "terms", Many [ "yes" ] )
            ]
        )
        Profile.initial


suite : Test
suite =
    describe "Form validation"
        [ test "empty profile: every required field has an error" <|
            \_ ->
                Profile.validate Profile.initial
                    |> Dict.keys
                    |> Expect.equal [ "contact", "country", "email", "members", "message", "name", "password", "start", "terms" ]
        , test "filled profile is valid" <|
            \_ -> Expect.equal (Profile.validate valid) Dict.empty
        , test "errors carry i18n keys and params" <|
            \_ ->
                Profile.validate (Dict.union (Dict.fromList [ ( "name", Text "K" ), ( "email", Text "kari@" ), ( "team", Text "900" ), ( "phone", Text "12" ), ( "website", Text "nettside" ) ]) valid)
                    |> Expect.equal
                        (Dict.fromList
                            [ ( "name", { key = "form.minLength", params = [ ( "n", "2" ) ] } )
                            , ( "email", Form.error "form.email" )
                            , ( "team", { key = "form.range", params = [ ( "min", "1" ), ( "max", "500" ) ] } )
                            , ( "phone", Form.error "form.pattern" )
                            , ( "website", Form.error "form.pattern" )
                            ]
                        )
        , test "errors are shown only for touched fields, translated" <|
            \_ ->
                let
                    store =
                        Forms.init

                    touched =
                        Set.fromList [ "name" ]

                    i18n =
                        I18nTest.sample Nb
                in
                Expect.equal ( Form.errorCount Profile.form store touched, Form.err i18n Profile.form store touched "email" ) ( 1, Nothing )
        , test "save button state follows validity (draft in the store)" <|
            \_ ->
                let
                    store =
                        Forms.init |> Forms.update (Forms.UpdateDraft "profile" valid)
                in
                Expect.equal ( Form.isValid Profile.form Forms.init, Form.isValid Profile.form store ) ( False, True )
        , test "invite form" <|
            \_ ->
                Expect.equal
                    ( Invite.validate Invite.form.initial |> Dict.keys
                    , Invite.validate (Dict.fromList [ ( "name", Text "Ola" ), ( "email", Text "ola@example.no" ), ( "role", Text "admin" ) ])
                    )
                    ( [ "email", "name", "role" ], Dict.empty )
        ]

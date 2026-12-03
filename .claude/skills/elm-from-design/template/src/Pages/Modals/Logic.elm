module Pages.Modals.Logic exposing (form, validate)

{-| The invite form shown in a modal. -}

import Dict
import Form exposing (Errors, Form)
import Regex
import Store.Forms exposing (Value(..), Values)


form : Form
form =
    { id = "invite", initial = Dict.fromList [ ( "name", Text "" ), ( "email", Text "" ), ( "role", Text "" ) ], validate = validate }


validate : Values -> Errors
validate v =
    let
        s k =
            Form.getText k v

        emailOk =
            Regex.contains (Regex.fromString "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$" |> Maybe.withDefault Regex.never) (s "email")
    in
    [ ( "name", if String.length (String.trim (s "name")) < 2 then Just (if s "name" == "" then Form.error "form.required" else { key = "form.minLength", params = [ ( "n", "2" ) ] }) else Nothing )
    , ( "email", if not emailOk then Just (Form.error (if s "email" == "" then "form.required" else "form.email")) else Nothing )
    , ( "role", if s "role" == "" then Just (Form.error "form.choose") else Nothing )
    ]
        |> List.filterMap (\( k, e ) -> Maybe.map (Tuple.pair k) e)
        |> Dict.fromList

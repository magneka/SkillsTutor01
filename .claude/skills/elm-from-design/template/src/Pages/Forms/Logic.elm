module Pages.Forms.Logic exposing (columns, form, initial, people, validate)

{-| The profile form: initial values and validation (returns `common:form.*` keys for every invalid field). -}

import Dict
import Form exposing (Error, Errors, Form)
import Regex
import Store.Forms exposing (Value(..), Values)


initial : Values
initial =
    Dict.fromList
        [ ( "name", Text "" ), ( "email", Text "" ), ( "password", Text "" ), ( "phone", Text "" ), ( "team", Text "5" ), ( "start", Text "" ), ( "website", Text "" )
        , ( "country", Text "" ), ( "skills", Many [] ), ( "members", Many [] ), ( "message", Text "" ), ( "contact", Text "" )
        , ( "interests", Many [] ), ( "prefs", Many [] ), ( "terms", Many [] )
        ]


form : Form
form =
    { id = "profile", initial = initial, validate = validate }


people : List String
people =
    [ "Ada Lovelace", "Alan Turing", "Grace Hopper", "Margaret Hamilton", "Barbara Liskov", "Dennis Ritchie", "Radia Perlman", "Katherine Johnson", "Donald Knuth", "Hedy Lamarr" ]


columns : List String
columns =
    [ "id", "name", "role", "status", "projects", "joined", "email", "phone", "location" ]


re : String -> Regex.Regex
re s =
    Regex.fromString s |> Maybe.withDefault Regex.never


emailRe : Regex.Regex
emailRe =
    re "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"


minLength : Int -> Error
minLength n =
    { key = "form.minLength", params = [ ( "n", String.fromInt n ) ] }


validate : Values -> Errors
validate v =
    let
        s k =
            Form.getText k v

        l k =
            Form.getList k v

        name =
            String.trim (s "name")

        team =
            String.toFloat (s "team")

        message =
            s "message"

        rules =
            [ ( "name", if name == "" then Just (Form.error "form.required") else if String.length name < 2 then Just (minLength 2) else Nothing )
            , ( "email", if String.trim (s "email") == "" then Just (Form.error "form.required") else if not (Regex.contains emailRe (s "email")) then Just (Form.error "form.email") else Nothing )
            , ( "password", if s "password" == "" then Just (Form.error "form.required") else if String.length (s "password") < 8 then Just (minLength 8) else Nothing )
            , ( "phone", if s "phone" /= "" && not (Regex.contains (re "^[0-9 +]{8,}$") (s "phone")) then Just (Form.error "form.pattern") else Nothing )
            , ( "team"
              , case team of
                    Just n ->
                        if n < 1 || n > 500 then Just { key = "form.range", params = [ ( "min", "1" ), ( "max", "500" ) ] } else Nothing

                    Nothing ->
                        Just { key = "form.range", params = [ ( "min", "1" ), ( "max", "500" ) ] }
              )
            , ( "start", if s "start" == "" then Just (Form.error "form.required") else Nothing )
            , ( "website", if s "website" /= "" && not (Regex.contains (re "^https?://\\S+\\.\\S+") (s "website")) then Just (Form.error "form.pattern") else Nothing )
            , ( "country", if s "country" == "" then Just (Form.error "form.choose") else Nothing )
            , ( "members", if List.isEmpty (l "members") then Just (Form.error "form.chooseOne") else Nothing )
            , ( "message", if String.length (String.trim message) < 10 then Just (if message == "" then Form.error "form.required" else minLength 10) else Nothing )
            , ( "contact", if s "contact" == "" then Just (Form.error "form.choose") else Nothing )
            , ( "terms", if not (List.member "yes" (l "terms")) then Just (Form.error "form.terms") else Nothing )
            ]
    in
    rules |> List.filterMap (\( k, e ) -> Maybe.map (Tuple.pair k) e) |> Dict.fromList

module Form exposing (Error, Errors, Form, State, err, error, errorCount, getList, getText, init, isValid, many, save, set, text, touch, touchAll, values, visibleErrors)

{-| Form helper: values live in the forms store (drafts) while you type, so a half-filled form is still there when
you come back. Errors are shown only for touched fields; `isValid` drives the disabled state of the save button.
A validator returns an i18n key (in `common:form.*`) plus params for every invalid field.
-}

import Dict exposing (Dict)
import I18n exposing (I18n)
import Set exposing (Set)
import Store.Forms as Forms exposing (Value(..), Values)


type alias Error =
    { key : String, params : List ( String, String ) }


type alias Errors =
    Dict String Error


type alias Form =
    { id : String
    , initial : Values
    , validate : Values -> Errors
    }


{-| Page-local state: which fields have been touched. -}
type alias State =
    Set String


init : State
init =
    Set.empty


error : String -> Error
error key =
    { key = key, params = [] }


text : String -> Value
text =
    Text


many : List String -> Value
many =
    Many


values : Form -> Forms.Model -> Values
values form store =
    Forms.draft form.id form.initial store


getText : String -> Values -> String
getText key vals =
    case Dict.get key vals of
        Just (Text s) ->
            s

        _ ->
            ""


getList : String -> Values -> List String
getList key vals =
    case Dict.get key vals of
        Just (Many xs) ->
            xs

        _ ->
            []


{-| Changing a field updates the draft in the store and marks the field touched. -}
set : Form -> Forms.Model -> String -> Value -> State -> ( State, Forms.Msg )
set form store key value state =
    ( Set.insert key state, Forms.UpdateDraft form.id (Dict.insert key value (values form store)) )


touch : String -> State -> State
touch =
    Set.insert


touchAll : Form -> State
touchAll form =
    Set.fromList (Dict.keys form.initial)


isValid : Form -> Forms.Model -> Bool
isValid form store =
    Dict.isEmpty (form.validate (values form store))


visibleErrors : Form -> Forms.Model -> State -> Errors
visibleErrors form store state =
    form.validate (values form store) |> Dict.filter (\k _ -> Set.member k state)


errorCount : Form -> Forms.Model -> State -> Int
errorCount form store state =
    Dict.size (visibleErrors form store state)


{-| The translated message for a field, if it is touched and invalid. -}
err : I18n -> Form -> Forms.Model -> State -> String -> Maybe String
err i18n form store state key =
    Dict.get key (visibleErrors form store state)
        |> Maybe.map (\e -> I18n.tp i18n ("common:" ++ e.key) e.params)


save : Form -> Forms.Model -> Forms.Msg
save form store =
    Forms.Save form.id (values form store)

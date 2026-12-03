module Store.Forms exposing (Model, Msg(..), Value(..), Values, draft, init, update)

{-| The forms slice: what the user is typing, kept per form id, so a half-filled form is still there after
leaving the page and coming back; and the last saved values per form.
-}

import Dict exposing (Dict)


type Value
    = Text String
    | Many (List String)


type alias Values =
    Dict String Value


type alias Model =
    { drafts : Dict String Values
    , saved : Dict String Values
    }


init : Model
init =
    { drafts = Dict.empty, saved = Dict.empty }


type Msg
    = UpdateDraft String Values
    | Save String Values
      -- back to the initial values (reset button)
    | Reset String
      -- throw away unsaved typing, back to the last saved values (cancel button)
    | Discard String


update : Msg -> Model -> Model
update msg model =
    case msg of
        UpdateDraft id values ->
            { model | drafts = Dict.insert id values model.drafts }

        Save id values ->
            { model | saved = Dict.insert id values model.saved, drafts = Dict.insert id values model.drafts }

        Reset id ->
            { model | drafts = Dict.remove id model.drafts }

        Discard id ->
            case Dict.get id model.saved of
                Just saved ->
                    { model | drafts = Dict.insert id saved model.drafts }

                Nothing ->
                    { model | drafts = Dict.remove id model.drafts }


{-| The current values of a form: its initial values overlaid with the draft. -}
draft : String -> Values -> Model -> Values
draft id initial model =
    Dict.union (Dict.get id model.drafts |> Maybe.withDefault Dict.empty) initial

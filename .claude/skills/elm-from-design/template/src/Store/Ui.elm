module Store.Ui exposing (Model, Msg(..), Toast, ToastKind(..), init, kindClass, update)

{-| The ui slice: the full-page loading overlay and the toast stack.
-}

import Process
import Task


type ToastKind
    = Info
    | Success
    | Warning
    | Danger


type alias Toast =
    { id : Int, kind : ToastKind, text : String }


type alias Model =
    { overlay : Maybe String
    , toasts : List Toast
    , nextId : Int
    }


init : Model
init =
    { overlay = Nothing, toasts = [], nextId = 1 }


type Msg
    = ShowOverlay String
    | HideOverlay
    | ShowToast ToastKind String
    | Dismiss Int


{-| Toasts close themselves after 3.5 s (newest on top). -}
update : Msg -> Model -> ( Model, Cmd Msg )
update msg model =
    case msg of
        ShowOverlay text ->
            ( { model | overlay = Just text }, Cmd.none )

        HideOverlay ->
            ( { model | overlay = Nothing }, Cmd.none )

        ShowToast kind text ->
            ( { model | toasts = { id = model.nextId, kind = kind, text = text } :: model.toasts, nextId = model.nextId + 1 }
            , Process.sleep 3500 |> Task.perform (\_ -> Dismiss model.nextId)
            )

        Dismiss id ->
            ( { model | toasts = List.filter (\t -> t.id /= id) model.toasts }, Cmd.none )


kindClass : ToastKind -> String
kindClass kind =
    case kind of
        Info ->
            ""

        Success ->
            "toast-success"

        Warning ->
            "toast-warning"

        Danger ->
            "toast-danger"

module Effect exposing (Effect(..), batch, map, none, toast)

{-| What a page asks the app to do besides changing its own model: talk to a store, show a toast or the overlay,
navigate, or run a command. Main turns effects into store updates and commands.
-}

import Store.Board as Board
import Store.Forms as Forms
import Store.Table as Table
import Store.Ui as Ui


type Effect msg
    = None
    | Batch (List (Effect msg))
    | Cmd (Cmd msg)
    | Ui Ui.Msg
    | Forms Forms.Msg
    | Table Table.Msg
    | Board Board.Msg
    | Navigate String


none : Effect msg
none =
    None


batch : List (Effect msg) -> Effect msg
batch =
    Batch


toast : Ui.ToastKind -> String -> Effect msg
toast kind text =
    Ui (Ui.ShowToast kind text)


map : (a -> b) -> Effect a -> Effect b
map f effect =
    case effect of
        None ->
            None

        Batch list ->
            Batch (List.map (map f) list)

        Cmd cmd ->
            Cmd (Cmd.map f cmd)

        Ui m ->
            Ui m

        Forms m ->
            Forms m

        Table m ->
            Table m

        Board m ->
            Board m

        Navigate url ->
            Navigate url

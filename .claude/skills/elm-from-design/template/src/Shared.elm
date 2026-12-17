module Shared exposing (Shared, asset)

{-| Read-only context every page and component view gets: config, the applied theme, texts and the stores.
-}

import Config exposing (Config)
import Dict exposing (Dict)
import I18n exposing (I18n)
import Route exposing (Route)
import Store.Board as Board
import Store.Forms as Forms
import Store.Table as Table


type alias Shared =
    { config : Config
    , theme : Dict String String
    , i18n : I18n
    , route : Route
    , forms : Forms.Model
    , table : Table.Model
    , board : Board.Model
    , year : Int
    , base : String
    }


{-| URL of a file in public/ (respects Vite's base URL). -}
asset : Shared -> String -> String
asset shared file =
    shared.base ++ file

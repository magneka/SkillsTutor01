port module Ports exposing (applyTheme, copyText, download, scrollIntoView, setLanguage)

{-| The only JavaScript the app needs (see main.js). Everything else is Elm.
-}

import Json.Encode as E


{-| { vars : [[name, value]], indicator, fontsUrl, title } -}
port applyTheme : E.Value -> Cmd msg


{-| Sets <html lang>. -}
port setLanguage : String -> Cmd msg


port copyText : String -> Cmd msg


port scrollIntoView : String -> Cmd msg


{-| { url, name } -}
port download : E.Value -> Cmd msg

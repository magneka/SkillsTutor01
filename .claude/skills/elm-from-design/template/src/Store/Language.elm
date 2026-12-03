module Store.Language exposing (Language(..), all, fromString, locale, toString)

{-| The language slice: nb (default), nn and en. The current language lives in the model (Main) and every text,
number, date and sort order follows it without a reload.
-}


type Language
    = Nb
    | Nn
    | En


all : List Language
all =
    [ Nb, Nn, En ]


toString : Language -> String
toString lang =
    case lang of
        Nb ->
            "nb"

        Nn ->
            "nn"

        En ->
            "en"


fromString : String -> Maybe Language
fromString s =
    case s of
        "nb" ->
            Just Nb

        "nn" ->
            Just Nn

        "en" ->
            Just En

        _ ->
            Nothing


{-| BCP 47 locale, as in Intl. -}
locale : Language -> String
locale lang =
    case lang of
        Nb ->
            "nb-NO"

        Nn ->
            "nn-NO"

        En ->
            "en-GB"

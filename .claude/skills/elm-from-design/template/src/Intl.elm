module Intl exposing (collationKey, compact, compare, dateMedium, dateNumeric, decimal, fixed, int, monthsNarrow)

{-| Locale-aware formatting and sorting for nb, nn and en (the subset of Intl the app needs, in pure Elm):

  - Sorting: nb/nn put Æ Ø Å after Z and treat "Aa" as Å; en sorts Å with A and Æ as "ae". Case-insensitive,
    digits compare as numbers (like `Intl.Collator(locale, { sensitivity: 'base', numeric: true })`).
  - Numbers: nb/nn "1 234 567,89" (no-break space), en-GB "1,234,567.89".
  - Dates: nb/nn "15. jan. 2025" / "15.1.2025", en-GB "15 Jan 2025" / "15/01/2025".

-}

import Store.Language exposing (Language(..))



-- NUMBERS


separators : Language -> ( String, String )
separators lang =
    case lang of
        En ->
            ( ",", "." )

        _ ->
            ( "\u{00A0}", "," )


group : String -> String -> String
group sep digits =
    let
        go s acc =
            if String.length s <= 3 then
                s :: acc

            else
                go (String.dropRight 3 s) (String.right 3 s :: acc)
    in
    String.join sep (go digits [])


{-| Whole number with grouping. -}
int : Language -> Int -> String
int lang n =
    let
        ( g, _ ) =
            separators lang
    in
    (if n < 0 then "-" else "") ++ group g (String.fromInt (abs n))


{-| Exactly `decimals` fraction digits. -}
fixed : Language -> Int -> Float -> String
fixed lang decimals x =
    let
        ( g, d ) =
            separators lang

        factor =
            10 ^ decimals

        scaled =
            round (abs x * toFloat factor)

        whole =
            scaled // factor

        frac =
            String.padLeft decimals '0' (String.fromInt (modBy factor scaled))
    in
    (if x < 0 && scaled /= 0 then "-" else "")
        ++ group g (String.fromInt whole)
        ++ (if decimals > 0 then d ++ frac else "")


{-| At most `maxDecimals` fraction digits (trailing zeros dropped). -}
decimal : Language -> Int -> Float -> String
decimal lang maxDecimals x =
    let
        ( _, d ) =
            separators lang

        s =
            fixed lang maxDecimals x
    in
    if maxDecimals == 0 || not (String.contains d s) then
        s

    else
        let
            trimmed =
                dropTrailing '0' s
        in
        if String.endsWith d trimmed then
            String.dropRight (String.length d) trimmed

        else
            trimmed


dropTrailing : Char -> String -> String
dropTrailing c s =
    if String.endsWith (String.fromChar c) s then
        dropTrailing c (String.dropRight 1 s)

    else
        s


{-| Compact notation: nb "1,2 mill.", en "1.2M". -}
compact : Language -> Float -> String
compact lang x =
    let
        ( div, nbSuffix, enSuffix ) =
            if abs x >= 1.0e9 then
                ( 1.0e9, "\u{00A0}mrd.", "B" )

            else if abs x >= 1.0e6 then
                ( 1.0e6, "\u{00A0}mill.", "M" )

            else if abs x >= 1.0e3 then
                ( 1.0e3, "k", "K" )

            else
                ( 1, "", "" )
    in
    decimal lang 1 (x / div)
        ++ (if lang == En then enSuffix else nbSuffix)



-- DATES


monthsShort : Language -> List String
monthsShort lang =
    case lang of
        En ->
            [ "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec" ]

        Nb ->
            [ "jan.", "feb.", "mar.", "apr.", "mai", "jun.", "jul.", "aug.", "sep.", "okt.", "nov.", "des." ]

        Nn ->
            [ "jan.", "feb.", "mars", "apr.", "mai", "juni", "juli", "aug.", "sep.", "okt.", "nov.", "des." ]


monthsNarrow : Language -> List String
monthsNarrow _ =
    [ "J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D" ]


parseIso : String -> Maybe ( Int, Int, Int )
parseIso iso =
    case String.split "-" (String.left 10 iso) |> List.map String.toInt of
        [ Just y, Just m, Just d ] ->
            Just ( y, m, d )

        _ ->
            Nothing


{-| ISO date (yyyy-mm-dd) with a short month name. -}
dateMedium : Language -> String -> String
dateMedium lang iso =
    case parseIso iso of
        Just ( y, m, d ) ->
            let
                month =
                    monthsShort lang |> List.drop (m - 1) |> List.head |> Maybe.withDefault ""
            in
            if lang == En then
                String.fromInt d ++ " " ++ month ++ " " ++ String.fromInt y

            else
                String.fromInt d ++ ". " ++ month ++ " " ++ String.fromInt y

        Nothing ->
            iso


{-| ISO date (yyyy-mm-dd) in the locale's numeric form. -}
dateNumeric : Language -> String -> String
dateNumeric lang iso =
    case parseIso iso of
        Just ( y, m, d ) ->
            if lang == En then
                String.padLeft 2 '0' (String.fromInt d) ++ "/" ++ String.padLeft 2 '0' (String.fromInt m) ++ "/" ++ String.fromInt y

            else
                String.fromInt d ++ "." ++ String.fromInt m ++ "." ++ String.fromInt y

        Nothing ->
            iso



-- SORTING


{-| A sort key: compare two keys with `Basics.compare` to get the locale's order. Compute it once per value. -}
collationKey : Language -> String -> List Int
collationKey lang s =
    keyChars lang (String.toList (String.toLower s)) []
        |> List.reverse


{-| Locale-aware comparison of two strings (prefer `collationKey` when sorting many values). -}
compare : Language -> String -> String -> Order
compare lang a b =
    Basics.compare (collationKey lang a) (collationKey lang b)


letter : Char -> Int
letter c =
    Char.toCode c - Char.toCode 'a' + 10


keyChars : Language -> List Char -> List Int -> List Int
keyChars lang chars acc =
    case chars of
        [] ->
            acc

        c :: rest ->
            if Char.isDigit c then
                let
                    run =
                        c :: takeWhile Char.isDigit rest

                    digits =
                        List.map (\x -> Char.toCode x - 48) (dropZeros run)
                in
                keyChars lang (List.drop (List.length run - 1) rest) (List.reverse (5 :: List.length digits :: digits) ++ acc)

            else if lang /= En && c == 'a' && List.head rest == Just 'a' then
                keyChars lang (List.drop 1 rest) (38 :: acc)

            else
                keyChars lang rest (List.reverse (charKey lang c) ++ acc)


dropZeros : List Char -> List Char
dropZeros run =
    case run of
        '0' :: (_ :: _) as more ->
            dropZeros more

        _ ->
            run


takeWhile : (a -> Bool) -> List a -> List a
takeWhile ok list =
    case list of
        x :: xs ->
            if ok x then
                x :: takeWhile ok xs

            else
                []

        [] ->
            []


charKey : Language -> Char -> List Int
charKey lang c =
    if c >= 'a' && c <= 'z' then
        [ letter c ]

    else if c == ' ' || c == '\t' || c == '\n' then
        [ 1 ]

    else
        case ( lang, c ) of
            ( En, 'æ' ) ->
                [ letter 'a', letter 'e' ]

            ( En, 'ø' ) ->
                [ letter 'o' ]

            ( En, 'ü' ) ->
                [ letter 'u' ]

            ( _, 'ß' ) ->
                [ letter 's', letter 's' ]

            ( En, _ ) ->
                if String.contains (String.fromChar c) "åäáàâã" then
                    [ letter 'a' ]

                else
                    accented c

            ( _, _ ) ->
                if c == 'æ' || c == 'ä' then
                    [ 36 ]

                else if c == 'ø' || c == 'ö' then
                    [ 37 ]

                else if c == 'å' then
                    [ 38 ]

                else if c == 'ü' then
                    [ letter 'y' ]

                else
                    accented c


accented : Char -> List Int
accented c =
    let
        s =
            String.fromChar c
    in
    if String.contains s "áàâã" then
        [ letter 'a' ]

    else if String.contains s "éèêë" then
        [ letter 'e' ]

    else if String.contains s "íìîï" then
        [ letter 'i' ]

    else if String.contains s "óòôõö" then
        [ letter 'o' ]

    else if String.contains s "úùûü" then
        [ letter 'u' ]

    else if String.contains s "ýÿ" then
        [ letter 'y' ]

    else if c == 'ñ' then
        [ letter 'n' ]

    else if c == 'ç' then
        [ letter 'c' ]

    else if c == 'ð' then
        [ letter 'd' ]

    else if Char.isAlpha c then
        [ 1000 + Char.toCode c ]

    else
        [ 2 ]

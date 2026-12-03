module Store.DemoData exposing (Person, departments, generate)

{-| Deterministic demo data that shows locale-sensitive sorting (Æ Ø Å, Aa), decimals and dates.
-}

import Array exposing (Array)


type alias Person =
    { id : Int
    , name : String
    , city : String
    , department : String
    , salary : Float
    , started : String
    , active : Bool
    }


first : Array String
first =
    Array.fromList [ "Åse", "Øystein", "Ærlend", "Anders", "Aase", "Zara", "Bjørn", "Kåre", "Ola", "Kari", "Émile", "Ingrid", "Søren", "Nils", "Aud", "Ådne", "Yngve", "Ørjan", "Mari", "Leif" ]


last : Array String
last =
    Array.fromList [ "Ødegård", "Ås", "Aasen", "Æsøy", "Andersen", "Zahl", "Berg", "Dahl", "Haugen", "Hansen", "Østby", "Larsen", "Ørsta", "Ågotnes", "Olsen", "Våge", "Nordmann", "Brøndbo", "Lie", "Aamodt" ]


cities : Array String
cities =
    Array.fromList [ "Ålesund", "Tromsø", "Bærum", "Bodø", "Oslo", "Ørsta", "Arendal", "Zürich", "Øvre Eiker", "Bergen", "Ås", "Aalborg", "Stavanger", "Trondheim", "Åndalsnes" ]


departments : List String
departments =
    [ "Utvikling", "Design", "Salg", "Økonomi", "Ledelse", "Kundeservice" ]


{-| `count` rows from a linear congruential generator (same numbers as the React template's generator). -}
generate : Int -> Int -> List Person
generate count seed =
    let
        depts =
            Array.fromList departments

        go i s acc =
            if i > count then
                List.reverse acc

            else
                let
                    ( r1, s1 ) =
                        next s

                    ( r2, s2 ) =
                        next s1

                    ( r3, s3 ) =
                        next s2

                    ( r4, s4 ) =
                        next s3

                    ( r5, s5 ) =
                        next s4

                    ( r6, s6 ) =
                        next s5

                    ( r7, s7 ) =
                        next s6

                    person =
                        { id = i
                        , name = pick first r1 ++ " " ++ pick last r2
                        , city = pick cities r3
                        , department = pick depts r4
                        , salary = toFloat (round ((420000 + r5 * 980000) * 100)) / 100
                        , started = isoDate (startMs + toFloat (floor (r6 * spanMs)))
                        , active = r7 > 0.2
                        }
                in
                go (i + 1) s7 (person :: acc)
    in
    go 1 seed []


next : Int -> ( Float, Int )
next s =
    let
        s2 =
            modBy 4294967296 (s * 1664525 + 1013904223)
    in
    ( toFloat s2 / 4294967296, s2 )


pick : Array String -> Float -> String
pick arr r =
    Array.get (floor (r * toFloat (Array.length arr))) arr |> Maybe.withDefault ""


{-| 2012-01-01 and the span to 2025-12-31, in ms since the epoch (UTC). -}
startMs : Float
startMs =
    1325376000000


spanMs : Float
spanMs =
    441763200000


{-| Civil date from ms since the epoch (UTC), as yyyy-mm-dd. -}
isoDate : Float -> String
isoDate ms =
    let
        z =
            floor (ms / 86400000) + 719468

        era =
            floor (toFloat z / 146097)

        doe =
            z - era * 146097

        yoe =
            (doe - doe // 1460 + doe // 36524 - doe // 146096) // 365

        doy =
            doe - (365 * yoe + yoe // 4 - yoe // 100)

        mp =
            (5 * doy + 2) // 153

        d =
            doy - (153 * mp + 2) // 5 + 1

        m =
            if mp < 10 then
                mp + 3

            else
                mp - 9

        y =
            yoe
                + era
                * 400
                + (if m <= 2 then
                    1

                   else
                    0
                  )

        two n =
            String.padLeft 2 '0' (String.fromInt n)
    in
    String.fromInt y ++ "-" ++ two m ++ "-" ++ two d

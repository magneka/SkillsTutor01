module IntlTest exposing (suite)

import Expect
import Intl
import Store.Language exposing (Language(..))
import Test exposing (Test, describe, test)


nbsp : String
nbsp =
    "\u{00A0}"


sortBy : Language -> List String -> List String
sortBy lang =
    List.sortBy (Intl.collationKey lang)


suite : Test
suite =
    describe "Intl"
        [ test "integers with grouping" <|
            \_ -> Expect.equal [ Intl.int Nb 10000, Intl.int En 10000, Intl.int Nb 999, Intl.int En -1234567 ] [ "10" ++ nbsp ++ "000", "10,000", "999", "-1,234,567" ]
        , test "fixed decimals" <|
            \_ -> Expect.equal [ Intl.fixed Nb 2 1234567.891, Intl.fixed En 2 0.5, Intl.fixed Nn 2 420000 ] [ "1" ++ nbsp ++ "234" ++ nbsp ++ "567,89", "0.50", "420" ++ nbsp ++ "000,00" ]
        , test "decimal drops trailing zeros" <|
            \_ -> Expect.equal [ Intl.decimal Nb 1 4.7, Intl.decimal En 1 5.0, Intl.decimal En 2 1.25 ] [ "4,7", "5", "1.25" ]
        , test "compact" <|
            \_ -> Expect.equal [ Intl.compact Nb 1240000, Intl.compact En 1240000, Intl.compact En 1500 ] [ "1,2" ++ nbsp ++ "mill.", "1.2M", "1.5K" ]
        , test "dates" <|
            \_ ->
                Expect.equal [ Intl.dateMedium Nb "2025-01-15", Intl.dateMedium En "2025-01-15", Intl.dateNumeric Nb "2025-01-05", Intl.dateNumeric En "2025-01-05" ]
                    [ "15. jan. 2025", "15 Jan 2025", "5.1.2025", "05/01/2025" ]
        , test "nb: Æ Ø Å after Z, Aa = Å" <|
            \_ ->
                sortBy Nb [ "Åse", "Zara", "Aase", "Ørjan", "Ærlend", "Anders", "bjørn" ]
                    |> Expect.equal [ "Anders", "bjørn", "Zara", "Ærlend", "Ørjan", "Åse", "Aase" ]
        , test "en: Å with A, Æ as ae, Ø as o" <|
            \_ ->
                sortBy En [ "Åse", "Zara", "Ørjan", "Ærlend", "Anders", "Oslo", "Émile" ]
                    |> Expect.equal [ "Ærlend", "Anders", "Åse", "Émile", "Ørjan", "Oslo", "Zara" ]
        , test "numbers inside text compare as numbers, case is ignored" <|
            \_ -> sortBy Nb [ "item 10", "Item 9", "item 100" ] |> Expect.equal [ "Item 9", "item 10", "item 100" ]
        ]

module Theme.Color exposing (Rgb, contrast, ensureContrast, hex, isDark, lum, mix, onColor, parse, scale, steps, toHex)

{-| Colour math: same algorithm as the design-system build, so edited config colours give identical scales.
-}

import Dict exposing (Dict)


type alias Rgb =
    { r : Float, g : Float, b : Float, a : Float }


parse : String -> Maybe Rgb
parse input =
    let
        s =
            String.toLower (String.trim input)
    in
    if String.startsWith "#" s then
        parseHex (String.dropLeft 1 s)

    else if String.startsWith "rgb" s && String.endsWith ")" s then
        parseRgb s

    else
        Nothing


parseHex : String -> Maybe Rgb
parseHex h0 =
    let
        len =
            String.length h0

        h =
            if len <= 4 then
                String.toList h0 |> List.concatMap (\c -> [ c, c ]) |> String.fromList

            else
                h0

        byte i =
            hexByte (String.slice i (i + 2) h)
    in
    if len < 3 || len > 8 || not (String.all Char.isHexDigit h0) then
        Nothing

    else
        Maybe.map3 (\r g b -> { r = r, g = g, b = b, a = if String.length h == 8 then Maybe.withDefault 255 (byte 6) / 255 else 1 })
            (byte 0)
            (byte 2)
            (byte 4)


hexByte : String -> Maybe Float
hexByte s =
    let
        digit c =
            String.indexes (String.fromChar c) "0123456789abcdef" |> List.head
    in
    case String.toList s of
        [ a, b ] ->
            Maybe.map2 (\x y -> toFloat (x * 16 + y)) (digit a) (digit b)

        _ ->
            Nothing


parseRgb : String -> Maybe Rgb
parseRgb s =
    let
        inner =
            s |> String.split "(" |> List.drop 1 |> String.join "(" |> String.dropRight 1

        num v =
            if String.endsWith "%" v then
                String.toFloat (String.dropRight 1 v) |> Maybe.map (\x -> x * 2.55)

            else
                String.toFloat v

        parts =
            inner
                |> String.map (\c -> if c == ',' || c == '/' then ' ' else c)
                |> String.words
                |> List.filterMap num
    in
    case parts of
        [ r, g, b ] ->
            Just { r = r, g = g, b = b, a = 1 }

        [ r, g, b, a ] ->
            Just { r = r, g = g, b = b, a = if a > 1 then a / 255 else a }

        _ ->
            Nothing


toHex : { a | r : Float, g : Float, b : Float } -> String
toHex { r, g, b } =
    "#" ++ byteHex r ++ byteHex g ++ byteHex b


byteHex : Float -> String
byteHex v =
    let
        n =
            round (clamp 0 255 v)

        d i =
            String.slice i (i + 1) "0123456789ABCDEF"
    in
    d (n // 16) ++ d (modBy 16 n)


{-| Normalises any parseable colour to upper-case #RRGGBB (unparseable input is returned unchanged). -}
hex : String -> String
hex c =
    parse c |> Maybe.map toHex |> Maybe.withDefault c


mix : String -> String -> Float -> String
mix a b t =
    case ( parse a, parse b ) of
        ( Just x, Just y ) ->
            toHex { r = x.r + (y.r - x.r) * t, g = x.g + (y.g - x.g) * t, b = x.b + (y.b - x.b) * t }

        _ ->
            a


lum : String -> Float
lum c =
    case parse c of
        Just p ->
            let
                f v0 =
                    let
                        v =
                            v0 / 255
                    in
                    if v <= 0.03928 then
                        v / 12.92

                    else
                        ((v + 0.055) / 1.055) ^ 2.4
            in
            0.2126 * f p.r + 0.7152 * f p.g + 0.0722 * f p.b

        Nothing ->
            0


contrast : String -> String -> Float
contrast a b =
    let
        x =
            lum a

        y =
            lum b
    in
    (max x y + 0.05) / (min x y + 0.05)


isDark : String -> Bool
isDark c =
    lum c < 0.18


{-| White or the given dark text colour, whichever reads better on `bg`. -}
onColor : String -> String -> String
onColor bg dark =
    if contrast bg "#FFFFFF" >= contrast bg dark then
        "#FFFFFF"

    else
        dark


{-| Darkens (or lightens on dark backgrounds) `fg` until it reaches `minRatio` against `bg`. -}
ensureContrast : String -> String -> Float -> String
ensureContrast fg bg minRatio =
    if contrast fg bg >= minRatio then
        hex fg

    else
        let
            target =
                if isDark bg then
                    "#FFFFFF"

                else
                    "#000000"

            go t =
                if t > 1 then
                    target

                else
                    let
                        c =
                            mix fg target t
                    in
                    if contrast c bg >= minRatio then
                        c

                    else
                        go (t + 0.05)
        in
        go 0.05


steps : List Int
steps =
    [ 50, 100, 200, 300, 400, 500, 600, 700, 800, 900 ]


{-| 50–900 shades: lighter steps mix with white, darker with black. -}
scale : String -> Dict Int String
scale c =
    [ ( 50, "#fff", 0.92 ), ( 100, "#fff", 0.84 ), ( 200, "#fff", 0.68 ), ( 300, "#fff", 0.48 ), ( 400, "#fff", 0.24 ), ( 600, "#000", 0.14 ), ( 700, "#000", 0.3 ), ( 800, "#000", 0.46 ), ( 900, "#000", 0.62 ) ]
        |> List.map (\( k, to, t ) -> ( k, mix c to t ))
        |> (::) ( 500, hex c )
        |> Dict.fromList

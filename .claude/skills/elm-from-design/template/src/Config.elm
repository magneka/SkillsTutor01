module Config exposing (Brand, Colors, Config, Fonts, NavItem, Shape, Surface, decoder, default)

{-| The one place to change colours, fonts, shape, table page sizes and languages: src/design.config.json
(passed in as a flag by main.js and decoded here).
-}

import Dict exposing (Dict)
import Json.Decode as D exposing (Decoder)


type alias Config =
    { brand : Brand
    , colors : Colors
    , fonts : Fonts
    , shape : Shape
    , indicator : String
    , nav : List NavItem
    , surfaces : List Surface
    , sources : List ( String, String )
    , pageSizes : List Int
    , defaultPageSize : Int
    , demoRows : Int
    , defaultLanguage : String
    , languages : List String
    , vars : List ( String, String )
    }


type alias Brand =
    { name : String, slug : String, tagline : String, source : Maybe String, logo : Maybe String, logoFooter : Maybe String, footerLogoOnDark : Bool }


type alias Colors =
    Dict String String


type alias Fonts =
    { body : String, heading : String, nav : String, mono : String, accent : Maybe String, bodyWeight : Int, headingWeight : Int, note : String, weights : Dict String (List Int) }


type alias Shape =
    { radius : String, radiusLg : String, btnRadius : String, inputRadius : String }


type alias NavItem =
    { label : String, children : List String }


type alias Surface =
    { kind : String, label : Maybe String, className : String, bg : String, fg : String }


withDefault : a -> Decoder a -> Decoder a
withDefault fallback dec =
    D.oneOf [ dec, D.succeed fallback ]


field : String -> a -> Decoder a -> Decoder a
field name fallback dec =
    withDefault fallback (D.field name (withDefault fallback dec))


nullable : String -> Decoder (Maybe String)
nullable name =
    field name Nothing (D.nullable D.string)


andMap : Decoder a -> Decoder (a -> b) -> Decoder b
andMap =
    D.map2 (|>)


decoder : Decoder Config
decoder =
    D.succeed Config
        |> andMap (field "brand" default.brand brandDecoder)
        |> andMap (field "colors" default.colors (D.dict D.string))
        |> andMap (field "fonts" default.fonts fontsDecoder)
        |> andMap (field "shape" default.shape shapeDecoder)
        |> andMap (field "header" "bar" (D.field "indicator" D.string))
        |> andMap (field "nav" [] (D.list navDecoder))
        |> andMap (field "surfaces" [] (D.list surfaceDecoder))
        |> andMap (field "sources" [] (D.keyValuePairs D.string))
        |> andMap (field "table" default.pageSizes (D.field "pageSizes" (D.list D.int)))
        |> andMap (field "table" default.defaultPageSize (D.field "defaultPageSize" D.int))
        |> andMap (field "table" default.demoRows (D.field "demoRows" D.int))
        |> andMap (field "i18n" "nb" (D.field "defaultLanguage" D.string))
        |> andMap (field "i18n" default.languages (D.field "languages" (D.list D.string)))
        |> andMap (field "vars" [] (D.keyValuePairs D.string))


brandDecoder : Decoder Brand
brandDecoder =
    D.map7 Brand
        (field "name" "Brand" D.string)
        (field "slug" "brand" D.string)
        (field "tagline" "" D.string)
        (nullable "source")
        (nullable "logo")
        (nullable "logoFooter")
        (field "footerLogoOnDark" False D.bool)


fontsDecoder : Decoder Fonts
fontsDecoder =
    D.succeed Fonts
        |> andMap (field "body" "Inter" D.string)
        |> andMap (field "heading" "Inter" D.string)
        |> andMap (field "nav" "Inter" D.string)
        |> andMap (field "mono" "JetBrains Mono" D.string)
        |> andMap (nullable "accent")
        |> andMap (field "bodyWeight" 400 D.int)
        |> andMap (field "headingWeight" 700 D.int)
        |> andMap (field "note" "" D.string)
        |> andMap (field "weights" Dict.empty (D.dict (D.list D.int)))


shapeDecoder : Decoder Shape
shapeDecoder =
    D.map4 Shape
        (field "radius" "8px" D.string)
        (field "radiusLg" "12px" D.string)
        (field "btnRadius" "6px" D.string)
        (field "inputRadius" "6px" D.string)


navDecoder : Decoder NavItem
navDecoder =
    D.map2 NavItem (field "label" "" D.string) (field "children" [] (D.list D.string))


surfaceDecoder : Decoder Surface
surfaceDecoder =
    D.map5 Surface
        (field "kind" "card" D.string)
        (nullable "label")
        (field "className" "surface" D.string)
        (field "bg" "" D.string)
        (field "fg" "" D.string)


{-| Used when a field is missing, and in tests. -}
default : Config
default =
    { brand = { name = "Brand", slug = "brand", tagline = "", source = Nothing, logo = Nothing, logoFooter = Nothing, footerLogoOnDark = False }
    , colors =
        Dict.fromList
            [ ( "primary", "#405B06" ), ( "secondary", "#262C03" ), ( "accent", "#FFF1A9" ), ( "extra1", "#748849" ), ( "extra2", "#A9C273" )
            , ( "success", "#2E7D32" ), ( "warning", "#B26A00" ), ( "danger", "#C62828" ), ( "info", "#1565C0" )
            , ( "bg", "#FFFFF2" ), ( "surface", "#FFFFFF" ), ( "text", "#000000" ), ( "muted", "#61615C" ), ( "border", "#D1D1C6" )
            ]
    , fonts = { body = "Inter", heading = "Inter", nav = "Inter", mono = "JetBrains Mono", accent = Nothing, bodyWeight = 400, headingWeight = 700, note = "", weights = Dict.empty }
    , shape = { radius = "8px", radiusLg = "12px", btnRadius = "6px", inputRadius = "6px" }
    , indicator = "bar"
    , nav = []
    , surfaces = []
    , sources = []
    , pageSizes = [ 10, 50, 100 ]
    , defaultPageSize = 10
    , demoRows = 10000
    , defaultLanguage = "nb"
    , languages = [ "nb", "nn", "en" ]
    , vars = []
    }

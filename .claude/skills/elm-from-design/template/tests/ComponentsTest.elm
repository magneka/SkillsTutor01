module ComponentsTest exposing (suite)

import Components.Buttons as B
import Components.Grid as G
import Components.Icon as Icon
import Components.Modal as Modal
import Components.Panels as P
import Components.Spinner as Spinner
import Components.Table as Table
import Components.Tabs as Tabs
import Expect
import Html
import Html.Attributes
import I18nTest
import Store.Language exposing (Language(..))
import Test exposing (Test, describe, test)
import Test.Html.Event as Event
import Test.Html.Query as Q
import Test.Html.Selector as S


type Msg
    = Clicked
    | Picked String
    | Page Int


suite : Test
suite =
    describe "Components"
        [ test "button classes from options" <|
            \_ ->
                Expect.equal
                    [ B.classes [], B.classes [ B.variant B.Danger, B.appearance B.Outline, B.size B.Sm, B.iconOnly "Slett", B.block, B.loading True ] ]
                    [ [ "btn" ], [ "btn", "btn-danger", "btn-outline", "btn-sm", "btn-icon", "btn-block", "is-loading" ] ]
        , test "button renders label, tooltip, aria and click" <|
            \_ ->
                B.button [ B.iconOnly "Rediger", B.icon Icon.Edit, B.tooltip "Rediger", B.onClick Clicked ] []
                    |> Q.fromHtml
                    |> Expect.all
                        [ Q.has [ S.attribute (Html.Attributes.attribute ("aria-" ++ "label") "Rediger"), S.class "btn-icon" ]
                        , Q.find [ S.class "i-edit" ] >> Q.has [ S.class "icon" ]
                        , Event.simulate Event.click >> Event.expect Clicked
                        ]
        , test "submit button and disabled state" <|
            \_ -> B.button [ B.submit, B.disabled True ] [ Html.text "Lagre" ] |> Q.fromHtml |> Q.has [ S.attribute (Html.Attributes.type_ "submit"), S.disabled True, S.text "Lagre" ]
        , test "grid column classes" <|
            \_ ->
                Expect.equal [ G.colClasses [], G.colClasses [ G.xs 12, G.md 6, G.offset "md" 3 ], G.colClasses [ G.auto "xs", G.equal "lg" ] ]
                    [ "col", "col-12 col-md-6 offset-md-3", "col-auto col-lg" ]
        , test "panel variant, surface, title and footer" <|
            \_ ->
                P.panel [ P.panelVariant P.SoftAccent, P.surface 2, P.title "Profil", P.panelIcon Icon.User, P.footer [ Html.text "Bunn" ] ] [ Html.text "Innhold" ]
                    |> Q.fromHtml
                    |> Expect.all
                        [ Q.has [ S.classes [ "panel", "panel-soft-accent", "surface-2" ] ]
                        , Q.find [ S.class "panel-header" ] >> Q.has [ S.text "Profil" ]
                        , Q.find [ S.class "panel-footer" ] >> Q.has [ S.text "Bunn" ]
                        ]
        , test "alerts: role, and a dismiss button only when dismissible" <|
            \_ ->
                Expect.all
                    [ \_ -> P.alert P.ADanger [ P.alertTitle "Feil", P.dismissible "Lukk" Clicked ] [ Html.text "Noe gikk galt" ] |> Q.fromHtml |> Q.find [ S.class "alert-close" ] |> Event.simulate Event.click |> Event.expect Clicked
                    , \_ -> P.alert P.ADanger [] [] |> Q.fromHtml |> Q.has [ S.attribute (Html.Attributes.attribute "role" "alert") ]
                    , \_ -> P.alert P.AInfo [] [ Html.text "Info" ] |> Q.fromHtml |> Q.findAll [ S.class "alert-close" ] |> Q.count (Expect.equal 0)
                    ]
                    ()
        , test "jumbotron: full width hero uses h1 inside a container" <|
            \_ -> P.jumbotron [ P.full, P.jumboVariant P.JSoft ] "Hei" [] |> Q.fromHtml |> Expect.all [ Q.has [ S.classes [ "jumbotron", "jumbotron-soft", "jumbotron-full" ] ], Q.find [ S.class "container-xl" ] >> Q.find [ S.tag "h1" ] >> Q.has [ S.text "Hei" ] ]
        , test "tabs: arrow keys skip disabled tabs and wrap" <|
            \_ ->
                let
                    items =
                        [ { id = "a", label = "A", content = [], disabled = False }, { id = "b", label = "B", content = [], disabled = True }, { id = "c", label = "C", content = [], disabled = False } ]
                in
                Expect.equal [ Tabs.keyTarget items "a" "ArrowRight", Tabs.keyTarget items "c" "ArrowRight", Tabs.keyTarget items "a" "End", Tabs.keyTarget items "a" "x" ] [ Just "c", Just "a", Just "c", Nothing ]
        , test "tabs render ARIA roles and only the active panel" <|
            \_ ->
                Tabs.view { id = "t", label = "Faner", variant = Tabs.Pills, color = Tabs.Accent, items = [ { id = "a", label = "A", content = [ Html.text "Panel A" ], disabled = False }, { id = "b", label = "B", content = [ Html.text "Panel B" ], disabled = False } ], active = "b", onSelect = Picked }
                    |> Q.fromHtml
                    |> Expect.all
                        [ Q.has [ S.classes [ "tabs", "tabs-pills", "tabs-accent" ] ]
                        , Q.find [ S.id "t-t-b" ] >> Q.has [ S.attribute (Html.Attributes.attribute ("aria-" ++ "selected") "true") ]
                        , Q.has [ S.text "Panel B" ]
                        , Q.hasNot [ S.text "Panel A" ]
                        , Q.find [ S.id "t-t-a" ] >> Event.simulate Event.click >> Event.expect (Picked "a")
                        ]
        , test "modal: native dialog driven by data-open" <|
            \_ ->
                Modal.modal { open = True, title = "Tittel", onClose = Clicked, large = True, closeLabel = "Lukk", footer = [ Html.text "Fot" ], class = "" } [ Html.text "Innhold" ]
                    |> Q.fromHtml
                    |> Expect.all
                        [ Q.has [ S.tag "dialog", S.classes [ "modal", "modal-lg" ], S.attribute (Html.Attributes.attribute ("data-" ++ "open") "true") ]
                        , Q.find [ S.class "modal-header" ] >> Q.find [ S.tag "button" ] >> Event.simulate Event.click >> Event.expect Clicked
                        ]
        , test "spinner and overlay" <|
            \_ ->
                Expect.all
                    [ \_ -> Spinner.spinner [ Spinner.size Spinner.Lg, Spinner.color Spinner.Accent, Spinner.label "Laster" ] |> Q.fromHtml |> Q.has [ S.classes [ "spinner", "spinner-lg", "spinner-accent" ], S.attribute (Html.Attributes.attribute ("aria-" ++ "label") "Laster") ]
                    , \_ -> Spinner.overlay (Just "Vent") |> Q.fromHtml |> Q.has [ S.classes [ "overlay", "show" ], S.text "Vent" ]
                    , \_ -> Spinner.overlay Nothing |> Q.fromHtml |> Q.hasNot [ S.class "show" ]
                    ]
                    ()
        , test "pagination: current page, gaps, and disabled previous on page 1" <|
            \_ ->
                Table.pagination (I18nTest.sample Nb) ( 1, 1000 ) Page
                    |> Q.fromHtml
                    |> Expect.all
                        [ Q.find [ S.attribute (Html.Attributes.attribute ("aria-" ++ "current") "page") ] >> Q.has [ S.text "1" ]
                        , Q.findAll [ S.class "pagination-gap" ] >> Q.count (Expect.equal 1)
                        , Q.findAll [ S.tag "button" ] >> Q.first >> Q.has [ S.disabled True ]
                        , Q.findAll [ S.tag "button" ] >> Q.index -1 >> Event.simulate Event.click >> Event.expect (Page 2)
                        ]
        , test "count text is formatted for the language" <|
            \_ -> Expect.equal [ Table.countText (I18nTest.sample Nb) "table.rowsCount" 10000, Table.countText (I18nTest.sample En) "table.rowsCount" 1 ] [ "10\u{00A0}000 rader", "1 row" ]
        ]

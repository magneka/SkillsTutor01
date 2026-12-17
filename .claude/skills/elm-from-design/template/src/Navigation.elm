module Navigation exposing (Entry(..), Page, allPages, nav)

{-| Menu structure: groups with pages (dropdowns) and single pages. Labels come from common i18n "menu.<key>".
-}

import Route exposing (Route(..))


type alias Page =
    { key : String, route : Route }


type Entry
    = Single Page
    | Group String (List Page)


nav : List Entry
nav =
    [ Group "foundations" [ Page "colors" Colors, Page "typography" Typography, Page "grid" Grid ]
    , Group "components" [ Page "buttons" Buttons, Page "tabs" Tabs, Page "forms" Forms, Page "table" Table, Page "board" Board, Page "modals" Modals, Page "spinner" Spinner ]
    , Group "content" [ Page "panels" Panels, Page "media" Media ]
    , Single (Page "dashboard" Dashboard)
    , Single (Page "headerFooter" HeaderFooter)
    ]


allPages : List Page
allPages =
    List.concatMap
        (\e ->
            case e of
                Single p ->
                    [ p ]

                Group _ ps ->
                    ps
        )
        nav

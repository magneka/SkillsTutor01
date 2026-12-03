module Pages.Section exposing (demo, demoRow, pageShell)

{-| Page wrapper and demo blocks in the design system's showcase style.
-}

import Html exposing (Html)
import Html.Attributes as A


pageShell : String -> Maybe String -> List (Html msg) -> Html msg
pageShell title intro children =
    Html.div [ A.class "container-xl page" ]
        [ Html.section [ A.class "ds-section" ]
            (Html.h1 [] [ Html.text title ]
                :: (case intro of
                        Just i ->
                            [ Html.p [ A.class "lead page-intro" ] [ Html.text i ] ]

                        Nothing ->
                            []
                   )
                ++ children
            )
        ]


block : String -> Maybe String -> List (Html msg) -> List (Html msg)
block cls title children =
    (case title of
        Just t ->
            [ Html.h3 [] [ Html.text t ] ]

        Nothing ->
            []
    )
        ++ [ Html.div [ A.class cls, A.style "border-radius" "var(--radius-lg)" ] children ]


demo : Maybe String -> List (Html msg) -> Html msg
demo title children =
    Html.div [] (block "demo mb-5" title children)


{-| Demo with its items in a wrapping row. -}
demoRow : Maybe String -> List (Html msg) -> Html msg
demoRow title children =
    Html.div [] (block "demo demo-row mb-5" title children)

# Dependency-free styling with CSS custom properties

The UI redesign keeps hand-written CSS with a custom-property token layer instead of adopting Tailwind, a component library, or a webfont. The app already had a single stylesheet and no styling dependencies; adding a framework would mean a large rewrite and lock-in for a two-screen game, while a small set of tokens gives the consistency the redesign needs. The trade-off is slower markup for new components, accepted in exchange for a minimal dependency surface.

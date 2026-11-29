# Teams and players are data, not code

The v1 game uses fictional, procedurally generated Teams and Players, but loading custom or real teams is an anticipated future extension. We keep team and player definitions in data rather than baking them into code, accepting the extra indirection now so that future import does not require unpicking hardcoded constants. The alternative — hardcoded fictional sides — was rejected because it would make that extension a rewrite.

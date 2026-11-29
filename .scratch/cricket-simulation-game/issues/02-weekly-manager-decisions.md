# 02: Weekly manager decisions

**What to build:** As a Manager, browse your Squad and Player Attributes, then set the decisions for the current Fixture: a Playing XI of exactly eleven Squad members, their batting order and bowling attack, an aggression level, and one Training focus for the week. Invalid selections are rejected with a reason and all decisions can be revised before the week is advanced.

**Blocked by:** 01 (New game and season setup)

**Status:** ready-for-agent

- [x] The Manager can view the Squad and every Player's Role, Age and Attributes.
- [x] A Playing XI is accepted only when it contains exactly eleven Players, no duplicates, and only Players from the Manager's Squad; each invalid case is rejected with a clear reason.
- [x] Batting order, bowling attack (openers and rotation) and an aggression level of conservative, balanced or aggressive can be set and stored against the current Fixture.
- [x] Exactly one Training focus — Batting, Bowling, Fielding or Fitness — can be chosen for the week.
- [x] Saved decisions can be read back and changed before the Fixture is played.
- [x] Submitting decisions for a Fixture does not mutate the Squad itself.

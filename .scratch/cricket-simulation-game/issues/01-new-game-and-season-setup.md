# 01: New game and season setup

**What to build:** As a Manager, start a new game by choosing your Team and a seed. The game generates a League of eight Teams, each with a Squad of roughly fifteen Players described by a Role, an Age and Attributes, plus a Season fixture list in which every Team plays every other twice. The current Fixture and the full fixture list are visible, and the Season is saved locally so a browser reload restores it.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Given the same seed, creating a new game produces the same eight Teams, Squads and Fixtures every time.
- [x] Each Team has roughly fifteen Players; each Player has a Role, an Age and Batting, Bowling, Fielding, Fitness, Form and Potential Attributes.
- [x] Every Team has fourteen Fixtures in the Season, two against each of the other seven Teams.
- [x] The Manager can choose which Team they control and can see that Team's current Fixture and full fixture list.
- [x] After a browser reload, the Season, Teams and Fixtures are intact.
- [x] Teams and Players come from data rather than hardcoded constants, per ADR-0001.
- [x] Exactly one Team is Manager-controlled; the other seven are AI-controlled.

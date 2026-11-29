# 03: Simulate the week and show the summary

**What to build:** As a Manager, advance the week so every Fixture in it is played. AI Teams select a Playing XI using the same validity rules as the Manager, with Role/Attribute heuristics and balanced Tactics. The Simulation generates each Match ball-by-ball over twenty overs per Innings from Player Attributes and both Teams' Tactics, producing an internal Scorecard. The Manager sees the Result, both innings totals, top performers and three to five Key Moments — never the Scorecard.

**Blocked by:** 02 (Weekly manager decisions)

**Status:** ready-for-agent

- [ ] Advancing a week plays all Fixtures scheduled for that week, including those between two AI Teams.
- [ ] Every AI Playing XI is valid under the same Playing XI rules, is chosen by Role and Attributes, and uses balanced Tactics.
- [ ] Each simulated Match consists of two Innings of at most twenty overs, generated from Player Attributes and both Teams' Tactics, with an internal Scorecard consistent with the Result.
- [ ] Given a seed and fixed decisions, replaying a Match produces the same Result and totals.
- [ ] The post-match view shows the Result from the Manager's Team's perspective, both innings totals, top performers and three to five Key Moments.
- [ ] The Simulation's generated outcomes are driven by Attributes and Tactics rather than fixed or random outcomes independent of them.
- [ ] No ball-by-ball Scorecard is exposed through the game-engine interface or the UI.

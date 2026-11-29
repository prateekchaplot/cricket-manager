Status: ready-for-agent

# Cricket Simulation Game — v1

## Problem Statement

Cricket software for a club manager is almost always a scorekeeping tool: it asks the Manager to enter results and maintain records by hand. What I want is a game — I want to run a team through a T20 season, make real selection and tactical calls each week, and watch those calls play out in simulated matches. I don't want to be the person typing in the scores; I want the game to generate them. There is currently nothing in the repository that does this.

## Solution

A single-player, browser-based management simulation game. The Manager takes charge of one of eight fictional teams in a T20 League. Each week they select a Playing XI from their Squad, set Tactics, and choose a Training focus; the Simulation then plays the Match ball-by-ball from Player Attributes and Tactics and presents a result summary with a few Key Moments. The League Table is decided by Points and Net Run Rate, and the Season ends with a Champion. Progress is saved locally in the browser — no accounts and no server.

## User Stories

1. As a Manager, I want to start a new game with one of my teams, so that I can begin a Season.
2. As a Manager, I want the game to generate eight fictional Teams with Squads when a new game starts, so that I have a League to play in.
3. As a Manager, I want generation to be seedable, so that the same setup can be reproduced or shared.
4. As a Manager, I want each Squad to contain roughly fifteen Players, so that selection involves real choices.
5. As a Manager, I want each Player to have a Role, so that I can reason about team balance.
6. As a Manager, I want each Player to have Batting, Bowling, Fielding, Fitness, Form, and Potential Attributes plus an Age, so that I can judge their ability and future.
7. As a Manager, I want to browse my Squad and each Player's Attributes, so that I can plan selection.
8. As a Manager, I want to see the full fixture list for the Season, so that I know what is coming.
9. As a Manager, I want to see which Fixture is scheduled for the current week, so that I can prepare.
10. As a Manager, I want to select exactly eleven Players from my Squad as the Playing XI, so that I have a valid side.
11. As a Manager, I want the game to reject a Playing XI with fewer or more than eleven Players, so that I cannot field an illegal side.
12. As a Manager, I want the game to reject duplicate Players in the Playing XI, so that the same Player is not selected twice.
13. As a Manager, I want the game to reject Players who are not in my Squad, so that I cannot select someone I do not own.
14. As a Manager, I want to choose a batting order for my Playing XI, so that my best batters get the most opportunity.
15. As a Manager, I want to choose my bowling attack, including opening bowlers and rotation, so that I can manage the bowling workload.
16. As a Manager, I want to set an aggression level of conservative, balanced, or aggressive, so that I can play to the match situation.
17. As a Manager, I want my Tactics to influence how the Simulation plays the Match, so that my decisions matter.
18. As a Manager, I want to allocate one Training focus per week — Batting, Bowling, Fielding, or Fitness — so that I can develop my Squad.
19. As a Manager, I want Training to gradually improve the matching Attribute over time, so that development feels earned.
20. As a Manager, I want Attribute growth to be limited by a Player's Potential and Age, so that young high-potential Players develop more than ageing ones.
21. As a Manager, I want a Player's Form to update after each Match based on their contribution, so that recent performance is visible.
22. As a Manager, I want Fitness to decline slightly as Players play Matches and recover through Training, so that workload has consequences.
23. As a Manager, I want the seven AI-controlled Teams to pick their Playing XI using the same rules as me, so that the League is fair.
24. As a Manager, I want AI Teams to use simple heuristic selection based on Role and Attributes, so that they put out credible sides.
25. As a Manager, I want AI Teams to use balanced Tactics, so that I am not playing against arbitrary behaviour.
26. As a Manager, I want to advance the week, so that the scheduled Match is played.
27. As a Manager, I want the Simulation to play both Innings ball-by-ball over twenty overs each, so that the Match is realistic.
28. As a Manager, I want the Simulation to use Player Attributes and both Teams' Tactics to generate each ball's outcome, so that my squad and decisions drive results.
29. As a Manager, I want the Simulation to keep an internal Scorecard, so that a coherent Result and totals can be produced.
30. As a Manager, I want to see the Result of the Match from my Team's perspective, so that I know whether I won, lost, tied, or had no result.
31. As a Manager, I want to see both Teams' innings totals, so that I understand how the Match unfolded.
32. As a Manager, I want to see my top performers, so that I know who contributed.
33. As a Manager, I want to see three to five Key Moments from the Match, so that I get the story without reading a ball-by-ball Scorecard.
34. As a Manager, I want the Scorecard hidden in v1, so that the game stays a management simulation rather than a scoring tool.
35. As a Manager, I want wins to award three Points, ties and no results one, and losses none, so that the League has a clear incentive structure.
36. As a Manager, I want the League Table ranked by Points and then Net Run Rate, so that closely matched Teams can be separated.
37. As a Manager, I want to see the League Table at any point in the Season, so that I can judge my progress.
38. As a Manager, I want to play every other Team twice across the Season, so that the competition is complete.
39. As a Manager, I want the Season to end after all Matches are played, so that there is a clear conclusion.
40. As a Manager, I want to see the final League Table and Champion, so that I know who won.
41. As a Manager, I want a summary of my Team's performance at the end of the Season, so that I can reflect on my management.
42. As a Manager, I want my progress saved locally in the browser without an account, so that I can return to my Season later.
43. As a Manager, I want no server dependence, so that the game works as a plain browser application.
44. As a Manager, I want Teams and Players represented as data rather than hardcoded, so that custom or real teams could be loaded in a future version.
45. As a Manager, I want my Season to remain stable if I reload the browser, so that I do not lose my decisions.

## Implementation Decisions

- The product is a browser-only single-player application with no backend, no accounts, and no server-side persistence. Progress is held in browser-local storage.
- The domain model uses the canonical terms in `GLOSSARY.md`: Season, League, Fixture, Match, Innings, Result, Points, Net Run Rate, League Table, Champion, Key Moment, Team, Player, Role, Attribute, Age, Squad, Playing XI, Tactics, Training, Simulation, Scorecard.
- Teams and Players are data-driven and never hardcoded constants, per ADR-0001; generation is seedable to make runs reproducible.
- Season generation produces eight Teams with approximately fifteen Players each and a double round-robin fixture list of fourteen Matches per Team.
- Player Attributes are numeric: Batting, Bowling, Fielding, Fitness, Form, and Potential; Age is a separate descriptor.
- Playing XI validation enforces three rules: exactly eleven Players, no duplicates, and every Player must belong to the Manager's Squad. No league quota or role-minimum rules are applied in v1.
- Tactics consist of batting order, bowling attack (openers plus rotation), and a three-valued aggression setting.
- Selection and tactics are held as per-Match decisions; they do not silently mutate the Squad.
- Training is one focus per week and improves the corresponding Attribute incrementally, bounded by Potential and Age; Form and Fitness change as a result of Matches and Training. No injury events exist in v1.
- The Simulation is ball-by-ball internally over twenty overs per Innings, driven by Attributes and Tactics, and produces an internal Scorecard. Only a Result, totals, top performers, and three to five Key Moments are exposed to the Manager.
- Level scores are treated as a Tie with one Point each; no super over and no weather-driven no-result mechanic exist in v1.
- Points are 3 for a win, 1 for a tie or no result, 0 for a loss. League Table ordering is Points then Net Run Rate.
- AI Teams use the same selection rules, heuristic Role/Attribute-based selection, and fixed balanced Tactics.
- The Season is terminal: after all Fixtures are played, the final League Table, Champion, and a Manager performance summary are shown; there is no next-season continuation.
- All game logic is reachable through one headless game-engine interface: create game (with seed), read current state, submit weekly decisions (Playing XI, Tactics, Training), advance the week, and read post-match summary, League Table, and final standings. The browser UI is a presentation layer over this interface.

## Testing Decisions

- A good test asserts externally observable behaviour through the game-engine interface: given a game state and the Manager's decisions, what Result, League Table, Attribute change, or Season state comes out. Tests do not inspect internal RNG calls, internal Scorecard structure, or private engine state.
- There is a single test seam: the headless game-engine interface described above. It is the highest seam available and the only one that needs automated coverage in v1. This was confirmed with the user.
- Seeded game creation is used so that tests can assert deterministic outcomes without depending on chance.
- Modules/behaviours covered through the seam: game creation and fixture generation; Playing XI validation; Attribute-constrained Training progression; Form and Fitness updates; Match Simulation output (Result, totals, Key Moments); Points and Net Run Rate table ordering; AI selection; and Season completion with a Champion.
- Prior art: none. The repository is empty apart from agent documentation, so the test harness is new and lives at the engine boundary rather than around UI components.
- The browser UI is verified by manual smoke checking only; no automated UI tests in v1.

## Out of Scope

- Transfers, contracts, club finances, staff, scouting, facilities, and youth academy.
- Multi-season careers, promotion and relegation, retirements, and generation turnover.
- Real-world teams and players, or any import of custom data, in v1 (the data-driven design keeps the door open).
- Ball-by-ball Scorecard display, ball-by-ball commentary, and a super over.
- Weather-driven abandonments and any no-result mechanic beyond the points rule.
- Multiplayer, hot-seat, online leagues, accounts, and cloud saves.
- Match-by-match manual score entry of any kind.

## Further Notes

- The Manager controls exactly one Team; the other seven are AI-controlled.
- The v1 game plays T20 (20 overs per Innings).
- The post-match view deliberately shows a summary rather than a Scorecard — this is the line between a game and a score management system.
- The repository had no `docs/agents/triage-labels.md` when this spec was published; the literal `ready-for-agent` label from the to-spec skill was applied. Run `/setup-repo` if canonical triage vocabulary is needed.
- Glossary and ADR-0001 were created alongside this spec so that the spec uses canonical vocabulary.

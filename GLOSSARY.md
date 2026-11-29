# Cricket Simulation Game

A single-player simulation game in which the manager runs one Team in a T20 League Season. This glossary defines the domain language of that game.

## Competition

**League**:
The competition in which eight Teams play during a Season.
_Avoid_: tournament, cup

**Season**:
One complete run of the League, ending once every Team has played every other twice and a Champion has been ranked.
_Avoid_: campaign

**Fixture**:
A scheduled Match between two Teams within a Season.
_Avoid_: game

**Match**:
One T20 contest between two Teams, made up of one Innings each and ending in a Result.
_Avoid_: game, fixture — a Fixture is scheduled, a Match is played

**Innings**:
One Team's batting turn within a Match, limited to 20 overs.

**Result**:
The outcome of a Match for both Teams: win, loss, tie, or no result.
_Avoid_: scoreline

**Points**:
The league currency awarded from a Result: three for a win, one for a tie or no result, none for a loss.

**Net Run Rate**:
A run-rate differential used to rank Teams level on Points.
_Avoid_: NRR (abbreviation only)

**League Table**:
The ranking of Teams in a Season by Points, then Net Run Rate.
_Avoid_: standings

**Champion**:
The Team ranked first in the final League Table.

**Key Moment**:
A notable event from a Match surfaced in the post-match summary.
_Avoid_: highlight

## Teams and players

**Team**:
A club in the League, either manager-controlled or AI-controlled.
_Avoid_: club, side

**Player**:
A cricketer registered to a Team, described by a Role and Attributes.

**Role**:
A Player's cricketing specialisation: batter, bowler, all-rounder, or wicketkeeper.
_Avoid_: position

**Attribute**:
A measurable aspect of a Player — Batting, Bowling, Fielding, Fitness, Form, or Potential — that informs selection and the Simulation.
_Avoid_: stat, rating, skill

**Age**:
A Player's age, which bounds the growth of their Attributes.

**Squad**:
The Players registered to a Team for a Season.

**Playing XI**:
The eleven Players selected from the Squad for a Match.
_Avoid_: team sheet, lineup

## Management and simulation

**Tactics**:
The manager's pre-match choices for a Match: batting order, bowling attack, and aggression.
_Avoid_: strategy, game plan

**Training**:
A weekly focus — Batting, Bowling, Fielding, or Fitness — that gradually improves the matching Attribute, bounded by Potential and Age.

**Simulation**:
The engine that generates a Match from the Players, their Attributes, and both Teams' Tactics.
_Avoid_: engine, match engine

**Scorecard**:
The internal ball-by-ball record produced by the Simulation, not shown to the manager in v1.

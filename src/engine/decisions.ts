import {
  AGGRESSION_LEVELS,
  TRAINING_FOCUSES,
} from '../domain/types'
import type { Decisions, Season } from '../domain/types'

export function getDecisions(season: Season, fixtureId: string): Decisions | undefined {
  return season.fixtures.find((fixture) => fixture.id === fixtureId)?.decisions
}

export function submitDecisions(
  season: Season,
  fixtureId: string,
  decisions: Decisions,
): Season {
  const fixture = season.fixtures.find((candidate) => candidate.id === fixtureId)
  if (!fixture) {
    throw new Error(`Unknown Fixture: ${fixtureId}`)
  }
  if (
    fixture.homeTeamId !== season.managerTeamId &&
    fixture.awayTeamId !== season.managerTeamId
  ) {
    throw new Error(`Fixture ${fixtureId} does not involve the Manager Team`)
  }

  validateDecisionsForTeam(season, season.managerTeamId, decisions)

  return {
    ...season,
    fixtures: season.fixtures.map((fixture) =>
      fixture.id === fixtureId ? { ...fixture, decisions } : fixture,
    ),
  }
}

export function validateDecisionsForTeam(
  season: Season,
  teamId: string,
  decisions: Decisions,
): void {
  validatePlayingXi(season, teamId, decisions)
  validateTactics(decisions)
  validateTraining(decisions)
}

function validatePlayingXi(season: Season, teamId: string, decisions: Decisions): void {
  const playingXi = decisions.playingXi
  if (!Array.isArray(playingXi) || playingXi.length !== 11) {
    throw new Error(
      `Playing XI must contain exactly eleven Players, but received ${
        Array.isArray(playingXi) ? playingXi.length : 0
      }.`,
    )
  }

  const seen = new Set<string>()
  const duplicates = new Set<string>()
  for (const playerId of playingXi) {
    if (seen.has(playerId)) {
      duplicates.add(playerId)
    }
    seen.add(playerId)
  }
  if (duplicates.size > 0) {
    throw new Error(
      `Playing XI contains duplicate Players: ${[...duplicates]
        .map((id) => describePlayer(season, teamId, id))
        .join(', ')}.`,
    )
  }

  const team = season.teams.find((candidate) => candidate.id === teamId)
  const squadIds = new Set(team?.squad.map((player) => player.id) ?? [])
  const outsiders = playingXi.filter((playerId) => !squadIds.has(playerId))
  if (outsiders.length > 0) {
    const owner = teamId === season.managerTeamId ? "the Manager's" : `${team?.name ?? teamId}'s`
    throw new Error(
      `Playing XI contains Players who are not in ${owner} Squad: ${outsiders
        .map((id) => describePlayer(season, teamId, id))
        .join(', ')}.`,
    )
  }
}

function describePlayer(season: Season, teamId: string, playerId: string): string {
  const team = season.teams.find((candidate) => candidate.id === teamId)
  const player = team?.squad.find((candidate) => candidate.id === playerId)
  return player ? `${player.name} (${playerId})` : playerId
}

function validateTactics(decisions: Decisions): void {
  const tactics = decisions.tactics
  if (!tactics) {
    throw new Error('Tactics are required')
  }

  const xi = new Set(decisions.playingXi)
  const battingOrder = tactics.battingOrder
  if (
    !isDistinctSelectionFromXi(battingOrder, xi) ||
    battingOrder.length !== xi.size
  ) {
    throw new Error(
      'Batting order must contain exactly the eleven Players in the Playing XI, without duplicates.',
    )
  }

  const { openers, rotation } = tactics.bowlingAttack ?? {}
  if (!isDistinctSelectionFromXi(openers, xi) || openers.length !== 2) {
    throw new Error(
      'Bowling attack openers must be two distinct Players from the Playing XI.',
    )
  }
  if (!isDistinctSelectionFromXi(rotation, xi, openers)) {
    throw new Error(
      'Bowling attack rotation must contain distinct Players from the Playing XI, not already opening.',
    )
  }

  if (!AGGRESSION_LEVELS.includes(tactics.aggression)) {
    throw new Error('Aggression must be one of conservative, balanced or aggressive.')
  }
}

function isDistinctSelectionFromXi(
  ids: unknown,
  xi: Set<string>,
  exclude: readonly string[] = [],
): ids is string[] {
  return (
    Array.isArray(ids) &&
    ids.every((id) => typeof id === 'string') &&
    new Set(ids).size === ids.length &&
    ids.every((id) => xi.has(id) && !exclude.includes(id))
  )
}

function validateTraining(decisions: Decisions): void {
  if (!TRAINING_FOCUSES.includes(decisions.training)) {
    throw new Error(
      `Training focus must be exactly one of Batting, Bowling, Fielding or Fitness.`,
    )
  }
}

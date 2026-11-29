import {
  AGGRESSION_LEVELS,
  ATTRIBUTES,
  RESULTS,
  TRAINING_FOCUSES,
} from '../domain/types'
import type {
  Aggression,
  BowlingAttack,
  Decisions,
  Season,
  Tactics,
  TrainingFocus,
} from '../domain/types'

const STORAGE_KEY = 'cricket-manager:season:v1'

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function getStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function saveGame(season: Season): void {
  getStorage()?.setItem(STORAGE_KEY, JSON.stringify(season))
}

export function loadGame(): Season | null {
  const raw = getStorage()?.getItem(STORAGE_KEY)
  if (!raw) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    return isSeason(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function clearGame(): void {
  getStorage()?.removeItem(STORAGE_KEY)
}

function isSeason(value: unknown): value is Season {
  if (!value || typeof value !== 'object') {
    return false
  }

  const season = value as Partial<Season>
  if (
    season.version !== 1 ||
    typeof season.seed !== 'string' ||
    typeof season.managerTeamId !== 'string' ||
    typeof season.currentWeek !== 'number' ||
    !Array.isArray(season.teams) ||
    season.teams.length === 0 ||
    !Array.isArray(season.fixtures)
  ) {
    return false
  }

  const teamIds = new Set<string>()
  let managerTeams = 0
  for (const team of season.teams) {
    if (
      !team ||
      typeof team.id !== 'string' ||
      typeof team.name !== 'string' ||
      typeof team.controlledBy !== 'string' ||
      !Array.isArray(team.squad)
    ) {
      return false
    }

    teamIds.add(team.id)
    if (team.controlledBy === 'manager') {
      managerTeams += 1
    }

    for (const player of team.squad) {
      if (
        !player ||
        typeof player.id !== 'string' ||
        typeof player.name !== 'string' ||
        typeof player.age !== 'number' ||
        !player.attributes ||
        !ATTRIBUTES.every(
          (attribute) => typeof player.attributes[attribute] === 'number',
        )
      ) {
        return false
      }
    }
  }

  if (managerTeams !== 1 || !teamIds.has(season.managerTeamId)) {
    return false
  }

  return season.fixtures.every(
    (fixture) =>
      !!fixture &&
      typeof fixture.id === 'string' &&
      typeof fixture.week === 'number' &&
      teamIds.has(fixture.homeTeamId) &&
      teamIds.has(fixture.awayTeamId) &&
      (fixture.decisions === undefined || isDecisions(fixture.decisions)) &&
      (fixture.summary === undefined || isMatchSummary(fixture.summary)),
  )
}

function isMatchSummary(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const summary = value as Record<string, unknown>
  if (
    typeof summary.fixtureId !== 'string' ||
    !(RESULTS as readonly string[]).includes(summary.result as string) ||
    typeof summary.resultNote !== 'string' ||
    !Array.isArray(summary.innings) ||
    summary.innings.length !== 2 ||
    !summary.innings.every(
      (innings) =>
        !!innings &&
        typeof innings.teamId === 'string' &&
        typeof innings.runs === 'number' &&
        typeof innings.wickets === 'number' &&
        typeof innings.ballsFaced === 'number',
    ) ||
    !Array.isArray(summary.topPerformers) ||
    !summary.topPerformers.every(
      (performer) =>
        !!performer &&
        typeof performer.teamId === 'string' &&
        typeof performer.playerId === 'string' &&
        typeof performer.name === 'string' &&
        typeof performer.stat === 'string',
    ) ||
    !Array.isArray(summary.keyMoments) ||
    summary.keyMoments.length < 3 ||
    summary.keyMoments.length > 5 ||
    !summary.keyMoments.every(
      (moment) => !!moment && typeof moment.description === 'string',
    )
  ) {
    return false
  }
  return true
}

function isDecisions(value: unknown): value is Decisions {
  if (!value || typeof value !== 'object') {
    return false
  }

  const decisions = value as Partial<Decisions>
  if (!isStringArray(decisions.playingXi)) {
    return false
  }

  const tactics = decisions.tactics as Partial<Tactics> | undefined
  if (!tactics || typeof tactics !== 'object' || !isStringArray(tactics.battingOrder)) {
    return false
  }

  const attack = tactics.bowlingAttack as Partial<BowlingAttack> | undefined
  if (
    !attack ||
    typeof attack !== 'object' ||
    !isStringArray(attack.openers) ||
    !isStringArray(attack.rotation)
  ) {
    return false
  }

  return (
    AGGRESSION_LEVELS.includes(tactics.aggression as Aggression) &&
    TRAINING_FOCUSES.includes(decisions.training as TrainingFocus)
  )
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

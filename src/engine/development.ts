import type {
  Attribute,
  Decisions,
  Player,
  Season,
  Team,
  TrainingFocus,
} from '../domain/types'
import type { Rng } from './rng'
import { playerContributions } from './simulation'
import type { PlayerContribution, Scorecard } from './simulation'

export interface MatchContext {
  home: Team
  away: Team
  homeDecisions: Decisions
  awayDecisions: Decisions
  scorecard: Scorecard
}

/** Apply the week's Training, Match Form and workload to every Team's Squad. */
export function developSquads(
  season: Season,
  matches: MatchContext[],
  trainingByTeam: Map<string, TrainingFocus>,
  rng: Rng,
): Team[] {
  const played = playersWhoPlayed(matches)
  const contributions = new Map<string, PlayerContribution>()
  for (const match of matches) {
    for (const [playerId, contribution] of playerContributions(match.scorecard)) {
      contributions.set(playerId, contribution)
    }
  }

  const trained = applyTraining(season, trainingByTeam, rng)
  const withForm = updateSquadAttribute(
    trained,
    played,
    () => 'form',
    (player) => formFromContribution(player, contributions.get(player.id)),
  )
  return updateSquadAttribute(
    withForm,
    played,
    () => 'fitness',
    (player) => clamp(player.attributes.fitness - 2, 1, 100),
  )
}

function applyTraining(
  season: Season,
  trainingByTeam: Map<string, TrainingFocus>,
  rng: Rng,
): Team[] {
  return updateSquadAttribute(
    season.teams,
    null,
    (team) => trainingByTeam.get(team.id) ?? null,
    (player, team) => growAttribute(player, trainingByTeam.get(team.id)!, rng),
  )
}

function updateSquadAttribute(
  teams: Team[],
  playerIds: Set<string> | null,
  attributeForTeam: (team: Team) => Attribute | null,
  nextValue: (player: Player, team: Team) => number,
): Team[] {
  return teams.map((team) => {
    const attribute = attributeForTeam(team)
    if (!attribute) return team
    return {
      ...team,
      squad: team.squad.map((player) => {
        if (playerIds && !playerIds.has(player.id)) return player
        return {
          ...player,
          attributes: { ...player.attributes, [attribute]: nextValue(player, team) },
        }
      }),
    }
  })
}

function growAttribute(player: Player, attribute: Attribute, rng: Rng): number {
  const current = player.attributes[attribute]
  const isFitness = attribute === 'fitness'
  const ceiling = isFitness ? 100 : Math.min(100, player.attributes.potential)
  if (current >= ceiling) return current

  const ageFactor = Math.min(1, Math.max(0.25, (35 - player.age) / 15))
  const expectedGrowth = isFitness ? Math.max(3, Math.round(ageFactor * 4)) : ageFactor
  const growth = Math.floor(expectedGrowth) + (rng.next() < expectedGrowth % 1 ? 1 : 0)
  return Math.min(ceiling, current + growth)
}

function formFromContribution(player: Player, contribution?: PlayerContribution): number {
  const empty: PlayerContribution = {
    runs: 0,
    ballsFaced: 0,
    wickets: 0,
    runsConceded: 0,
    ballsBowled: 0,
  }
  const actual = contribution ?? empty
  const batting = actual.runs + (actual.ballsFaced > 0 ? (actual.runs / actual.ballsFaced) * 5 : 0)
  const bowling = actual.wickets * 12 - actual.runsConceded * 0.2
  const formValue = clamp(Math.round(50 + batting + bowling), 1, 100)
  const next = player.attributes.form + (formValue - player.attributes.form) * 0.3
  return clamp(Math.round(next), 1, 100)
}

function playersWhoPlayed(matches: MatchContext[]): Set<string> {
  const played = new Set<string>()
  for (const match of matches) {
    for (const decisions of [match.homeDecisions, match.awayDecisions]) {
      for (const playerId of decisions.playingXi) played.add(playerId)
    }
  }
  return played
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

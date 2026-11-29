import type {
  Aggression,
  BowlingAttack,
  Decisions,
  InningsTotal,
  KeyMoment,
  MatchSummary,
  Performer,
  Player,
  Team,
} from '../domain/types'
import type { Rng } from './rng'
import { battingScore, bowlingScore, byBowlingScore } from './scoring'

const BALLS_PER_INNINGS = 120

interface BallEvent {
  over: number
  batterId: string
  bowlerId: string
  runs: number
  wicket: boolean
}

interface InningsScorecard {
  teamId: string
  balls: BallEvent[]
  runs: number
  wickets: number
}

/** Internal ball-by-ball record. Never exposed through the game-engine interface. */
export interface Scorecard {
  innings: [InningsScorecard, InningsScorecard]
}

export interface PlayerContribution {
  runs: number
  ballsFaced: number
  wickets: number
  runsConceded: number
  ballsBowled: number
}

/** Per-Player Match contribution, used internally to update Form. */
export function playerContributions(scorecard: Scorecard): Map<string, PlayerContribution> {
  const contributions = new Map<string, PlayerContribution>()
  const empty = (): PlayerContribution => ({
    runs: 0,
    ballsFaced: 0,
    wickets: 0,
    runsConceded: 0,
    ballsBowled: 0,
  })

  for (const innings of scorecard.innings) {
    for (const ball of innings.balls) {
      const batter = contributions.get(ball.batterId) ?? empty()
      batter.runs += ball.runs
      batter.ballsFaced += 1
      contributions.set(ball.batterId, batter)

      const bowler = contributions.get(ball.bowlerId) ?? empty()
      bowler.runsConceded += ball.runs
      bowler.ballsBowled += 1
      if (ball.wicket) bowler.wickets += 1
      contributions.set(ball.bowlerId, bowler)
    }
  }
  return contributions
}

export interface MatchInput {
  fixtureId: string
  home: Team
  away: Team
  homeDecisions: Decisions
  awayDecisions: Decisions
  rng: Rng
}

const AGGRESSION: Record<Aggression, { scoring: number; risk: number }> = {
  conservative: { scoring: -0.1, risk: -0.008 },
  balanced: { scoring: 0, risk: 0 },
  aggressive: { scoring: 0.13, risk: 0.014 },
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function bowlersForOver(attack: BowlingAttack, xi: Player[]): Player[] {
  const openers = attack.openers
    .map((id) => xi.find((player) => player.id === id))
    .filter((player): player is Player => player !== undefined)
  const rotation = attack.rotation
    .map((id) => xi.find((player) => player.id === id))
    .filter((player): player is Player => player !== undefined)
  const fallback = [...xi].sort(byBowlingScore)
  const middle = [...rotation, ...fallback.filter((player) => !rotation.includes(player) && !openers.includes(player))]

  const queue: Player[] = []
  for (let over = 0; over < BALLS_PER_INNINGS / 6; over += 1) {
    if (over < 4 && openers.length === 2) {
      queue.push(openers[over % 2])
    } else {
      queue.push(middle[over % middle.length] ?? fallback[0])
    }
  }
  return queue
}

function sampleRuns(expected: number, roll: number): number {
  const dot = clamp(0.42 - (expected - 1.2) * 0.12, 0.25, 0.58)
  if (roll < dot) return 0
  if (roll < dot + 0.34) return 1
  if (roll < dot + 0.44) return 2
  if (roll < dot + 0.455) return 3
  if (roll < dot + 0.5) return 4
  return 6
}

function averageFielding(team: Team, playingXi: string[]): number {
  const players = team.squad.filter((player) => playingXi.includes(player.id))
  if (players.length === 0) return 60
  return players.reduce((total, player) => total + player.attributes.fielding, 0) / players.length
}

function simulateInnings(
  batting: Team,
  battingDecisions: Decisions,
  bowling: Team,
  bowlingDecisions: Decisions,
  rng: Rng,
  target: number | null,
): InningsScorecard {
  const xi = battingDecisions.tactics.battingOrder
    .map((id) => batting.squad.find((player) => player.id === id))
    .filter((player): player is Player => player !== undefined)
  const bowlers = bowlersForOver(bowlingDecisions.tactics.bowlingAttack, bowling.squad)
  const fielding = averageFielding(bowling, bowlingDecisions.playingXi)
  const aggression = AGGRESSION[battingDecisions.tactics.aggression]

  const balls: BallEvent[] = []
  let runs = 0
  let wickets = 0
  let striker = 0
  let nonStriker = 1

  for (let ball = 0; ball < BALLS_PER_INNINGS && wickets < 10; ball += 1) {
    const over = Math.floor(ball / 6)
    const batter = xi[striker]
    const bowler = bowlers[over]
    const attributeGap = battingScore(batter) - bowlingScore(bowler)

    const wicketChance = clamp(
      0.05 + Math.max(0, -attributeGap) * 0.001 + aggression.risk + (fielding - 60) * 0.0002,
      0.015,
      0.14,
    )
    if (wickets < 9 && rng.next() < wicketChance) {
      balls.push({ over, batterId: batter.id, bowlerId: bowler.id, runs: 0, wicket: true })
      wickets += 1
      striker = wickets
    } else {
      const expected = clamp(
        1.2 + attributeGap * 0.01 + aggression.scoring + (fielding - 60) * 0.001,
        0.6,
        2.2,
      )
      const scored = sampleRuns(expected, rng.next())
      runs += scored
      balls.push({ over, batterId: batter.id, bowlerId: bowler.id, runs: scored, wicket: false })
      if (scored % 2 === 1) {
        const swap = striker
        striker = nonStriker
        nonStriker = swap
      }
    }

    if (ball % 6 === 5) {
      const swap = striker
      striker = nonStriker
      nonStriker = swap
    }
    if (target !== null && runs >= target) break
  }

  return { teamId: batting.id, balls, runs, wickets }
}

interface BattingStats {
  runs: number
  balls: number
}

interface BowlingStats {
  wickets: number
  runsConceded: number
}

function collectPerformers(
  home: Team,
  away: Team,
  first: InningsScorecard,
  second: InningsScorecard,
): Performer[] {
  const teams = [home, away]
  const batters = new Map<string, BattingStats>()
  const bowlers = new Map<string, BowlingStats>()
  for (const innings of [first, second]) {
    for (const ball of innings.balls) {
      const bat = batters.get(ball.batterId) ?? { runs: 0, balls: 0 }
      bat.runs += ball.runs
      bat.balls += 1
      batters.set(ball.batterId, bat)

      const bowl = bowlers.get(ball.bowlerId) ?? { wickets: 0, runsConceded: 0 }
      bowl.runsConceded += ball.runs
      if (ball.wicket) bowl.wickets += 1
      bowlers.set(ball.bowlerId, bowl)
    }
  }

  const performers: Performer[] = []
  for (const team of teams) {
    const playerById = new Map(team.squad.map((player) => [player.id, player]))
    const topBatter = [...batters.entries()]
      .filter(([id]) => playerById.has(id))
      .sort((left, right) => right[1].runs - left[1].runs || left[1].balls - right[1].balls)[0]
    if (topBatter) {
      const player = playerById.get(topBatter[0])!
      performers.push({
        teamId: team.id,
        playerId: player.id,
        name: player.name,
        role: player.role,
        kind: 'batting',
        stat: `${topBatter[1].runs} off ${topBatter[1].balls}`,
      })
    }

    const topBowler = [...bowlers.entries()]
      .filter(([id]) => playerById.has(id))
      .sort(
        (left, right) =>
          right[1].wickets - left[1].wickets || left[1].runsConceded - right[1].runsConceded,
      )[0]
    if (topBowler) {
      const player = playerById.get(topBowler[0])!
      performers.push({
        teamId: team.id,
        playerId: player.id,
        name: player.name,
        role: player.role,
        kind: 'bowling',
        stat: `${topBowler[1].wickets}/${topBowler[1].runsConceded}`,
      })
    }
  }
  return performers
}

interface MomentCandidate {
  description: string
  teamId: string
  over: number
  priority: number
}

function collectKeyMoments(
  home: Team,
  away: Team,
  first: InningsScorecard,
  second: InningsScorecard,
  performers: Performer[],
): KeyMoment[] {
  const teamName = (id: string) =>
    [home, away].find((team) => team.id === id)?.name ?? id
  const playerName = (id: string) =>
    [...home.squad, ...away.squad].find((player) => player.id === id)?.name ?? id

  const candidates: MomentCandidate[] = []
  for (const innings of [first, second]) {
    let milestone50 = false
    let milestone100 = false
    let teamRuns = 0
    for (const ball of innings.balls) {
      const name = teamName(innings.teamId)
      teamRuns += ball.runs
      if (ball.wicket) {
        candidates.push({
          description: `${name}: ${playerName(ball.batterId)} is dismissed by ${playerName(ball.bowlerId)}`,
          teamId: innings.teamId,
          over: ball.over + 1,
          priority: 4,
        })
      } else if (ball.runs === 6) {
        candidates.push({
          description: `${name}: ${playerName(ball.batterId)} hits a six over ${playerName(ball.bowlerId)}`,
          teamId: innings.teamId,
          over: ball.over + 1,
          priority: 5,
        })
      } else if (ball.runs === 4) {
        candidates.push({
          description: `${name}: ${playerName(ball.batterId)} finds the boundary off ${playerName(ball.bowlerId)}`,
          teamId: innings.teamId,
          over: ball.over + 1,
          priority: 2,
        })
      }
      if (!milestone50 && teamRuns >= 50) {
        milestone50 = true
        candidates.push({
          description: `${name} reach fifty in the ${ball.over + 1}th over`,
          teamId: innings.teamId,
          over: ball.over + 1,
          priority: 6,
        })
      }
      if (!milestone100 && teamRuns >= 100) {
        milestone100 = true
        candidates.push({
          description: `${name} bring up a hundred in the ${ball.over + 1}th over`,
          teamId: innings.teamId,
          over: ball.over + 1,
          priority: 7,
        })
      }
    }
  }

  candidates.sort(
    (left, right) =>
      right.priority - left.priority ||
      left.over - right.over ||
      left.description.localeCompare(right.description),
  )
  const moments: KeyMoment[] = candidates.slice(0, 5).map((candidate) => ({
    description: candidate.description,
    teamId: candidate.teamId,
    over: candidate.over,
  }))

  for (const performer of performers) {
    if (moments.length >= 3) break
    moments.push({
      description: `${teamName(performer.teamId)}: ${performer.name} — ${performer.stat}`,
      teamId: performer.teamId,
    })
  }
  return moments
}

export function simulateMatch(input: MatchInput): { summary: MatchSummary; scorecard: Scorecard } {
  const first = simulateInnings(
    input.home,
    input.homeDecisions,
    input.away,
    input.awayDecisions,
    input.rng,
    null,
  )
  const second = simulateInnings(
    input.away,
    input.awayDecisions,
    input.home,
    input.homeDecisions,
    input.rng,
    first.runs + 1,
  )

  let result: MatchSummary['result']
  let resultNote: string
  if (first.runs > second.runs) {
    result = 'win'
    resultNote = `by ${first.runs - second.runs} runs`
  } else if (second.runs > first.runs) {
    result = 'loss'
    resultNote = `by ${10 - second.wickets} wickets`
  } else {
    result = 'tie'
    resultNote = `at ${first.runs} runs`
  }

  const innings: [InningsTotal, InningsTotal] = [
    {
      teamId: first.teamId,
      runs: first.runs,
      wickets: first.wickets,
      ballsFaced: first.balls.length,
    },
    {
      teamId: second.teamId,
      runs: second.runs,
      wickets: second.wickets,
      ballsFaced: second.balls.length,
    },
  ]
  const topPerformers = collectPerformers(input.home, input.away, first, second)
  const keyMoments = collectKeyMoments(input.home, input.away, first, second, topPerformers)

  return {
    summary: {
      fixtureId: input.fixtureId,
      result,
      resultNote,
      innings,
      topPerformers,
      keyMoments,
    },
    scorecard: { innings: [first, second] },
  }
}

import type { Fixture, LeagueTableRow, Season } from '../domain/types'

/** Points and Net Run Rate table across every completed Match in the Season. */
export function getLeagueTable(season: Season): LeagueTableRow[] {
  const rows = season.teams.map((team) => ({
    teamId: team.id,
    teamName: team.name,
    played: 0,
    won: 0,
    tied: 0,
    lost: 0,
    noResults: 0,
    points: 0,
    runsScored: 0,
    runsConceded: 0,
    ballsFaced: 0,
    ballsBowled: 0,
    netRunRate: 0,
  }))
  const byId = new Map(rows.map((row) => [row.teamId, row]))

  for (const fixture of season.fixtures) {
    if (!fixture.summary) continue
    recordMatch(byId, fixture)
  }
  for (const row of rows) {
    row.netRunRate = calculateNetRunRate(row)
  }
  rows.sort(
    (left, right) =>
      right.points - left.points ||
      right.netRunRate - left.netRunRate ||
      left.teamName.localeCompare(right.teamName) ||
      left.teamId.localeCompare(right.teamId),
  )
  return rows
}

function recordMatch(byId: Map<string, LeagueTableRow>, fixture: Fixture): void {
  const home = byId.get(fixture.homeTeamId)
  const away = byId.get(fixture.awayTeamId)
  const homeInnings = fixture.summary!.innings.find(
    (innings) => innings.teamId === fixture.homeTeamId,
  )
  const awayInnings = fixture.summary!.innings.find(
    (innings) => innings.teamId === fixture.awayTeamId,
  )
  if (!home || !away || !homeInnings || !awayInnings) return

  home.played += 1
  away.played += 1
  home.runsScored += homeInnings.runs
  home.ballsFaced += homeInnings.ballsFaced
  away.runsConceded += homeInnings.runs
  away.ballsBowled += homeInnings.ballsFaced
  away.runsScored += awayInnings.runs
  away.ballsFaced += awayInnings.ballsFaced
  home.runsConceded += awayInnings.runs
  home.ballsBowled += awayInnings.ballsFaced

  if (fixture.summary!.result === 'no result') {
    home.noResults += 1
    away.noResults += 1
    home.points += 1
    away.points += 1
  } else if (homeInnings.runs > awayInnings.runs) {
    home.won += 1
    away.lost += 1
    home.points += 3
  } else if (awayInnings.runs > homeInnings.runs) {
    away.won += 1
    home.lost += 1
    away.points += 3
  } else {
    home.tied += 1
    away.tied += 1
    home.points += 1
    away.points += 1
  }
}

function calculateNetRunRate(row: LeagueTableRow): number {
  const scoringRate = row.ballsFaced > 0 ? (row.runsScored * 6) / row.ballsFaced : 0
  const concededRate = row.ballsBowled > 0 ? (row.runsConceded * 6) / row.ballsBowled : 0
  return scoringRate - concededRate
}

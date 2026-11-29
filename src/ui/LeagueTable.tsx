import type { Season } from '../domain/types'
import { getLeagueTable } from '../engine/game'

interface Props {
  season: Season
}

export function formatNetRunRate(value: number): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}`
}

export function LeagueTable({ season }: Props) {
  const rows = getLeagueTable(season)

  return (
    <section className="panel">
      <h2>League Table</h2>
      <div className="table-scroll">
      <table className="league-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Team</th>
            <th scope="col">P</th>
            <th scope="col">W</th>
            <th scope="col">T</th>
            <th scope="col">L</th>
            <th scope="col">NR</th>
            <th scope="col">Pts</th>
            <th scope="col">Net Run Rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={row.teamId}
              className={row.teamId === season.managerTeamId ? 'manager-row' : undefined}
            >
              <td>{index + 1}</td>
              <td>
                <span className="team-chip">
                  <span
                    className="dot"
                    style={{
                      backgroundColor: season.teams.find((team) => team.id === row.teamId)
                        ?.colour,
                    }}
                    aria-hidden="true"
                  />
                  {row.teamName}
                </span>
                {row.teamId === season.managerTeamId && (
                  <span className="muted"> (you)</span>
                )}
              </td>
              <td>{row.played}</td>
              <td>{row.won}</td>
              <td>{row.tied}</td>
              <td>{row.lost}</td>
              <td>{row.noResults}</td>
              <td>{row.points}</td>
              <td>{formatNetRunRate(row.netRunRate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  )
}

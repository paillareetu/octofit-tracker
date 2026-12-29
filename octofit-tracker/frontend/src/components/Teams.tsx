import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = {
  _id?: string;
  name: string;
  mascot?: string;
  members?: Array<string | { name?: string; email?: string }>;
};

type TeamsResponse = { teams: Team[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<TeamsResponse>('/api/teams')
      .then(({ teams: result }) => {
        if (active) setTeams(result);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'An unexpected error occurred');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <section aria-labelledby="teams-heading">
      <h2 id="teams-heading">Teams</h2>
      <p className="text-body-secondary">Explore teams, mascots, and members.</p>
      {loading && <p role="status">Loading teams...</p>}
      {error && <p role="alert">Unable to load teams: {error}</p>}
      {!loading && !error && teams.length === 0 && <p>No teams yet.</p>}
      {!loading && !error && teams.length > 0 && (
        <ul className="list-unstyled row g-3">
          {teams.map((team, index) => (
            <li className="col-12 col-md-6 col-xl-4" key={team._id ?? `${team.name}-${index}`}>
              <article className="card h-100">
                <div className="card-body">
                  <h3 className="card-title">{team.name}</h3>
                  {team.mascot && <p className="mb-2">Mascot: {team.mascot}</p>}
                  <h4 className="h6">Members</h4>
                  {team.members && team.members.length > 0 ? (
                    <ul className="mb-0">
                      {team.members.map((member, memberIndex) => {
                        const label = typeof member === 'string'
                          ? member
                          : member.name ?? member.email ?? 'Team member';
                        return <li key={`${label}-${memberIndex}`}>{label}</li>;
                      })}
                    </ul>
                  ) : <p className="mb-0 text-body-secondary">No members yet.</p>}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

import { useApiData } from '../hooks/useApiData.js';

type Team = {
  _id?: string;
  name: string;
  mascot: string;
  members: string[];
};

type TeamResponse = { teams: Team[] };

export default function Teams() {
  const { data, loading, error } = useApiData<TeamResponse>('/api/teams');

  return (
    <section className="card">
      <div className="card-body">
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        {loading && <p role="status">Loading teams...</p>}
        {error && <p role="alert">Unable to load teams: {error}</p>}
        {data && !error && !loading && data.teams.length === 0 && <p>No teams yet.</p>}
        {data && !error && !loading && data.teams.length > 0 && (
          <ul className="list-group">
            {data.teams.map((team, index) => (
              <li className="list-group-item" key={team._id ?? `${team.name}-${index}`}>
                <strong>{team.name}</strong> (mascot: {team.mascot})
                <p className="mb-0">Members: {team.members.join(', ') || 'None'}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

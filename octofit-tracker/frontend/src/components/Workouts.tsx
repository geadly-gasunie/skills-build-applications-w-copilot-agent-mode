import { useState } from 'react';
import { useApiData } from '../hooks/useApiData.js';

type Workout = {
  _id?: string;
  title: string;
  focus: string;
  minutes: number;
  difficulty: string;
  reason: string;
};

type WorkoutResponse = { suggestions: Workout[] };

export default function Workouts() {
  const [email, setEmail] = useState('mona@example.com');
  const [requestedEmail, setRequestedEmail] = useState('mona@example.com');
  const { data, loading, error } = useApiData<WorkoutResponse>(
    `/api/workouts/suggestions/${encodeURIComponent(requestedEmail)}`,
  );

  return (
    <section className="card">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        <form
          className="d-flex gap-2 mb-3"
          onSubmit={(event) => {
            event.preventDefault();
            setRequestedEmail(email.trim());
          }}
        >
          <label className="visually-hidden" htmlFor="workout-user-email">User email</label>
          <input
            className="form-control"
            id="workout-user-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <button className="btn btn-primary" type="submit">Get suggestions</button>
        </form>
        {loading && <p role="status">Loading workout suggestions...</p>}
        {error && <p role="alert">Unable to load workout suggestions: {error}</p>}
        {data && !error && !loading && data.suggestions.length === 0 && <p>No workout suggestions available.</p>}
        {data && !error && !loading && data.suggestions.length > 0 && (
          <ul className="list-group">
            {data.suggestions.map((workout, index) => (
              <li className="list-group-item" key={workout._id ?? `${workout.title}-${index}`}>
                <strong>{workout.title}</strong> - {workout.focus}, {workout.minutes} minutes, {workout.difficulty}
                <p className="mb-0">{workout.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

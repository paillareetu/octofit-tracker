import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = {
  _id?: string;
  user?: string | { name?: string };
  team?: string | { name?: string };
  type: string;
  minutes: number;
  points: number;
  occurredAt?: string;
};

type ActivitiesResponse = { activities: Activity[] };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<ActivitiesResponse>('/api/activities')
      .then(({ activities: result }) => {
        if (active) setActivities(result);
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
    <section aria-labelledby="activities-heading">
      <h2 id="activities-heading">Activities</h2>
      <p className="text-body-secondary">Track student activity minutes and points.</p>
      {loading && <p role="status">Loading activities...</p>}
      {error && <p role="alert">Unable to load activities: {error}</p>}
      {!loading && !error && activities.length === 0 && <p>No activities yet.</p>}
      {!loading && !error && activities.length > 0 && (
        <ul className="list-unstyled row g-3">
          {activities.map((activity, index) => {
            const user = typeof activity.user === 'string' ? activity.user : activity.user?.name;
            const team = typeof activity.team === 'string' ? activity.team : activity.team?.name;
            const occurredAt = activity.occurredAt ? new Date(activity.occurredAt) : null;
            const dateLabel = occurredAt && !Number.isNaN(occurredAt.getTime())
              ? occurredAt.toLocaleString()
              : 'Date unavailable';
            return (
              <li className="col-12 col-md-6 col-xl-4" key={activity._id ?? `${activity.type}-${activity.occurredAt}-${index}`}>
                <article className="card h-100">
                  <div className="card-body">
                    <h3 className="h5 text-capitalize">{activity.type}</h3>
                    <p className="mb-1">{activity.minutes} minutes · {activity.points} points</p>
                    {user && <p className="mb-1">Athlete: {user}</p>}
                    {team && <p className="mb-1">Team: {team}</p>}
                    <p className="mb-0 text-body-secondary">{dateLabel}</p>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

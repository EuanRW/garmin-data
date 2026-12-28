import { useEffect, useState } from "react";

type Activity = {
  id: string;
  name: string;
  type: string;
  date: string | null;
  distance_km: number;
  duration_seconds: number;
};

type ActivitiesResponse = {
  activities: Activity[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
  period: { from: string; to: string };
};

type ActivityDetail = Activity & {
  calories: number | null;
  average_hr: number | null;
  max_hr: number | null;
  average_pace_seconds_per_km: number | null;
  elevation_gain_m: number | null;
  steps: number | null;
};

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours === 0) return `${minutes}m`;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

function formatDate(value: string | null): string {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00Z`));
}

function formatPace(seconds: number | null): string {
  if (!seconds) return "—";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.round(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2, "0")} /km`;
}

export default function ActivitiesTab({ hidden }: { hidden: boolean }) {
  const [data, setData] = useState<ActivitiesResponse | null>(null);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ActivityDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    if (hidden) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");

    void fetch(`/api/activities?page=${page}&page_size=10&days=90`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.detail ?? `Request failed (${response.status})`);
        }
        setData((await response.json()) as ActivitiesResponse);
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "Could not load activities.");
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [hidden, page, reloadKey]);

  useEffect(() => {
    const syncActivityRoute = () => {
      const match = window.location.hash.match(/^#activity\/([^/]+)$/);
      if (match) setSelectedId(decodeURIComponent(match[1]));
      else setSelectedId(null);
    };
    syncActivityRoute();
    window.addEventListener("hashchange", syncActivityRoute);
    window.addEventListener("popstate", syncActivityRoute);
    return () => {
      window.removeEventListener("hashchange", syncActivityRoute);
      window.removeEventListener("popstate", syncActivityRoute);
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);

    void fetch(`/api/activities/${encodeURIComponent(selectedId)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.detail ?? `Request failed (${response.status})`);
        }
        setDetail((await response.json()) as ActivityDetail);
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setDetailError(reason instanceof Error ? reason.message : "Could not load activity details.");
      })
      .finally(() => setDetailLoading(false));

    return () => controller.abort();
  }, [selectedId]);

  const changePage = (nextPage: number) => {
    setPage(nextPage);
  };

  const openActivity = (activityId: string) => {
    window.history.pushState({}, "", `#activity/${encodeURIComponent(activityId)}`);
    setSelectedId(activityId);
  };

  const closeActivity = () => {
    window.history.pushState({}, "", window.location.pathname + window.location.search);
    setSelectedId(null);
    setDetail(null);
    setDetailError("");
  };

  if (selectedId) {
    return (
      <section
        className="activity-detail-page"
        id="activity-detail-panel"
        role="region"
        aria-label="Activity details"
      >
        <button type="button" className="activity-back-button" onClick={closeActivity}>
          <span aria-hidden="true">←</span> Back to activities
        </button>
        <div className="activity-detail-heading">
          <div className="eyebrow">ACTIVITY DETAILS</div>
          <h1>{detail?.name ?? "Loading activity…"}</h1>
          {detail && <p className="subtitle">{detail.type} · {formatDate(detail.date)}</p>}
        </div>

        {detailLoading ? (
          <div className="activity-detail-placeholder">Loading statistics…</div>
        ) : detailError ? (
          <div className="error-banner" role="alert">
            <span className="error-symbol">!</span>
            <div>
              <strong>Couldn’t load activity statistics</strong>
              <p>{detailError}</p>
            </div>
          </div>
        ) : detail ? (
          <div className="activity-stat-grid">
            <div><span>DISTANCE</span><strong>{detail.distance_km != null ? `${detail.distance_km.toFixed(2)} km` : "—"}</strong></div>
            <div><span>DURATION</span><strong>{detail.duration_seconds != null ? formatDuration(detail.duration_seconds) : "—"}</strong></div>
            <div><span>AVG PACE</span><strong>{formatPace(detail.average_pace_seconds_per_km)}</strong></div>
            <div><span>CALORIES</span><strong>{detail.calories != null ? `${detail.calories} kcal` : "—"}</strong></div>
            <div><span>AVG HEART RATE</span><strong>{detail.average_hr != null ? `${detail.average_hr} bpm` : "—"}</strong></div>
            <div><span>MAX HEART RATE</span><strong>{detail.max_hr != null ? `${detail.max_hr} bpm` : "—"}</strong></div>
            <div><span>ELEVATION GAIN</span><strong>{detail.elevation_gain_m != null ? `${detail.elevation_gain_m} m` : "—"}</strong></div>
            <div><span>STEPS</span><strong>{detail.steps != null ? detail.steps.toLocaleString() : "—"}</strong></div>
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section
      className="activities-content"
      id="activities-panel"
      role="tabpanel"
      aria-labelledby="activities-tab"
      hidden={hidden}
    >
      <div className="plan-heading activities-heading">
        <div>
          <div className="eyebrow"><span className="live-dot" /> GARMIN ACTIVITY HISTORY</div>
          <h1>Activities</h1>
          <p className="subtitle">
            {data ? `${formatDate(data.period.from)} – ${formatDate(data.period.to)}` : "Your recent Garmin sessions."}
          </p>
        </div>
        {data && <div className="goal-badge"><strong>{data.total}</strong><span>SESSIONS</span></div>}
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span className="error-symbol">!</span>
          <div>
            <strong>Couldn’t load activities</strong>
            <p>{error}</p>
          </div>
          <button type="button" onClick={() => setReloadKey((current) => current + 1)}>Try again</button>
        </div>
      )}

      <article className="panel activities-history-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">LAST 90 DAYS</div>
            <h2>Activity history</h2>
          </div>
          {data && (
            <span className="activity-count">
              {String(data.activities.length).padStart(2, "0")} / {data.total}
            </span>
          )}
        </div>

        {loading ? (
          <div className="activity-history-placeholder">Loading activities…</div>
        ) : data && data.activities.length > 0 ? (
          <ul className="activity-history-list" aria-label="Garmin activities">
            {data.activities.map((activity) => (
              <li key={activity.id || `${activity.name}-${activity.date}`}>
                <button
                  type="button"
                  className="activity-history-row"
                  onClick={() => openActivity(activity.id)}
                  aria-label={`View details for ${activity.name}`}
                >
                  <span className="activity-mark" aria-hidden="true">
                    {activity.type.toLowerCase().includes("run") ? "↗" : "⌁"}
                  </span>
                  <div className="activity-main">
                    <strong>{activity.name}</strong>
                    <span>{activity.type} · {formatDate(activity.date)}</span>
                  </div>
                  <div className="activity-metrics">
                    <strong>{formatDuration(activity.duration_seconds)}</strong>
                    <span>{activity.distance_km > 0 ? `${activity.distance_km.toFixed(1)} km` : "—"}</span>
                  </div>
                  <span className="activity-chevron" aria-hidden="true">›</span>
                </button>
              </li>
            ))}
          </ul>
        ) : !error ? (
          <div className="activity-history-placeholder">No Garmin activities found in the last 90 days.</div>
        ) : null}

        {data && data.total_pages > 1 && (
          <nav className="pagination" aria-label="Activity pages">
            <button
              type="button"
              onClick={() => changePage(Math.max(1, data.page - 1))}
              disabled={loading || data.page <= 1}
            >
              Previous
            </button>
            <span aria-live="polite">Page {data.page} of {data.total_pages}</span>
            <button
              type="button"
              onClick={() => changePage(Math.min(data.total_pages, data.page + 1))}
              disabled={loading || data.page >= data.total_pages}
            >
              Next
            </button>
          </nav>
        )}
      </article>

    </section>
  );
}

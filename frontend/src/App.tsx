import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import ActivitiesTab from "./ActivitiesTab";
import PlanTab from "./PlanTab";
import StrengthPlanTab from "./StrengthPlanTab";

type Totals = {
  sessions: number;
  distance_km: number;
  duration_seconds: number;
};

type DashboardData = {
  period: { from: string; to: string };
  totals: Totals;
  previous_totals: Totals;
  hevy: {
    available: boolean;
    period: { from: string; to: string };
    totals: { sessions: number; duration_seconds: number; sets: number };
    previous_totals: { sessions: number; duration_seconds: number; sets: number };
    recent_workouts: {
      id: string;
      title: string;
      date: string;
      duration_seconds: number;
      sets: number;
      exercises: number;
    }[];
  };
  daily_training_seconds: {
    date: string;
    seconds: number;
    strength_seconds: number;
  }[];
  activities: {
    id: string;
    name: string;
    type: string;
    date: string | null;
    distance_km: number;
    duration_seconds: number;
  }[];
  garmin_error?: string | null;
  hevy_error?: string | null;
};

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours === 0) return `${minutes}m`;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00Z`));
}

function changeLabel(current: number, previous: number): string {
  if (previous === 0) return current === 0 ? "No change" : "New this week";
  const percentage = Math.round(((current - previous) / previous) * 100);
  if (percentage === 0) return "Same as last week";
  return `${percentage > 0 ? "+" : ""}${percentage}% vs last week`;
}

function App() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "activities" | "plan" | "strength">("overview");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/dashboard");
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.detail ?? `Request failed (${response.status})`);
      }
      setData((await response.json()) as DashboardData);
      setLastSynced(new Date());
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not load Garmin data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const maxDailySeconds = useMemo(
    () =>
      Math.max(
        1,
        ...(data?.daily_training_seconds.map(
          (day) => day.seconds + day.strength_seconds,
        ) ?? []),
      ),
    [data],
  );

  const selectTab = (tab: "overview" | "activities" | "plan" | "strength") => {
    setActiveTab(tab);
  };

  const onTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const tabs: Array<"overview" | "activities" | "plan" | "strength"> =
      ["overview", "activities", "plan", "strength"];
    let nextIndex = index;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    else return;
    event.preventDefault();
    selectTab(tabs[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <main className="page-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="topbar">
        <a className="brand" href="/" aria-label="Garmin training dashboard">
          <span className="brand-mark" aria-hidden="true">
            G
          </span>
          <span>GARMIN<span className="brand-light"> / TRAINING</span></span>
        </a>
        {activeTab === "overview" && (
          <div className="sync-controls">
            {lastSynced && (
              <span className="sync-status" aria-live="polite">
                {loading ? "Syncing…" : `Synced ${lastSynced.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`}
              </span>
            )}
            <button className="refresh-button" onClick={() => void refresh()} disabled={loading}>
              <span aria-hidden="true" className={loading ? "refresh-icon spinning" : "refresh-icon"}>
                ↻
              </span>
              {loading ? "Syncing" : "Refresh"}
            </button>
          </div>
        )}
      </header>

      <nav className="dashboard-tabs" role="tablist" aria-label="Dashboard sections">
        <button
          ref={(element) => { tabRefs.current[0] = element; }}
          id="overview-tab"
          className={`dashboard-tab ${activeTab === "overview" ? "active" : ""}`}
          role="tab"
          aria-selected={activeTab === "overview"}
          aria-controls="overview-panel"
          tabIndex={activeTab === "overview" ? 0 : -1}
          onClick={() => selectTab("overview")}
          onKeyDown={(event) => onTabKeyDown(event, 0)}
        >
          Overview
        </button>
        <button
          ref={(element) => { tabRefs.current[1] = element; }}
          id="activities-tab"
          className={`dashboard-tab ${activeTab === "activities" ? "active" : ""}`}
          role="tab"
          aria-selected={activeTab === "activities"}
          aria-controls="activities-panel"
          tabIndex={activeTab === "activities" ? 0 : -1}
          onClick={() => selectTab("activities")}
          onKeyDown={(event) => onTabKeyDown(event, 1)}
        >
          Activities
        </button>
        <button
          ref={(element) => { tabRefs.current[2] = element; }}
          id="plan-tab"
          className={`dashboard-tab ${activeTab === "plan" ? "active" : ""}`}
          role="tab"
          aria-selected={activeTab === "plan"}
          aria-controls="training-plan-panel"
          tabIndex={activeTab === "plan" ? 0 : -1}
          onClick={() => selectTab("plan")}
          onKeyDown={(event) => onTabKeyDown(event, 2)}
        >
          Marathon plan <span className="tab-period">18 WEEKS</span>
        </button>
        <button
          ref={(element) => { tabRefs.current[3] = element; }}
          id="strength-plan-tab"
          className={`dashboard-tab ${activeTab === "strength" ? "active" : ""}`}
          role="tab"
          aria-selected={activeTab === "strength"}
          aria-controls="strength-plan-panel"
          tabIndex={activeTab === "strength" ? 0 : -1}
          onClick={() => selectTab("strength")}
          onKeyDown={(event) => onTabKeyDown(event, 3)}
        >
          Strength plan <span className="tab-period">18 WEEKS</span>
        </button>
      </nav>

      <div
        id="overview-panel"
        role="tabpanel"
        aria-labelledby="overview-tab"
        hidden={activeTab !== "overview"}
        tabIndex={0}
      >
      <section className="intro" id="main-content">
        <div>
          <div className="eyebrow"><span className="live-dot" /> YOUR TRAINING, AT A GLANCE</div>
          <h1>Weekly training</h1>
          <p className="subtitle">
            {data
              ? `${formatDate(data.period.from)} – ${formatDate(data.period.to)}`
              : "Your recent activity, in one place."}
          </p>
        </div>
        <div className="week-badge"><span aria-hidden="true">⌁</span> LAST 7 DAYS</div>
      </section>

      {(error || data?.garmin_error) && (
        <div className="error-banner" role="alert">
          <span className="error-symbol">!</span>
          <div>
            <strong>Couldn’t load your Garmin data</strong>
            <p>{error || data?.garmin_error}</p>
          </div>
          <button onClick={() => void refresh()}>Try again</button>
        </div>
      )}

      <section className="stats-grid" aria-label="Weekly training totals">
        <StatCard
          icon="◷"
          label="GARMIN TRAINING TIME"
          value={data ? formatDuration(data.totals.duration_seconds) : "—"}
          trend={data ? changeLabel(data.totals.duration_seconds, data.previous_totals.duration_seconds) : ""}
          loading={loading && !data}
        />
        <StatCard
          icon="↗"
          label="DISTANCE"
          value={data ? `${data.totals.distance_km.toFixed(1)} km` : "—"}
          trend={data ? changeLabel(data.totals.distance_km, data.previous_totals.distance_km) : ""}
          loading={loading && !data}
        />
        <StatCard
          icon="◎"
          label="SESSIONS"
          value={data ? String(data.totals.sessions) : "—"}
          trend={data ? changeLabel(data.totals.sessions, data.previous_totals.sessions) : ""}
          loading={loading && !data}
        />
        <StatCard
          icon="＋"
          label="STRENGTH SESSIONS"
          value={data?.hevy?.available ? String(data.hevy.totals.sessions) : "—"}
          trend={
            data?.hevy?.available
              ? `${formatDuration(data.hevy.totals.duration_seconds)} · ${data.hevy.totals.sets} sets`
              : "Add a Hevy CSV to see strength training"
          }
          loading={loading && !data}
        />
      </section>

      <section className="content-grid">
        <article className="panel volume-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">CONSISTENCY</div>
              <h2>Training volume</h2>
            </div>
            <span className="panel-unit">TIME / DAY</span>
          </div>
          {data ? (
            <div className="chart" role="img" aria-label="Daily training time by Garmin activities and Hevy strength workouts for the last seven days">
              {data.daily_training_seconds.map((day) => {
                const date = new Date(`${day.date}T12:00:00Z`);
                const totalSeconds = day.seconds + day.strength_seconds;
                const height = totalSeconds === 0 ? 4 : Math.max(10, (totalSeconds / maxDailySeconds) * 100);
                const garminShare = totalSeconds > 0 ? (day.seconds / totalSeconds) * 100 : 0;
                const strengthShare = totalSeconds > 0 ? (day.strength_seconds / totalSeconds) * 100 : 0;
                return (
                  <div className="chart-column" key={day.date}>
                    <span className="chart-value">
                      {totalSeconds > 0 ? formatDuration(totalSeconds) : ""}
                    </span>
                    <div className="bar-track">
                      <div
                        className={`bar ${totalSeconds === 0 ? "bar-empty" : ""}`}
                        style={{ height: `${height}%` }}
                        title={`${formatDuration(day.seconds)} Garmin · ${formatDuration(day.strength_seconds)} strength`}
                      >
                        {day.seconds > 0 && (
                          <span className="bar-segment garmin-segment" style={{ height: `${garminShare}%` }} />
                        )}
                        {day.strength_seconds > 0 && (
                          <span className="bar-segment strength-segment" style={{ height: `${strengthShare}%` }} />
                        )}
                      </div>
                    </div>
                    <span className="chart-day">
                      {new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(date)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="chart-placeholder">{loading ? "Loading your week…" : "Connect Garmin to see your training."}</div>
          )}
          <div className="chart-legend" aria-label="Chart legend">
            <span><i className="legend-swatch garmin-swatch" /> Garmin activity</span>
            <span><i className="legend-swatch strength-swatch" /> Strength (Hevy)</span>
          </div>
          {data && (
            <table className="sr-only">
              <caption>Daily training time for the last seven days</caption>
              <thead>
                <tr><th scope="col">Date</th><th scope="col">Garmin activity</th><th scope="col">Hevy strength</th></tr>
              </thead>
              <tbody>
                {data.daily_training_seconds.map((day) => (
                  <tr key={day.date}>
                    <th scope="row">{formatDate(day.date)}</th>
                    <td>{formatDuration(day.seconds)}</td>
                    <td>{formatDuration(day.strength_seconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </article>

        <article className="panel activities-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">ON THE MOVE</div>
              <h2>Recent sessions</h2>
            </div>
            <span className="activity-count">{data ? String(data.activities.length).padStart(2, "0") : "—"}</span>
          </div>
          {data && data.activities.length > 0 ? (
            <ul className="activity-list">
              {data.activities.map((activity) => (
                <li className="activity-row" key={activity.id || `${activity.name}-${activity.date}`}>
                  <span className="activity-mark" aria-hidden="true">{activity.type.toLowerCase().includes("run") ? "↗" : "⌁"}</span>
                  <div className="activity-main">
                    <strong>{activity.name}</strong>
                    <span>{activity.type} · {activity.date ? formatDate(activity.date) : "Date unavailable"}</span>
                  </div>
                  <div className="activity-metrics">
                    <strong>{formatDuration(activity.duration_seconds)}</strong>
                    <span>{activity.distance_km > 0 ? `${activity.distance_km.toFixed(1)} km` : "—"}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-state">
              <span aria-hidden="true">⌁</span>
              <p>{loading ? "Loading sessions…" : "No sessions in this 7-day window."}</p>
            </div>
          )}
        </article>
      </section>

      <section className="strength-section">
        <article className="panel strength-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">STRENGTH TRAINING · HEVY</div>
              <h2>Recent workouts</h2>
            </div>
            {data?.hevy?.available && (
              <span className="strength-week-total">
                {data.hevy.totals.sessions} this week · {data.hevy.totals.sets} sets
              </span>
            )}
          </div>
          {!data?.hevy?.available ? (
            <div className="strength-empty">
              {data?.hevy_error
                ? data.hevy_error
                : "Add a Hevy CSV export to include strength workouts in this dashboard."}
            </div>
          ) : data.hevy.recent_workouts.length > 0 ? (
            <ul className="hevy-list">
              {data.hevy.recent_workouts.map((workout) => (
                <li className="hevy-row" key={workout.id}>
                  <span className="activity-mark" aria-hidden="true">＋</span>
                  <div className="hevy-main">
                    <strong>{workout.title}</strong>
                    <span>
                      {formatDate(workout.date)} · {workout.exercises} exercises · {workout.sets} sets
                    </span>
                  </div>
                  <div className="hevy-duration">{formatDuration(workout.duration_seconds)}</div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="strength-empty">
              No Hevy workouts in this 7-day window.{" "}
              {data.hevy.previous_totals.sessions > 0 &&
                `${data.hevy.previous_totals.sessions} session${data.hevy.previous_totals.sessions === 1 ? "" : "s"} in the previous week.`}
            </div>
          )}
        </article>
      </section>

      <footer>
        <span>PERSONAL TRAINING SNAPSHOT</span>
        <span>Data provided by Garmin Connect</span>
      </footer>
      </div>
      <ActivitiesTab hidden={activeTab !== "activities"} />
      <PlanTab hidden={activeTab !== "plan"} />
      <StrengthPlanTab hidden={activeTab !== "strength"} />
    </main>
  );
}

function StatCard({
  icon,
  label,
  value,
  trend,
  loading,
}: {
  icon: string;
  label: string;
  value: string;
  trend: string;
  loading: boolean;
}) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className="stat-icon" aria-hidden="true">{icon}</span>
        <span className="stat-label">{label}</span>
      </div>
      <div className={loading ? "stat-value shimmer" : "stat-value"}>{value}</div>
      <div className="stat-trend">{trend || "Compared with previous 7 days"}</div>
    </article>
  );
}

export default App;

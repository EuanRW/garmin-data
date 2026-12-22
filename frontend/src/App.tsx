import { useCallback, useEffect, useMemo, useState } from "react";
import PlanTab from "./PlanTab";

type Totals = {
  sessions: number;
  distance_km: number;
  duration_seconds: number;
};

type DashboardData = {
  period: { from: string; to: string };
  totals: Totals;
  previous_totals: Totals;
  daily_training_seconds: { date: string; seconds: number }[];
  activities: {
    id: string;
    name: string;
    type: string;
    date: string | null;
    distance_km: number;
    duration_seconds: number;
  }[];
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
  const [activeTab, setActiveTab] = useState<"overview" | "plan">("overview");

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
        ...(data?.daily_training_seconds.map((day) => day.seconds) ?? []),
      ),
    [data],
  );

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Garmin training dashboard">
          <span className="brand-mark" aria-hidden="true">
            G
          </span>
          <span>GARMIN<span className="brand-light"> / TRAINING</span></span>
        </a>
        {activeTab === "overview" && (
          <button className="refresh-button" onClick={() => void refresh()} disabled={loading}>
            <span aria-hidden="true" className={loading ? "refresh-icon spinning" : "refresh-icon"}>
              ↻
            </span>
            {loading ? "Syncing" : "Refresh"}
          </button>
        )}
      </header>

      <nav className="dashboard-tabs" role="tablist" aria-label="Dashboard sections">
        <button
          id="overview-tab"
          className={`dashboard-tab ${activeTab === "overview" ? "active" : ""}`}
          role="tab"
          aria-selected={activeTab === "overview"}
          aria-controls="overview-panel"
          onClick={() => setActiveTab("overview")}
        >
          Overview
        </button>
        <button
          id="plan-tab"
          className={`dashboard-tab ${activeTab === "plan" ? "active" : ""}`}
          role="tab"
          aria-selected={activeTab === "plan"}
          aria-controls="training-plan-panel"
          onClick={() => setActiveTab("plan")}
        >
          Marathon plan <span className="tab-period">18 WEEKS</span>
        </button>
      </nav>

      <div
        id="overview-panel"
        role="tabpanel"
        aria-labelledby="overview-tab"
        hidden={activeTab !== "overview"}
      >
      <section className="intro">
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

      {error && (
        <div className="error-banner" role="alert">
          <span className="error-symbol">!</span>
          <div>
            <strong>Couldn’t load your Garmin data</strong>
            <p>{error}</p>
          </div>
          <button onClick={() => void refresh()}>Try again</button>
        </div>
      )}

      <section className="stats-grid" aria-label="Weekly training totals">
        <StatCard
          icon="◷"
          label="TRAINING TIME"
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
            <div className="chart" role="img" aria-label="Training time by day for the last seven days">
              {data.daily_training_seconds.map((day) => {
                const date = new Date(`${day.date}T12:00:00Z`);
                const height = day.seconds === 0 ? 4 : Math.max(10, (day.seconds / maxDailySeconds) * 100);
                return (
                  <div className="chart-column" key={day.date}>
                    <span className="chart-value">
                      {day.seconds > 0 ? formatDuration(day.seconds) : ""}
                    </span>
                    <div className="bar-track">
                      <div className={`bar ${day.seconds === 0 ? "bar-empty" : ""}`} style={{ height: `${height}%` }} />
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

      <footer>
        <span>PERSONAL TRAINING SNAPSHOT</span>
        <span>Data provided by Garmin Connect</span>
      </footer>
      </div>
      <PlanTab hidden={activeTab !== "plan"} />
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

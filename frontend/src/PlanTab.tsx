import { useState } from "react";

type TrainingWeek = {
  easyKm: number;
  workoutKm: number;
  workout: string;
  longKm: number;
  longRun: string;
  phase?: string;
  optional?: string;
};

const startDate = new Date(Date.UTC(2027, 0, 4));

const weeks: TrainingWeek[] = [
  { easyKm: 8, workoutKm: 8, workout: "6 × 2 min comfortably hard, 2 min easy jog between", longKm: 20, longRun: "Easy, conversational" },
  { easyKm: 8, workoutKm: 10, workout: "3 × 6 min at controlled threshold effort, 2 min easy", longKm: 22, longRun: "Easy, conversational" },
  { easyKm: 8, workoutKm: 11, workout: "6 × 800 m at controlled 10K effort, 400 m jog", longKm: 24, longRun: "Easy, conversational", optional: "Optional 4th run: 5 km very easy if fresh" },
  { easyKm: 7, workoutKm: 9, workout: "6 × 2 min steady, never straining", longKm: 18, longRun: "Easy cutback", phase: "Cutback" },
  { easyKm: 8, workoutKm: 11, workout: "3 × 2 km at provisional marathon effort, 1 km easy", longKm: 24, longRun: "Easy; finish steady only if feeling good", optional: "Optional 4th run: 5 km very easy if fresh" },
  { easyKm: 8, workoutKm: 12, workout: "4 × 2 km at provisional marathon effort, 1 km easy", longKm: 26, longRun: "Easy, conversational", optional: "Optional 4th run: 5–6 km very easy if fresh" },
  { easyKm: 9, workoutKm: 12, workout: "3 × 10 min at controlled threshold effort, 3 min easy", longKm: 28, longRun: "Easy, conversational", optional: "Optional 4th run: 5–6 km very easy if fresh" },
  { easyKm: 8, workoutKm: 10, workout: "5 × 3 min at controlled 10K effort, 2 min easy", longKm: 22, longRun: "Easy cutback", phase: "Cutback" },
  { easyKm: 9, workoutKm: 13, workout: "3 × 3 km at provisional marathon effort, 1 km easy", longKm: 28, longRun: "Easy; last 5 km steady if feeling good", optional: "Optional 4th run: 6 km very easy if fresh" },
  { easyKm: 9, workoutKm: 13, workout: "2 × 20 min at controlled threshold effort, 4 min easy", longKm: 30, longRun: "Easy, conversational", optional: "Optional 4th run: 6 km very easy if fresh" },
  { easyKm: 10, workoutKm: 14, workout: "2 × 4 km at provisional marathon effort, 1 km easy", longKm: 30, longRun: "Easy; last 6 km steady only if feeling good", optional: "Optional 4–6 km very easy if fresh" },
  { easyKm: 8, workoutKm: 11, workout: "3 × 8 min at controlled threshold effort, 2 min easy", longKm: 24, longRun: "Easy cutback", phase: "Cutback" },
  { easyKm: 10, workoutKm: 14, workout: "3 × 3 km at provisional marathon effort, 1 km easy", longKm: 30, longRun: "Easy, conversational", optional: "Optional 4–6 km very easy if fresh" },
  { easyKm: 10, workoutKm: 14, workout: "2 × 5 km at provisional marathon effort, 1 km easy", longKm: 32, longRun: "Easy, conversational; peak long run", phase: "Peak", optional: "Optional 4 km only if fully recovered" },
  { easyKm: 9, workoutKm: 13, workout: "2 × 4 km at provisional marathon effort, 1 km easy", longKm: 28, longRun: "Include 6–8 km at marathon effort only if controlled", optional: "Optional 4 km very easy if fresh" },
  { easyKm: 8, workoutKm: 11, workout: "3 × 1 km at marathon effort, full easy recovery", longKm: 24, longRun: "Easy, begin taper", phase: "Taper" },
  { easyKm: 7, workoutKm: 9, workout: "3 × 1 km at marathon effort, relaxed and controlled", longKm: 18, longRun: "Easy, keep it comfortable", phase: "Taper" },
  { easyKm: 5, workoutKm: 5, workout: "Easy jog with 4 × 20 sec relaxed strides", longKm: 18, longRun: "Easy; replace with race day only if your event is booked this week", phase: "Taper" },
];

function weekDate(index: number, offset: number): Date {
  const date = new Date(startDate);
  date.setUTCDate(date.getUTCDate() + index * 7 + offset);
  return date;
}

function dateLabel(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

function totalKm(week: TrainingWeek, index: number): string {
  const total = week.easyKm + week.workoutKm + week.longKm;
  return index === weeks.length - 1 ? `~${total.toFixed(1)}` : `~${total}`;
}

function PlanTab({ hidden }: { hidden: boolean }) {
  const [openWeek, setOpenWeek] = useState(() => {
    const today = new Date();
    const elapsedDays = Math.floor(
      (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - startDate.getTime()) / 86400000,
    );
    return Math.max(0, Math.min(weeks.length - 1, Math.floor(elapsedDays / 7)));
  });

  return (
    <section
      className="plan-content"
      id="training-plan-panel"
      role="tabpanel"
      aria-labelledby="plan-tab"
      hidden={hidden}
    >
      <div className="plan-heading">
        <div>
          <div className="eyebrow"><span className="live-dot" /> 18-WEEK BUILD · STARTS MON 4 JAN 2027</div>
          <h1>Marathon plan</h1>
          <p className="subtitle">A progressive three-run plan, built around your gym and recovery routine.</p>
        </div>
        <div className="goal-badge"><strong>SUB 3:30</strong><span>STRETCH GOAL</span></div>
      </div>

      <div className="plan-notice">
        <span className="notice-mark" aria-hidden="true">i</span>
        <p>
          Your 28 km run is a strong endurance marker, but it does not confirm marathon pace.
          Treat 3:30 as a stretch goal: 4:59/km is provisional, and should feel controlled in
          training. Reassess after the specific workouts and a tune-up effort; never force the pace.
          No event date is set yet—the 18-week block runs through Sunday 9 May. Week 18 stays an
          easy taper unless a marathon is actually booked for that week; do not run 42.2 km as training.
        </p>
      </div>

      <div className="plan-highlights">
        <article className="plan-highlight">
          <span className="eyebrow">RUNNING</span>
          <strong>3 runs / week</strong>
          <span>Easy · quality · long</span>
        </article>
        <article className="plan-highlight">
          <span className="eyebrow">PEAK WEEK</span>
          <strong>~56 km</strong>
          <span>Week 14 · 32 km long run</span>
        </article>
        <article className="plan-highlight">
          <span className="eyebrow">OPTIONAL</span>
          <strong>4th easy run</strong>
          <span>Only when recovered</span>
        </article>
      </div>

      <div className="panel schedule-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">YOUR WEEKLY RHYTHM</div>
            <h2>Runs, strength & recovery</h2>
          </div>
          <span className="panel-unit">REPEAT WEEKLY</span>
        </div>
        <div className="schedule-grid">
          <div className="schedule-run"><strong>MON</strong><span>Easy run option / easy swim</span></div>
          <div><strong>TUE</strong><span>Leg strength</span></div>
          <div><strong>WED</strong><span>Upper body / rest</span></div>
          <div className="schedule-run"><strong>THU</strong><span>Quality run</span></div>
          <div className="schedule-run"><strong>FRI</strong><span>Easy run option + upper body</span></div>
          <div><strong>SAT</strong><span>Rest</span></div>
          <div className="schedule-run"><strong>SUN</strong><span>Long run</span></div>
        </div>
        <p className="schedule-note">
          Choose Monday or Friday for the easy run—only one, and keep it conversational. Fit in one
          easy swim on the other day or wherever it best supports recovery. Friday follows the Thursday
          workout, so move the easy run to Monday if you need more space; keep leg lifts controlled,
          avoid training to failure, and reduce leg volume during peak and taper weeks.
        </p>
      </div>

      <div className="plan-table-heading">
        <div>
          <div className="eyebrow">WEEK BY WEEK</div>
          <h2>Training schedule</h2>
        </div>
        <span>Distance targets are approximate</span>
      </div>
      <div className="week-list">
        {weeks.map((week, index) => {
          const start = weekDate(index, 0);
          const end = weekDate(index, 6);
          const isOpen = openWeek === index;
          return (
            <details
              className="week-item"
              key={index}
              open={isOpen}
              onToggle={(event) => {
                if (event.currentTarget.open) setOpenWeek(index);
              }}
            >
              <summary>
                <span className="week-number">W{String(index + 1).padStart(2, "0")}</span>
                <span className="week-dates">{dateLabel(start)} – {dateLabel(end)}</span>
                {week.phase && <span className={`phase-tag ${week.phase.toLowerCase().replace(" ", "-")}`}>{week.phase}</span>}
                <span className="week-km">{totalKm(week, index)} km</span>
                <span className="week-chevron" aria-hidden="true">⌄</span>
              </summary>
              <div className="week-details">
                <div className="run-detail">
                  <span className="run-kind">EASY RUN · MON OR FRI</span>
                  <span>{week.easyKm} km · conversational, relaxed</span>
                </div>
                <div className="run-detail">
                  <span className="run-kind">THURSDAY QUALITY</span>
                  <span>{week.workoutKm} km total · {week.workout}</span>
                </div>
                <div className="run-detail">
                  <span className="run-kind">{index === weeks.length - 1 ? "RACE" : "SUNDAY LONG RUN"}</span>
                  <span>{week.longKm} km · {week.longRun}</span>
                </div>
                {week.optional && (
                  <div className="optional-run">
                    <span>OPTIONAL EXTRA</span>
                    <p>{week.optional}. Use it only when fresh, in place of the easy swim or an upper-body gym session. Skip it if tired; do not make up missed runs.</p>
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </div>

      <div className="plan-guidance">
        <article className="panel guidance-panel">
          <div className="eyebrow">EFFORT GUIDE</div>
          <h2>Let effort set the pace</h2>
          <ul>
            <li><strong>Easy / long:</strong> conversational, RPE 3–4 out of 10.</li>
            <li><strong>Threshold:</strong> controlled-hard, RPE 7; short phrases, not all-out.</li>
            <li><strong>Marathon effort:</strong> start by feel, RPE 5–6. 4:59/km is a test target, not a requirement.</li>
          </ul>
        </article>
        <article className="panel guidance-panel">
          <div className="eyebrow">RECOVERY & FUEL</div>
          <h2>Make the work sustainable</h2>
          <ul>
            <li>Keep the swim easy; protect Saturday as a rest day.</li>
            <li>Practice race fueling on long runs, building toward 60–90 g carbohydrate/hour if tolerated.</li>
            <li>Persistent pain, altered stride, or unusual fatigue means stop and reassess—not push through.</li>
          </ul>
        </article>
      </div>
      <p className="plan-footnote">
        The schedule is a starting point, not medical advice. Once you choose a race, shift the taper so
        race day falls in week 18. Without a booked race that week, keep the 18 km easy long run. Add the
        optional run only when the core three runs and recovery are going well.
      </p>
    </section>
  );
}

export default PlanTab;

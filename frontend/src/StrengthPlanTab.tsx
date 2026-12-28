import { useState } from "react";

type StrengthWeek = {
  phase: string;
  squat: string;
  upper: string;
  curl: string;
  muscleUp: string;
  core: string;
  lowerAccessory: string;
  deload?: boolean;
};

const weeks: StrengthWeek[] = [
  { phase: "Base", squat: "3 × 6 @ RPE 6", upper: "3 × 8 @ RPE 6", curl: "3 × 10", muscleUp: "4 × 2, crisp reps", core: "Hanging knee raise 3 × 8–12", lowerAccessory: "RDL 2 × 8 + leg curl 2 × 10" },
  { phase: "Base", squat: "3 × 6 @ RPE 6–7", upper: "3 × 8 @ RPE 6–7", curl: "3 × 10–12", muscleUp: "4 × 2–3, crisp reps", core: "Weighted sit-up 3 × 8–10", lowerAccessory: "RDL 2 × 8 + leg curl 2 × 10" },
  { phase: "Base", squat: "3 × 6 @ RPE 7", upper: "3 × 8 @ RPE 7", curl: "3 × 10–12", muscleUp: "4 × 3, stop before grind", core: "Hanging knee raise 3 × 10–12", lowerAccessory: "RDL 2 × 8 + leg curl 2 × 10" },
  { phase: "Deload", squat: "2 × 5 @ RPE 5–6", upper: "2 × 8 @ RPE 5–6", curl: "2 × 10 easy", muscleUp: "3 × 2 easy", core: "Dead bug 2 × 8/side", lowerAccessory: "Skip accessories or 1 light set each", deload: true },
  { phase: "Build", squat: "4 × 5 @ RPE 6–7", upper: "4 × 6 @ RPE 6–7", curl: "3 × 8–12", muscleUp: "4 × 3, perfect reps", core: "Weighted sit-up 3 × 8–10", lowerAccessory: "RDL 2 × 6–8 + leg curl 2 × 10" },
  { phase: "Build", squat: "4 × 5 @ RPE 7", upper: "4 × 6 @ RPE 7", curl: "3 × 8–12", muscleUp: "5 × 2–3, perfect reps", core: "Hanging knee raise 3 × 10–15", lowerAccessory: "RDL 2 × 6–8 + leg curl 2 × 10" },
  { phase: "Build", squat: "4 × 4–5 @ RPE 7", upper: "4 × 6 @ RPE 7–8", curl: "3 × 8–10", muscleUp: "5 × 3, stop before grind", core: "Weighted sit-up 3 × 8–12", lowerAccessory: "RDL 2 × 6–8 + leg curl 2 × 10" },
  { phase: "Deload", squat: "2 × 4 @ RPE 5–6", upper: "2 × 6 @ RPE 5–6", curl: "2 × 10 easy", muscleUp: "3 × 2 easy", core: "Dead bug 2 × 8/side", lowerAccessory: "Skip accessories or 1 light set each", deload: true },
  { phase: "Strength", squat: "4 × 4 @ RPE 7", upper: "4 × 5 @ RPE 7", curl: "3 × 8–10", muscleUp: "5 × 2–3, strict and fresh", core: "Hanging knee raise 3 × 10–15", lowerAccessory: "RDL 2 × 6 + leg curl 2 × 8–10" },
  { phase: "Strength", squat: "4 × 4 @ RPE 7–8", upper: "4 × 5 @ RPE 7–8", curl: "3 × 8–10", muscleUp: "5 × 3, no failed reps", core: "Weighted sit-up 3 × 8–10", lowerAccessory: "RDL 2 × 6 + leg curl 2 × 8–10" },
  { phase: "Strength", squat: "4 × 3–4 @ RPE 7–8", upper: "4 × 4–5 @ RPE 8 max", curl: "3 × 8", muscleUp: "4 × 3, no failed reps", core: "Hanging knee raise 3 × 12–15", lowerAccessory: "RDL 2 × 6 + leg curl 2 × 8" },
  { phase: "Deload", squat: "2 × 4 @ RPE 5–6", upper: "2 × 5 @ RPE 5–6", curl: "2 × 8–10 easy", muscleUp: "3 × 2 easy", core: "Dead bug 2 × 8/side", lowerAccessory: "Skip accessories or 1 light set each", deload: true },
  { phase: "Marathon peak", squat: "3 × 3 @ RPE 6–7", upper: "3 × 5 @ RPE 7", curl: "2 × 8–10", muscleUp: "4 × 2, stay fresh", core: "Weighted sit-up 2 × 8", lowerAccessory: "RDL 1–2 × 6; skip leg curl if tired" },
  { phase: "Marathon peak", squat: "2 × 3 @ RPE 6", upper: "2 × 5 @ RPE 6–7", curl: "2 × 8", muscleUp: "3 × 2, easy technique", core: "Hanging knee raise 2 × 10", lowerAccessory: "Skip RDL and leg curl" },
  { phase: "Marathon peak", squat: "2 × 3 @ RPE 6", upper: "2 × 5 @ RPE 6", curl: "2 × 8", muscleUp: "3 × 2, easy technique", core: "Weighted sit-up 2 × 8", lowerAccessory: "Skip lower accessories" },
  { phase: "Taper", squat: "2 × 3 @ RPE 5–6", upper: "2 × 5 @ RPE 5–6", curl: "2 × 8 easy", muscleUp: "2 × 2 easy", core: "Dead bug 2 × 6/side", lowerAccessory: "None" },
  { phase: "Taper", squat: "1–2 × 3 @ RPE 5", upper: "2 × 4 @ RPE 5", curl: "1–2 × 8 easy", muscleUp: "2 × 1–2 easy", core: "Dead bug 2 × 6/side", lowerAccessory: "None" },
  { phase: "Race week", squat: "No lifting", upper: "No lifting", curl: "No lifting", muscleUp: "No muscle-ups", core: "Optional gentle mobility only", lowerAccessory: "None" },
];

const startDate = new Date(Date.UTC(2027, 0, 4));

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

function StrengthPlanTab({ hidden }: { hidden: boolean }) {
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
      id="strength-plan-panel"
      role="tabpanel"
      aria-labelledby="strength-plan-tab"
      hidden={hidden}
    >
      <div className="plan-heading">
        <div>
          <div className="eyebrow"><span className="live-dot" /> 18-WEEK STRENGTH BUILD · 4 JAN – 9 MAY 2027</div>
          <h1>Strength plan</h1>
          <p className="subtitle">Build strength while keeping your Thursday quality run and Sunday long run protected.</p>
        </div>
        <div className="goal-badge"><strong>3 DAYS</strong><span>GYM / WEEK</span></div>
      </div>

      <div className="plan-notice">
        <span className="notice-mark" aria-hidden="true">i</span>
        <p>
          Your Hevy log shows squat 100 kg × 8, dumbbell curl recorded at 44 kg × 10,
          bodyweight muscle-ups 3 × 3, weighted sit-ups 25 kg × 10 and hanging knee raises.
          These are historical references, not prescribed working weights. Your close-grip bench
          baseline is not logged, so use the effort targets below and start conservatively.
        </p>
      </div>

      <div className="strength-focus-grid">
        <article className="strength-focus">
          <span className="eyebrow">SQUAT</span>
          <strong>Back squat</strong>
          <span>Tue · Low-volume progressive strength</span>
          <small>Log reference: 100 kg × 8</small>
        </article>
        <article className="strength-focus">
          <span className="eyebrow">PRESS</span>
          <strong>Close-grip bench</strong>
          <span>Wed main lift · Fri lighter practice</span>
          <small>Choose load by RPE; no close-grip baseline logged</small>
        </article>
        <article className="strength-focus">
          <span className="eyebrow">PULL & ARMS</span>
          <strong>Muscle-up + curl</strong>
          <span>Skill first, curls twice weekly</span>
          <small>Keep muscle-ups crisp; no grinding reps</small>
        </article>
        <article className="strength-focus">
          <span className="eyebrow">TRUNK</span>
          <strong>Progressive core</strong>
          <span>Hanging raise / weighted sit-up</span>
          <small>Progress range or control before adding load</small>
        </article>
      </div>

      <div className="panel strength-schedule-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">INTEGRATED WEEKLY RHYTHM</div>
            <h2>Lift around the runs</h2>
          </div>
          <span className="panel-unit">JAN – MAY</span>
        </div>
        <div className="strength-week-grid">
          <div><strong>MON</strong><span>Easy run <em>or</em> easy swim</span></div>
          <div className="lift-day"><strong>TUE</strong><span>Squat + short lower accessories</span></div>
          <div className="lift-day"><strong>WED</strong><span>Muscle-up skill + close-grip bench</span></div>
          <div className="run-day"><strong>THU</strong><span>Quality run</span></div>
          <div className="lift-day"><strong>FRI</strong><span>Upper-body volume + optional easy run</span></div>
          <div><strong>SAT</strong><span>Rest</span></div>
          <div className="run-day"><strong>SUN</strong><span>Long run</span></div>
        </div>
        <p className="schedule-note">
          Keep Tuesday squat work at least 3 reps from failure so Thursday’s workout stays good.
          If your legs are heavy on Thursday, remove one squat set or the RDLs next week—not the run.
          Keep Friday lifting upper-body only; if you run Friday, separate the sessions by several hours.
          Keep Monday’s swim easy and avoid adding missed sessions elsewhere in the week.
        </p>
      </div>

      <div className="strength-week-heading">
        <div>
          <div className="eyebrow">PROGRESSION · 18 WEEKS</div>
          <h2>Session prescriptions</h2>
        </div>
        <span>RPE 6 ≈ 4 reps in reserve · RPE 8 ≈ 2 reps in reserve</span>
      </div>
      <div className="week-list">
        {weeks.map((week, index) => {
          const start = weekDate(index, 0);
          const end = weekDate(index, 6);
          const raceWeek = index === weeks.length - 1;
          const taperWeek = index >= 15;
          const rowSets = week.deload ? 2 : index >= 12 ? 2 : 3;
          const wednesdayCurl = week.deload || taperWeek
            ? "1 × 10 easy curl"
            : "2 × 10 curl @ RPE 6";
          return (
            <details
              className="week-item"
              key={index}
              open={openWeek === index}
              onToggle={(event) => {
                if (event.currentTarget.open) setOpenWeek(index);
              }}
            >
              <summary>
                <span className="week-number">W{String(index + 1).padStart(2, "0")}</span>
                <span className="week-dates">{dateLabel(start)} – {dateLabel(end)}</span>
                <span className={`phase-tag ${week.deload ? "cutback" : week.phase.toLowerCase().replace(/ /g, "-")}`}>{week.phase}</span>
                <span className="week-km">{week.deload ? "DELOAD" : index >= 15 ? "TAPER" : "BUILD"}</span>
                <span className="week-chevron" aria-hidden="true">⌄</span>
              </summary>
              <div className="week-details strength-week-details">
                {raceWeek ? (
                  <div className="run-detail">
                    <span className="run-kind">RACE WEEK</span>
                    <span>No gym lifting this week; prioritize the taper, sleep and recovery.</span>
                  </div>
                ) : (
                  <>
                    <div className="run-detail">
                      <span className="run-kind">TUE · LOWER</span>
                      <span>Back squat {week.squat}; then {week.lowerAccessory}. Rest 2–3 min on squats.</span>
                    </div>
                    <div className="run-detail">
                      <span className="run-kind">WED · UPPER A</span>
                      <span>
                        Muscle-up {week.muscleUp}; close-grip bench {week.upper}; bent-over row {rowSets} × 8–10;
                        {" "}{wednesdayCurl}.
                      </span>
                    </div>
                    <div className="run-detail">
                      <span className="run-kind">FRI · UPPER B</span>
                      <span>
                        {taperWeek ? "No Friday bench during taper; " : "Close-grip bench 2 × 8 @ RPE 6; "}
                        dumbbell curl {week.curl}; core: {week.core}.
                      </span>
                    </div>
                  </>
                )}
              </div>
            </details>
          );
        })}
      </div>

      <div className="plan-guidance">
        <article className="panel guidance-panel">
          <div className="eyebrow">PROGRESSION RULES</div>
          <h2>Earn each increase</h2>
          <ul>
            <li>Use the first week to find loads that meet the listed RPE with clean technique; no max testing.</li>
            <li>When every set is within the target RPE, add the smallest available increment next week. Otherwise repeat or reduce load.</li>
            <li>For curls and core, reach the top of the rep range with control before adding a small amount of load.</li>
            <li>Use the logged 100 kg squat only as context; after the running build starts, choose the actual load by how fresh you are that day.</li>
          </ul>
        </article>
        <article className="panel guidance-panel">
          <div className="eyebrow">MUSCLE-UP & RECOVERY</div>
          <h2>Keep quality high</h2>
          <ul>
            <li>Muscle-ups come first on Wednesday. End the set if transition speed or shape breaks down; use band assistance for clean practice.</li>
            <li>Keep at least 48 hours between lower-body lifting and the Thursday workout; no failure reps or new high-soreness exercises.</li>
            <li>Weeks 4, 8 and 12 cut volume; weeks 13–15 reduce leg accessories during the marathon peak; weeks 16–18 taper.</li>
            <li>Stop for sharp pain or altered movement and seek qualified advice if symptoms persist.</li>
          </ul>
        </article>
      </div>
      <p className="plan-footnote">
        This strength block is designed to accompany the existing 18-week run plan, not to maximize
        lifting at the expense of running. If recovery deteriorates, remove Friday upper-body volume,
        then lower accessories, while keeping the main run sessions comfortable and consistent.
      </p>
    </section>
  );
}

export default StrengthPlanTab;

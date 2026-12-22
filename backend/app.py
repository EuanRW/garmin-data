import csv
import os
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from garminconnect import (
    Garmin,
    GarminConnectAuthenticationError,
    GarminConnectConnectionError,
    GarminConnectTooManyRequestsError,
)

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

PROJECT_ROOT = Path(__file__).resolve().parents[1]
HEVY_COLUMNS = {"title", "start_time", "end_time", "exercise_title", "set_index"}

app = FastAPI(title="Garmin Training Dashboard API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


class MfaRequiredError(GarminConnectAuthenticationError):
    pass


def _mfa_code() -> str:
    code = os.getenv("GARMIN_MFA_CODE")
    if not code:
        raise MfaRequiredError("Set GARMIN_MFA_CODE to complete the initial sign-in.")
    return code


def _garmin_client() -> Garmin:
    tokenstore = Path(os.getenv("GARMINTOKENS", ".garmin_tokens")).expanduser()
    if not tokenstore.is_absolute():
        tokenstore = Path(__file__).resolve().parents[1] / tokenstore
    tokenstore.mkdir(mode=0o700, parents=True, exist_ok=True)

    client = Garmin()
    try:
        client.login(str(tokenstore))
        return client
    except GarminConnectAuthenticationError:
        email = os.getenv("GARMIN_EMAIL")
        password = os.getenv("GARMIN_PASSWORD")
        if not email or not password:
            raise HTTPException(
                status_code=503,
                detail="Set GARMIN_EMAIL and GARMIN_PASSWORD in the local .env file.",
            ) from None

    client = Garmin(email=email, password=password, prompt_mfa=_mfa_code)
    try:
        client.login(str(tokenstore))
    except MfaRequiredError:
        raise HTTPException(
            status_code=428,
            detail=(
                "Garmin requires MFA. Set GARMIN_MFA_CODE in .env, restart the API, "
                "and remove the code after the first successful sign-in."
            ),
        ) from None
    except GarminConnectAuthenticationError as error:
        raise HTTPException(
            status_code=401,
            detail=f"Garmin rejected the credentials or MFA code: {error}",
        ) from error
    return client


def _activity_day(activity: dict[str, Any]) -> date | None:
    timestamp = activity.get("startTimeLocal") or activity.get("startTimeGMT")
    if not isinstance(timestamp, str) or len(timestamp) < 10:
        return None
    try:
        return date.fromisoformat(timestamp[:10])
    except ValueError:
        return None


def _number(value: Any) -> float:
    try:
        return float(value or 0)
    except (TypeError, ValueError):
        return 0


def _activity_summary(activity: dict[str, Any]) -> dict[str, Any]:
    activity_type = activity.get("activityType") or {}
    if isinstance(activity_type, dict):
        activity_type = activity_type.get("typeKey") or "activity"
    activity_day = _activity_day(activity)
    return {
        "id": str(activity.get("activityId", "")),
        "name": activity.get("activityName") or "Activity",
        "type": str(activity_type).replace("_", " ").title(),
        "date": activity_day.isoformat() if activity_day else None,
        "distance_km": round(_number(activity.get("distance")) / 1000, 2),
        "duration_seconds": round(_number(activity.get("duration"))),
    }


def _totals(activities: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "sessions": len(activities),
        "distance_km": round(
            sum(_number(activity.get("distance")) for activity in activities) / 1000,
            1,
        ),
        "duration_seconds": round(
            sum(_number(activity.get("duration")) for activity in activities)
        ),
    }


def build_hevy_summary(rows: list[dict[str, str]], today: date) -> dict[str, Any]:
    current_start = today - timedelta(days=6)
    previous_start = today - timedelta(days=13)
    workouts: dict[tuple[str, datetime, datetime], list[dict[str, str]]] = defaultdict(list)

    for row in rows:
        try:
            title = row["title"].strip()
            start = datetime.strptime(row["start_time"], "%d %b %Y, %H:%M")
            end = datetime.strptime(row["end_time"], "%d %b %Y, %H:%M")
        except (KeyError, AttributeError, TypeError, ValueError) as error:
            raise ValueError("CSV contains an invalid workout row") from error
        if not title or end < start:
            raise ValueError("CSV contains an invalid workout row")
        workouts[(title, start, end)].append(row)

    summarized = []
    for (title, start, end), sets in workouts.items():
        exercises = {row["exercise_title"] for row in sets if row["exercise_title"]}
        summarized.append(
            {
                "id": f"{start.isoformat()}-{title}",
                "title": title,
                "date": start.date().isoformat(),
                "duration_seconds": max(0, round((end - start).total_seconds())),
                "sets": len(sets),
                "exercises": len(exercises),
                "_start": start,
            }
        )

    def totals(selected: list[dict[str, Any]]) -> dict[str, int]:
        return {
            "sessions": len(selected),
            "duration_seconds": sum(workout["duration_seconds"] for workout in selected),
            "sets": sum(workout["sets"] for workout in selected),
        }

    current = [
        workout
        for workout in summarized
        if current_start <= workout["_start"].date() <= today
    ]
    previous = [
        workout
        for workout in summarized
        if previous_start <= workout["_start"].date() < current_start
    ]
    recent = sorted(current, key=lambda workout: workout["_start"], reverse=True)[:5]
    daily_duration = {current_start + timedelta(days=offset): 0 for offset in range(7)}
    for workout in current:
        daily_duration[workout["_start"].date()] += workout["duration_seconds"]

    return {
        "available": True,
        "period": {"from": current_start.isoformat(), "to": today.isoformat()},
        "totals": totals(current),
        "previous_totals": totals(previous),
        "daily_training_seconds": [
            {"date": day.isoformat(), "seconds": seconds}
            for day, seconds in daily_duration.items()
        ],
        "recent_workouts": [
            {key: value for key, value in workout.items() if key != "_start"}
            for workout in recent
        ],
    }


def load_hevy_summary(today: date) -> dict[str, Any]:
    configured_path = Path(os.getenv("HEVY_CSV_PATH", "data/workout_data.csv")).expanduser()
    csv_path = (
        configured_path if configured_path.is_absolute() else PROJECT_ROOT / configured_path
    )
    if not csv_path.is_file():
        return {
            "available": False,
            "period": {
                "from": (today - timedelta(days=6)).isoformat(),
                "to": today.isoformat(),
            },
            "totals": {"sessions": 0, "duration_seconds": 0, "sets": 0},
            "previous_totals": {"sessions": 0, "duration_seconds": 0, "sets": 0},
            "daily_training_seconds": [
                {
                    "date": (today - timedelta(days=6 - offset)).isoformat(),
                    "seconds": 0,
                }
                for offset in range(7)
            ],
            "recent_workouts": [],
        }

    try:
        with csv_path.open(newline="", encoding="utf-8-sig") as file:
            reader = csv.DictReader(file)
            if not reader.fieldnames or not HEVY_COLUMNS.issubset(reader.fieldnames):
                raise ValueError("CSV does not contain the expected Hevy export columns")
            return build_hevy_summary(list(reader), today)
    except (OSError, UnicodeError, ValueError, KeyError, csv.Error) as error:
        raise HTTPException(
            status_code=500,
            detail=(
                "Could not read the Hevy export. Check HEVY_CSV_PATH and make sure "
                "it points to an unmodified Hevy workout CSV."
            ),
        ) from error


def build_dashboard(
    activities: list[dict[str, Any]],
    today: date,
    strength_daily_seconds: dict[date, int] | None = None,
) -> dict[str, Any]:
    current_start = today - timedelta(days=6)
    previous_start = today - timedelta(days=13)
    current_activities = [
        activity
        for activity in activities
        if (activity_day := _activity_day(activity))
        and current_start <= activity_day <= today
    ]
    previous_activities = [
        activity
        for activity in activities
        if (activity_day := _activity_day(activity))
        and previous_start <= activity_day < current_start
    ]
    daily_duration = {current_start + timedelta(days=offset): 0 for offset in range(7)}
    for activity in current_activities:
        activity_day = _activity_day(activity)
        if activity_day is not None:
            daily_duration[activity_day] += _number(activity.get("duration"))

    return {
        "period": {"from": current_start.isoformat(), "to": today.isoformat()},
        "totals": _totals(current_activities),
        "previous_totals": _totals(previous_activities),
        "daily_training_seconds": [
            {
                "date": day.isoformat(),
                "seconds": round(seconds),
                "strength_seconds": (strength_daily_seconds or {}).get(day, 0),
            }
            for day, seconds in daily_duration.items()
        ],
        "activities": sorted(
            (_activity_summary(activity) for activity in current_activities),
            key=lambda activity: (activity["date"] or "", activity["id"]),
            reverse=True,
        )[:8],
    }


@app.get("/api/dashboard")
def dashboard() -> dict[str, Any]:
    try:
        client = _garmin_client()
        today = client.today()
        start = today - timedelta(days=13)
        activities = client.get_activities_by_date(start.isoformat(), today.isoformat())
    except GarminConnectTooManyRequestsError as error:
        raise HTTPException(
            status_code=503,
            detail="Garmin rate-limited the request. Please wait a while and try again.",
        ) from error
    except GarminConnectAuthenticationError as error:
        raise HTTPException(
            status_code=401,
            detail="Garmin authentication expired. Check your credentials and retry.",
        ) from error
    except GarminConnectConnectionError as error:
        raise HTTPException(
            status_code=502,
            detail="Could not reach Garmin Connect. Please try again later.",
        ) from error
    hevy = load_hevy_summary(today)
    strength_daily_seconds = {
        date.fromisoformat(item["date"]): item["seconds"]
        for item in hevy["daily_training_seconds"]
    }
    result = build_dashboard(activities, today, strength_daily_seconds)
    result["hevy"] = hevy
    return result

import os
from datetime import date, timedelta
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


def build_dashboard(activities: list[dict[str, Any]], today: date) -> dict[str, Any]:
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
            {"date": day.isoformat(), "seconds": round(seconds)}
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
    return build_dashboard(activities, today)

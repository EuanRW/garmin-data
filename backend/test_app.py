from datetime import date

import pytest
from fastapi import HTTPException

import backend.app as app_module
from backend.app import (
    activities,
    activity_detail,
    build_dashboard,
    build_hevy_summary,
    dashboard,
    load_hevy_summary,
)


def test_build_dashboard_summarizes_current_and_previous_seven_days() -> None:
    today = date(2026, 12, 22)
    activities = [
        {
            "activityId": 1,
            "activityName": "Morning Run",
            "activityType": {"typeKey": "running"},
            "startTimeLocal": "2026-12-22 07:30:00",
            "distance": 5000,
            "duration": 1800,
        },
        {
            "activityId": 2,
            "activityName": "Ride",
            "activityType": {"typeKey": "cycling"},
            "startTimeLocal": "2026-12-15 09:00:00",
            "distance": 20000,
            "duration": 3600,
        },
        {
            "activityId": 3,
            "activityName": "Outside period",
            "startTimeLocal": "2026-12-08 09:00:00",
            "distance": 1000,
            "duration": 600,
        },
    ]

    result = build_dashboard(activities, today)

    assert result["period"] == {"from": "2026-12-16", "to": "2026-12-22"}
    assert result["totals"] == {
        "sessions": 1,
        "distance_km": 5.0,
        "duration_seconds": 1800,
    }
    assert result["previous_totals"] == {
        "sessions": 1,
        "distance_km": 20.0,
        "duration_seconds": 3600,
    }
    assert len(result["daily_training_seconds"]) == 7
    assert result["daily_training_seconds"][-1] == {
        "date": "2026-12-22",
        "seconds": 1800,
        "strength_seconds": 0,
    }
    assert result["activities"][0]["type"] == "Running"


def test_build_dashboard_handles_no_activities() -> None:
    result = build_dashboard([], date(2026, 12, 22))

    assert result["totals"] == {
        "sessions": 0,
        "distance_km": 0.0,
        "duration_seconds": 0,
    }
    assert result["activities"] == []


def test_build_hevy_summary_groups_sets_into_workouts_and_weekly_totals() -> None:
    rows = [
        {
            "title": "Strength A",
            "start_time": "18 Dec 2026, 16:12",
            "end_time": "18 Dec 2026, 16:44",
            "exercise_title": "Squat",
            "set_index": "0",
        },
        {
            "title": "Strength A",
            "start_time": "18 Dec 2026, 16:12",
            "end_time": "18 Dec 2026, 16:44",
            "exercise_title": "Squat",
            "set_index": "1",
        },
        {
            "title": "Strength A",
            "start_time": "18 Dec 2026, 16:12",
            "end_time": "18 Dec 2026, 16:44",
            "exercise_title": "Row",
            "set_index": "0",
        },
        {
            "title": "Strength B",
            "start_time": "14 Dec 2026, 13:30",
            "end_time": "14 Dec 2026, 14:17",
            "exercise_title": "Deadlift",
            "set_index": "0",
        },
        {
            "title": "Old workout",
            "start_time": "8 Dec 2026, 10:00",
            "end_time": "8 Dec 2026, 10:45",
            "exercise_title": "Press",
            "set_index": "0",
        },
    ]

    result = build_hevy_summary(rows, date(2026, 12, 22))

    assert result["period"] == {"from": "2026-12-16", "to": "2026-12-22"}
    assert result["totals"] == {
        "sessions": 1,
        "duration_seconds": 1920,
        "sets": 3,
    }
    assert result["previous_totals"] == {
        "sessions": 1,
        "duration_seconds": 2820,
        "sets": 1,
    }
    assert result["daily_training_seconds"] == [
        {"date": "2026-12-16", "seconds": 0},
        {"date": "2026-12-17", "seconds": 0},
        {"date": "2026-12-18", "seconds": 1920},
        {"date": "2026-12-19", "seconds": 0},
        {"date": "2026-12-20", "seconds": 0},
        {"date": "2026-12-21", "seconds": 0},
        {"date": "2026-12-22", "seconds": 0},
    ]
    assert result["recent_workouts"] == [
        {
            "id": "2026-12-18T16:12:00-Strength A",
            "title": "Strength A",
            "date": "2026-12-18",
            "duration_seconds": 1920,
            "sets": 3,
            "exercises": 2,
        }
    ]


def test_build_dashboard_includes_strength_time_in_daily_data() -> None:
    result = build_dashboard(
        [
            {
                "activityId": 1,
                "startTimeLocal": "2026-12-18 07:30:00",
                "duration": 1200,
            }
        ],
        date(2026, 12, 22),
        {date(2026, 12, 18): 1920},
    )

    friday = result["daily_training_seconds"][2]
    assert friday == {
        "date": "2026-12-18",
        "seconds": 1200,
        "strength_seconds": 1920,
    }


def test_load_hevy_summary_reports_missing_export(monkeypatch, tmp_path) -> None:
    monkeypatch.setenv("HEVY_CSV_PATH", str(tmp_path / "missing.csv"))

    result = load_hevy_summary(date(2026, 12, 22))

    assert result["available"] is False
    assert result["recent_workouts"] == []


def test_load_hevy_summary_rejects_unrecognized_csv(monkeypatch, tmp_path) -> None:
    csv_path = tmp_path / "not-hevy.csv"
    csv_path.write_text("date,name\n2026-12-18,Workout\n", encoding="utf-8")
    monkeypatch.setenv("HEVY_CSV_PATH", str(csv_path))

    with pytest.raises(HTTPException, match="Could not read the Hevy export"):
        load_hevy_summary(date(2026, 12, 22))


def test_dashboard_returns_partial_data_when_garmin_is_unavailable(monkeypatch) -> None:
    def unavailable_garmin() -> None:
        raise HTTPException(status_code=502, detail="Could not reach Garmin Connect.")

    monkeypatch.setattr(app_module, "_garmin_client", unavailable_garmin)
    monkeypatch.setattr(
        app_module,
        "load_hevy_summary",
        lambda today: {
            "available": True,
            "period": {"from": "2026-12-16", "to": "2026-12-22"},
            "totals": {"sessions": 1, "duration_seconds": 1800, "sets": 3},
            "previous_totals": {"sessions": 0, "duration_seconds": 0, "sets": 0},
            "daily_training_seconds": [
                {"date": "2026-12-22", "seconds": 1800},
            ],
            "recent_workouts": [],
        },
    )

    result = dashboard()

    assert result["totals"]["sessions"] == 0
    assert result["hevy"]["totals"]["sessions"] == 1
    assert result["garmin_error"] == "Could not reach Garmin Connect."


def test_activities_returns_paginated_summaries(monkeypatch) -> None:
    class GarminClient:
        def today(self) -> date:
            return date(2026, 12, 22)

        def get_activities_by_date(self, start: str, end: str) -> list[dict]:
            return [
                {
                    "activityId": index,
                    "activityName": f"Activity {index}",
                    "activityType": {"typeKey": "running"},
                    "startTimeLocal": f"2026-12-{day:02d} 07:30:00",
                    "distance": 5000,
                    "duration": 1800,
                }
                for index, day in enumerate((22, 21, 20, 19, 18), start=1)
            ]

    monkeypatch.setattr(app_module, "_garmin_client", GarminClient)

    result = activities(page=2, page_size=2, days=90)

    assert result["page"] == 2
    assert result["total"] == 5
    assert result["total_pages"] == 3
    assert [item["name"] for item in result["activities"]] == [
        "Activity 3",
        "Activity 4",
    ]


def test_activity_detail_returns_high_level_statistics(monkeypatch) -> None:
    class GarminClient:
        def get_activity(self, activity_id: str) -> dict:
            return {
                "activityId": int(activity_id),
                "activityName": "Morning Run",
                "activityTypeDTO": {"typeKey": "running"},
                "summaryDTO": {
                    "startTimeLocal": "2026-12-22T07:30:00.0",
                    "distance": 5000,
                    "duration": 1800,
                    "calories": 420,
                    "averageHR": 145,
                    "maxHR": 168,
                    "elevationGain": 72,
                    "steps": 5100,
                },
            }

        def get_activity_details(self, activity_id: str) -> dict:
            return {"summaryDTO": {}}

    monkeypatch.setattr(app_module, "_garmin_client", GarminClient)

    result = activity_detail("123")

    assert result["name"] == "Morning Run"
    assert result["distance_km"] == 5.0
    assert result["duration_seconds"] == 1800
    assert result["average_pace_seconds_per_km"] == 360
    assert result["calories"] == 420
    assert result["average_hr"] == 145

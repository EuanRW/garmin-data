from datetime import date

import pytest
from fastapi import HTTPException

from backend.app import build_dashboard, build_hevy_summary, load_hevy_summary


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

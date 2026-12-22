from datetime import date

from backend.app import build_dashboard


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

# AGENTS.md

## Project overview

Garmin Training Dashboard is a local React and FastAPI application.

- `frontend/` contains a Vite + React + TypeScript dashboard.
- `backend/app.py` contains the FastAPI API, Garmin integration, Hevy CSV parsing, and summary calculations.
- `backend/test_app.py` contains pytest coverage for dashboard and Hevy calculations.
- `data/workout_data.csv` is the optional local Hevy export.
- `.env` contains local credentials and is ignored by Git.
- `.garmin_tokens/` contains Garmin session tokens and is ignored by Git.

The app is intended for local use. Do not expose the API publicly or add deployment behavior without an explicit requirement.

## Development setup

Install Python dependencies and start the API:

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.app:app --reload
```

Install and start the frontend in a separate terminal:

```sh
cd frontend
npm install
npm run dev
```

Copy `.env.example` to `.env` before using Garmin or Hevy data. Never print, commit, or copy real credentials or Garmin token files into source changes.

## Validation

Run the smallest relevant checks while iterating:

```sh
python3 -m pytest backend/test_app.py
cd frontend
npm run build
```

Run the complete backend test suite and frontend build before finishing a change:

```sh
python3 -m pytest
cd frontend
npm run build
```

## Backend conventions

- Keep pure data transformation functions separate from Garmin network calls where practical.
- Preserve FastAPI JSON field names and types used by `frontend/src/App.tsx`.
- Use ISO `YYYY-MM-DD` date strings in API responses.
- Express distances in kilometers and durations in seconds.
- Return clear HTTP errors for missing credentials, MFA requirements, invalid CSVs, and Garmin API failures.
- Keep Hevy CSV parsing tolerant of missing exports but strict about malformed workout rows.
- Do not log credentials, MFA codes, Garmin session tokens, or personal workout exports.
- When changing an API response shape, update the TypeScript types in the frontend and add or adjust a pytest case.

## Frontend conventions

- Use the existing React function-component and hooks style.
- Keep API calls and dashboard state in `frontend/src/App.tsx` unless a feature warrants a focused component.
- Use relative `/api/...` paths. Vite proxies API requests to FastAPI locally.
- Keep tabs, loading states, error states, and refresh behavior consistent.
- Preserve accessible tab roles, labels, and an appropriate error `role="alert"`.
- Use existing formatting helpers for dates and durations.

## Testing expectations

- Add focused pytest cases for behavior that is introduced or changed.
- Cover empty data, previous-period comparisons, malformed Hevy exports, and missing optional exports.
- Test API shape changes in both backend tests and frontend compile/build checks.
- Do not require live Garmin credentials in automated tests.

## Change discipline

- Make surgical changes and preserve existing behavior unless the task explicitly changes it.
- Read the relevant backend and frontend code before editing.
- Do not modify or delete `.env`, `.garmin_tokens/`, or local Hevy CSV data.
- Do not add dependencies unless needed by the change.
- Run targeted validation and surface failures explicitly.

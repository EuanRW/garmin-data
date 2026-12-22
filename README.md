# Garmin Training Dashboard

A local React dashboard backed by Garmin Connect and Hevy data. It summarizes training time, distance, and Garmin sessions for the last seven days, compares those totals with the preceding seven days, and shows recent Garmin activities and Hevy strength workouts.

The dashboard also includes an 18-week marathon plan and an integrated strength plan. The strength schedule uses Hevy-log movements where suitable, builds squat, close-grip bench, curl, muscle-up and core work progressively, and tapers lifting alongside the running plan.

The dashboard uses the community-maintained [`python-garminconnect`](https://github.com/cyberjunky/python-garminconnect) library. Garmin does not provide an official public API for personal Connect data, so this integration is unofficial and may change if Garmin updates its service.

## Requirements

- Python 3.12 or later
- Node.js 20 or later
- A Garmin Connect account

## Run locally

1. Copy `.env.example` to `.env` and fill in `GARMIN_EMAIL` and `GARMIN_PASSWORD`. Keep `.env` private; it is ignored by Git.
2. Install and start the API:

   ```sh
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn backend.app:app --reload
   ```

3. In a separate terminal, install and start the dashboard:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

4. Open the local URL printed by Vite (normally `http://localhost:5173`).

On first sign-in, the API saves Garmin's session tokens under `.garmin_tokens/` (or the path set with `GARMINTOKENS`) so the password is not sent to the browser and is not needed for each refresh. If Garmin requires MFA for the initial sign-in, set `GARMIN_MFA_CODE` in `.env`, restart the API, then remove the one-time code after sign-in succeeds. Do not commit credentials or tokens.

To show strength training, place the Hevy CSV export at `data/workout_data.csv` or set `HEVY_CSV_PATH` in `.env` to its location. The export stays local and is ignored by Git.

## Tests and production build

```sh
pip install -r requirements-dev.txt
python3 -m pytest
cd frontend
npm run build
```

The frontend is intended for local use. Do not expose the API publicly without adding appropriate authentication and deployment-specific protections.

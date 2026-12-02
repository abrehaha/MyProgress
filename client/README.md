## myProgress

A fitness tracker for logging workouts, meals, and body weight, with a Home dashboard that shows your week at a glance.

**Features**
- Sign up, log in, and reset your password (Supabase Auth)
- Calorie and macro targets calculated from your profile and goal
- Push/Pull/Legs workout logging with edit and delete
- Nutrition and weight logging with edit and delete
- Home dashboard: weekly averages, daily macros, calories by day, weight trend, recent workouts, and a rest timer
- Profile page with account deletion

**Tech stack**
React + Vite (client), Express (server), Supabase (Postgres, Auth, Row Level Security)

**Setup**
1. Run the SQL files in `server/sql/` in order (`001_mvp_tables.sql`, then `002_edit_workouts.sql`) in the Supabase SQL editor.
2. Copy `server/.env.example` to `server/.env` and fill in your Supabase values.
3. Create `client/.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Install and start each side:
   - `cd server && npm install && npm run dev` (runs on port 4000)
   - `cd client && npm install && npm run dev`

**Note:** never commit `.env` files. The `SUPABASE_SERVICE_ROLE_KEY` (the `sb_secret_` key) is server-only and is used only for account deletion.
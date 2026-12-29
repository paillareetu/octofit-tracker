# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

These decisions preserve the three-tier boundary and keep the first implementation pass
small enough to validate against the existing contracts.

- Presentation tier decision: Keep React components responsible for displaying each
  capability and its loading, empty, success, and error states. Components use the shared
  API client and relative `/api` paths; Vite proxies those requests to the private API.
- Logic tier decision: Keep HTTP routing and status codes in Express routes, and put input
  validation and fitness-program behavior in explicit service functions. Return deliberate
  4xx responses for invalid or unknown records; do not add authentication in this exercise.
- Data tier decision: Use Mongoose schemas with required-field validation and references
  between users, teams, and activities. Use the shared MongoDB connection configuration.
  Keep demo seeding repeatable with stable-key upserts; do not clear application collections
  or remove unrelated records.
- Activity tracking approach: Accept `userId`, `teamId`, `type`, and `minutes`; validate
  identifier format and existence before creating anything. Store references as `user` and
  `team`, compute positive points in the service, and set an occurrence timestamp when the
  activity is created.
- Team management approach: Validate that a team has a name, preserve its submitted name
  and mascot, and persist its member references. Keep team membership and user-team
  references consistent when working with seeded fixtures.
- Leaderboard approach: Sum activity points by team, order teams from highest total to
  lowest, and return each team's name, total points, and a 1-based rank.
- Workout suggestions approach: Find the requested user by email, use their fitness goal
  and recent activities to select a matching workout focus, and include a human-readable
  reason. Return a 4xx response when no user matches.

## Test plan

Use the contract tests as acceptance criteria at each tier. Backend contracts use
Supertest and an in-memory MongoDB; the frontend contract uses React Testing Library in
jsdom. The starter application suites are expected to have failures until their
capabilities are implemented.

- Stage 1 grader: `node .github/scripts/grade-step.mjs step1-architecture` checks that
  these architecture decisions and test commands are documented.
- Baseline commands from Step 1:
  - `npm test --prefix octofit-tracker/backend` runs both backend contract suites. Data
    failures point to schema or seed behavior; API failures point to route/service
    behavior, validation, status codes, or response shapes.
  - `npm test --prefix octofit-tracker/frontend` runs the presentation contract. Failures
    point to missing API-backed content, route requests, or accessible loading, empty, or
    error states.
- Focused implementation commands:
  - Data tier: `npm run test:data --prefix octofit-tracker/backend`. Failures identify
    missing model validation, incorrect relationships, or non-repeatable/destructive
    seeding.
  - API: `npm run test:api --prefix octofit-tracker/backend`. Failures identify incorrect
    input handling, persistence, status codes, calculations, ordering, or recommendation
    behavior.
  - Frontend: `npm test --prefix octofit-tracker/frontend`. Failures identify incorrect
    API usage, rendered content, or missing accessible UI states.
- Build commands:
  - `npm run build --prefix octofit-tracker/backend` checks backend TypeScript types.
  - `npm run build --prefix octofit-tracker/frontend` checks frontend TypeScript types and
    produces the Vite production build.

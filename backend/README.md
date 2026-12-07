# NEXUS Backend

Spring Boot 3.5 (Java 21) REST API for the NEXUS personal productivity application.

## Prerequisites
- Java 21 (JDK 21)
- Maven 3.9+
- PostgreSQL 15+ (for local/production runtime; automated tests use H2 in PostgreSQL compatibility mode)

## Environment Variables
Copy `backend/.env.example` and configure the following variables (see `src/main/resources/application.yml`):

| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP server port | `8080` |
| `SPRING_PROFILES_ACTIVE` | Spring profile (`local` or `prod`) | — |
| `DATABASE_URL` | PostgreSQL JDBC URL (Neon: `jdbc:postgresql://<host>/<db>?sslmode=require`) | — |
| `DATABASE_USERNAME` | PostgreSQL username | — |
| `DATABASE_PASSWORD` | PostgreSQL password | — |
| `DB_POOL_MAX_SIZE` | HikariCP max pool size | `5` |
| `DB_POOL_MIN_IDLE` | HikariCP min idle connections | `1` |
| `JWT_SECRET` | HMAC-SHA256 signing secret (minimum 32 bytes / 256 bits) | — |
| `JWT_EXPIRATION_MS` | JWT access token lifetime in milliseconds | `86400000` (24h) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173` |

## Database & Migrations
- Flyway manages schema migrations from `src/main/resources/db/migration/` (`V1__init_schema.sql`).
- Hibernate runs with `ddl-auto: validate` and UTC JDBC timezone.

## Running Locally
```bash
mvn -f backend/pom.xml spring-boot:run
```
Swagger UI is available at `/swagger-ui.html` (OpenAPI spec at `/v3/api-docs`).

## Running Tests & Packaging
```bash
mvn -f backend/pom.xml clean test
mvn -f backend/pom.xml package
```
Tests run under the `test` profile (`src/test/resources/application-test.yml`) using H2 in PostgreSQL mode with Flyway migrations enabled.

## Authentication & JWT Flow
1. `POST /api/auth/register` creates a user (BCrypt password hash) and returns `{ accessToken, tokenType: "Bearer", user }`.
2. `POST /api/auth/login` authenticates credentials and returns a signed JWT `accessToken`.
3. Protected endpoints require `Authorization: Bearer <accessToken>`.
4. `JwtAuthenticationFilter` validates the token and sets `UserPrincipal` in the security context; all domain queries are scoped by `principal.getId()`.

## API Endpoint Summary

### Health & Auth (Public)
- `GET /api/health` – Service health check
- `POST /api/auth/register` – Register a new account
- `POST /api/auth/login` – Authenticate and receive JWT
- `GET /api/auth/me` – Get authenticated user profile (JWT required)

### Tasks (`/api/tasks`)
- `GET /api/tasks` (`includeArchived`, `status`, `urgency`)
- `GET /api/tasks/{id}`
- `POST /api/tasks`
- `PUT /api/tasks/{id}`
- `PATCH /api/tasks/{id}/status`
- `PATCH /api/tasks/{id}/archive`
- `PATCH /api/tasks/{id}/restore`
- `DELETE /api/tasks/{id}`

### Goals & Milestones (`/api/goals`)
- `GET /api/goals` (`dateKey`)
- `GET /api/goals/{id}`
- `POST /api/goals`
- `PUT /api/goals/{id}`
- `DELETE /api/goals/{id}`
- `POST /api/goals/{goalId}/milestones`
- `PUT /api/goals/{goalId}/milestones/{milestoneId}`
- `PATCH /api/goals/{goalId}/milestones/{milestoneId}/toggle`
- `DELETE /api/goals/{goalId}/milestones/{milestoneId}`

### Focus Sessions (`/api/focus-sessions`)
- `GET /api/focus-sessions` (`type`, `from`, `to`)
- `GET /api/focus-sessions/{id}`
- `POST /api/focus-sessions`
- `PUT /api/focus-sessions/{id}`
- `DELETE /api/focus-sessions/{id}`

### Calendar Events (`/api/calendar-events`)
- `GET /api/calendar-events` (`from`, `to`)
- `GET /api/calendar-events/{id}`
- `POST /api/calendar-events`
- `PUT /api/calendar-events/{id}`
- `DELETE /api/calendar-events/{id}`

### Analytics (`/api/analytics`)
- `GET /api/analytics/overview` (`timezone`)
- `GET /api/analytics/daily` (`days`, `timezone`)
- `GET /api/analytics/weekly` (`weeks`, `timezone`)

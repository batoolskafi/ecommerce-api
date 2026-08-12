# E-commerce REST API — Secured

Backend REST API built with **Node.js**, **Express**, and **Neon PostgreSQL**, hardened for the Web Security Fundamentals task and tested with **Postman**.

Security findings and remediation are documented in [SECURITY_REVIEW.md](SECURITY_REVIEW.md).

## Tech Stack

- Node.js · Express 5
- PostgreSQL (Neon) via `pg`
- `bcrypt` — password hashing
- `jsonwebtoken` — authentication
- `express-validator` — input validation
- `helmet` — security headers
- `express-rate-limit` — brute-force protection
- `cors`, `dotenv`, `nodemon`

## Project Structure

```
ecommerce-api/
├── src/
│   ├── config/
│   │   └── database.js
│   ├── controllers/      auth · products · categories · users · orders
│   ├── routes/           auth · products · categories · users · orders
│   ├── middleware/
│   │   ├── authenticate.js     verifies Bearer token        -> 401
│   │   ├── authorize.js        role check                   -> 403
│   │   ├── validate.js         runs express-validator rules -> 400
│   │   ├── validateParams.js   :id must be a positive int
│   │   ├── rateLimiter.js      general + login limits       -> 429
│   │   ├── notFound.js         unknown endpoints            -> 404
│   │   └── errorHandler.js     centralized error handler
│   ├── validators/       auth · product · category · user · order
│   ├── utils/
│   │   └── securityLogger.js   audit log with secret redaction
│   ├── app.js
│   └── server.js
├── db/
│   └── migrations/001_create_orders.sql
├── .env.example
├── .gitignore
├── SECURITY_REVIEW.md
├── Web_Security_Postman_Collection.json
└── package.json
```

Middleware order in `app.js` is deliberate:
`helmet` → `cors` → `express.json({ limit })` → rate limiters → routes → `notFound` → `errorHandler`.

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Create the environment file
cp .env.example .env

# 3. Generate a JWT signing key and put it in JWT_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 4. Put your Neon connection string in DATABASE_URL

# 5. Create the orders table (once)
psql "$DATABASE_URL" -f db/migrations/001_create_orders.sql

# 6. Run
npm run dev     # with auto-reload
npm start       # plain
```

Server starts on `http://localhost:3000`.

### Environment variables

| Variable | Description | Default |
|---|---|---|
| `NODE_ENV` | `development` or `production` | `development` |
| `PORT` | Server port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | — (required) |
| `JWT_SECRET` | JWT signing key | — (required) |
| `JWT_EXPIRES_IN` | Token lifetime | `1h` |
| `CORS_ORIGIN` | Comma-separated allowed origins | `localhost:5173,localhost:3000` |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` | General limit | `900000` / `100` |
| `LOGIN_RATE_LIMIT_WINDOW_MS` / `LOGIN_RATE_LIMIT_MAX` | Login limit | `900000` / `5` |

> `.env` holds the real database credentials and is excluded via `.gitignore`. It must never be committed or appear in submission screenshots.

### Creating the first admin

Public registration always creates a `customer`. Promote the first admin directly in the database:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-admin@example.com';
```

## API Endpoints

### Auth

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Always creates a `customer`; a `role` field in the body is rejected |
| POST | `/api/auth/login` | Public | Returns a JWT. Limited to 5 failed attempts / 15 min |
| GET | `/api/auth/me` | Bearer token | Current user profile |

### Products

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/products` · `/api/products/:id` | Public |
| POST | `/api/products` | admin |
| PUT | `/api/products/:id` | admin |
| PATCH | `/api/products/:id/deactivate` | admin |

### Categories

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/categories` · `/api/categories/:id` | Public |
| POST | `/api/categories` | admin |
| PUT | `/api/categories/:id` | admin |

### Users

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/users` | admin |
| GET | `/api/users/:id` | Owner or admin (IDOR protected) |
| PATCH | `/api/users/:id/status` | admin |

### Orders

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/orders` | Authenticated — `user_id` is taken from the token, a `user_id` in the body is rejected |
| GET | `/api/orders` | Customer sees only their own, admin sees all |
| GET | `/api/orders/:id` | Owner or admin (IDOR protected) |
| PATCH | `/api/orders/:id/status` | admin |

Send the token as:

```
Authorization: Bearer <token>
```

## Response Format

Success:

```json
{ "success": true, "message": "Product created successfully", "data": {} }
```

Validation failure — one shape for every field error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "price", "message": "Price must be greater than zero" }]
}
```

## Security Controls

| Area | Control |
|---|---|
| Secrets | All in `.env`, git-ignored; `.env.example` carries names only |
| SQL Injection | Parameterized queries (`$1`, `$2`) everywhere; `:id` validated as a positive integer before any query |
| Passwords | `bcrypt` with 12 salt rounds; minimum 8 characters; `password_hash` never selected into a response |
| Authentication | JWT with an expiry; payload holds only `id` and `role` — no email or personal data |
| Authorization | `customer` / `admin` roles; 401 for no/invalid token, 403 for insufficient role |
| IDOR | `GET /api/users/:id` and `GET /api/orders/:id` compare the record owner against `req.user.id` from the token; list endpoints filter by owner inside the SQL query |
| Headers | `helmet()` before all routes; `X-Powered-By` removed |
| CORS | Explicit origin list from `CORS_ORIGIN`, never `*` |
| Rate limiting | 100 req / 15 min globally; 5 failed logins / 15 min |
| Errors | Central `errorHandler`; no stack trace, SQL text or file path reaches the client |
| Payload size | `express.json({ limit: '10kb' })` |
| Audit log | Login failures, unauthorized access, IDOR attempts and admin actions — with secrets redacted |

### Note on XSS

The API does **not** strip HTML from user input. Stripping corrupts legitimate text and is bypassable. Instead:

- Maximum lengths on every free-text field limit payload size.
- Responses are always `application/json`, never HTML, so the browser does not execute them.
- `X-Content-Type-Options: nosniff` prevents the browser from reinterpreting a response.
- Helmet's Content-Security-Policy blocks inline and external scripts.

The frontend must render stored text as **data, not code** — `textContent` or the framework equivalent, never `innerHTML`.

## Testing

Import `Web_Security_Postman_Collection.json` into Postman. It contains the 15 required security tests:

| # | Test | Expected |
|---|---|---|
| 1 | Register with valid data | 201 |
| 2 | Register with duplicate email | 409 |
| 3 | Login with correct credentials | 200 |
| 4 | Login with wrong password | 401 |
| 5 | Protected route without token | 401 |
| 6 | Invalid token | 401 |
| 7 | Customer tries to add a product | 403 |
| 8 | Admin adds a product | 201 |
| 9 | Product with negative price | 400 |
| 10 | Invalid email / malformed JSON | 400 |
| 11 | Access another user's data / another user's order | 403 |
| 12 | Exceed login rate limit | 429 |
| 13 | Unknown endpoint | 404 |
| 14 | `password_hash` absent from responses | 200 |
| 15 | Helmet security headers present | 200 |

Run the whole collection with the Collection Runner, or from the CLI:

```bash
npx newman run Web_Security_Postman_Collection.json
```

> Test 12 locks `/api/auth/login` for 15 minutes. Restart the server to reset the counter.

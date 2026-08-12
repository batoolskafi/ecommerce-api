# Security Review & Post-Fix Audit

Security review of the **E-Commerce REST API** — initial findings, applied remediation, and verification.

- **Project:** E-commerce REST API (Node.js · Express · Neon PostgreSQL)
- **Repository:** https://github.com/batoolskafi/ecommerce-api
- **Auditor:** Batool Alskafi
- **Status:** Hardened & verified

> **Scope:** every test was run against a local instance of this project and a private training database. No external site or system was tested.

---

## Summary

| # | Issue | Severity | Status |
|---|-------|----------|--------|
| 1 | Missing authentication on every route | 🔴 Critical | ✅ Fixed |
| 2 | Missing authorization / RBAC | 🔴 Critical | ✅ Fixed |
| 3 | Privilege escalation through the `role` field at registration | 🔴 Critical | ✅ Fixed |
| 4 | Weak password hashing (unsalted SHA-256) | 🟠 High | ✅ Fixed |
| 5 | Missing orders resource — IDOR could not be enforced | 🟠 High | ✅ Fixed |
| 6 | Deactivated accounts could still log in | 🟠 High | ✅ Fixed |
| 7 | Overly permissive CORS (`cors()` with no options) | 🟡 Medium | ✅ Fixed |
| 8 | Missing Helmet / security headers | 🟡 Medium | ✅ Fixed |
| 9 | Missing rate limiting | 🟡 Medium | ✅ Fixed |
| 10 | Incomplete input validation | 🟡 Medium | ✅ Fixed |
| 11 | Route `:id` accepted malformed values | 🟡 Medium | ✅ Fixed |
| 12 | JWT payload carried the user's email | 🟡 Medium | ✅ Fixed |
| 13 | Missing security event logging | 🟢 Low | ✅ Fixed |
| 14 | Stored XSS risk in free-text fields | 🟡 Medium | ✅ Mitigated |

**14 issues — 3 critical, 3 high, 7 medium, 1 low.**

---

## 1. Missing Authentication

- **Location:** all of `src/routes/*` — no `authRoutes.js`, no `authenticate.js`.
- **Risk:** any anonymous caller could hit any endpoint — create and modify products, change user status, read every user record.
- **Severity:** 🔴 Critical.
- **Remediation:** added `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, and `middleware/authenticate.js` which verifies `Authorization: Bearer <JWT>` before any protected route.
- **Verification:** protected route without a token → **401**; with a malformed or expired token → **401**.

---

## 2. Missing Authorization / RBAC

- **Location:** `productsRoutes.js`, `usersRoutes.js`, `categoriesRoutes.js` — no role check before `POST`/`PUT`/`PATCH`.
- **Risk:** a `customer` could perform administrative operations such as creating products or changing another user's `is_active`.
- **Severity:** 🔴 Critical.
- **Remediation:** `middleware/authorize.js` (`requireRole('admin')`) applied to every administrative route. The distinction is deliberate: **401 means the caller is unknown, 403 means the caller is known but not permitted.**
- **Verification:** customer creating a product → **403**; customer deactivating a product → **403**; customer listing users → **403**; admin creating a product → **201**.

---

## 3. Privilege Escalation via the `role` Field

- **Location:** `src/controllers/authController.js` — `register()`, and `src/validators/authValidator.js`.
- **Severity:** 🔴 Critical.

**Before:**

```js
// authValidator.js — the field was explicitly allowed
body('role').optional().isIn(['customer', 'admin'])

// authController.js — and read straight from the request body
const { full_name, email, password, phone, role } = req.body;
const userRole = role || 'customer';
```

**Risk:** the public registration endpoint let a caller choose their own role. A single request created a fully privileged account:

```
POST /api/auth/register
{"full_name":"Attacker","email":"a@evil.com","password":"Passw0rd!","role":"admin"}
→ 201 Created · stored role: "admin"
```

This nullified issues 1 and 2 entirely — every 403 above is trivially bypassed by an attacker who simply registers as an admin first.

**Remediation — two independent layers:**

```js
// 1. The validator rejects the field outright
body('role').not().exists().withMessage('role cannot be set during registration')

// 2. The controller hard-codes the role inside the INSERT
INSERT INTO users (full_name, email, password_hash, phone, role)
VALUES ($1, $2, $3, $4, 'customer')
```

**Verification:** the same request now returns **400** — `{"field":"role","message":"role cannot be set during registration"}`. Promoting an admin is a deliberate database operation, documented in `README.md`.

---

## 4. Weak Password Hashing

- **Location:** `src/controllers/usersController.js` — `hashPassword()` used `crypto.createHash("sha256")` with no salt.
- **Risk:** SHA-256 is fast and built for general hashing, not passwords. It is exposed to rainbow tables and high-speed brute force if the database leaks.
- **Severity:** 🟠 High.
- **Remediation:** `bcrypt.hash(password, 12)` at registration and `bcrypt.compare()` at login. Minimum password length raised from 6 to 8 characters. Every user query uses an explicit column list, so `password_hash` never reaches a JSON response — the login query is the only one that reads it, and it never leaves the function.
- **Verification:** no response body in the test suite contains `password_hash`; login with the correct password → **200**, wrong password → **401**.

---

## 5. Missing Orders Resource — IDOR Not Enforceable

- **Location:** no `ordersController.js` or `ordersRoutes.js`, although the task requires the same ownership check on `orders`.
- **Risk:** without the resource, horizontal access control could be neither applied nor tested. Mandatory test #11 ("a user requests an order they do not own") had nothing to run against.
- **Severity:** 🟠 High.
- **Remediation:** added the `orders` table (`db/migrations/001_create_orders.sql`), controller, routes and validator. Three decisions matter:
  - `user_id` is taken from the token; a `user_id` in the request body is rejected with 400.
  - `GET /api/orders` adds `WHERE user_id = $1` for non-admins — the filter runs in SQL, not after fetching everything.
  - `GET /api/orders/:id` compares the stored owner against `req.user.id` before returning anything.
- **Verification:** owner reads their order → **200**; another user's order → **403**; admin → **200**; unknown order → **404**; no token → **401**.

---

## 6. Deactivated Accounts Could Still Log In

- **Location:** `src/controllers/authController.js` — `login()`.
- **Risk:** `PATCH /api/users/:id/status` marked an account inactive, but login never checked `is_active`. Disabling a compromised or dismissed user's account had no effect.
- **Severity:** 🟠 High.
- **Remediation:** login now rejects inactive accounts, using the same generic message as every other failure so the response does not disclose account state. A dummy `bcrypt.compare` also runs when the email is unknown, keeping response time constant against timing attacks.
- **Verification:** login on a deactivated account → **401** with `Invalid email or password`.

---

## 7. Overly Permissive CORS

- **Location:** `src/app.js` — `app.use(cors())` with no options, which means `Access-Control-Allow-Origin: *`.
- **Risk:** any website could call the API from a user's browser.
- **Severity:** 🟡 Medium.
- **Remediation:** an explicit origin list read from `CORS_ORIGIN`, plus restricted `methods` and `allowedHeaders`. Reading from the environment lets development and production differ without a code change.
- **Verification:** allowed origin receives `Access-Control-Allow-Origin`; a disallowed origin receives no CORS header at all.

---

## 8. Missing Security Headers

- **Location:** `src/app.js` — `helmet` was not installed.
- **Risk:** no `X-Content-Type-Options`, `X-Frame-Options` or CSP, and `X-Powered-By: Express` advertised the stack to an attacker.
- **Severity:** 🟡 Medium.
- **Remediation:** `app.use(helmet())` before every route, with default settings — none disabled.
- **Verification:** responses now carry:

| Header | Purpose |
|---|---|
| `Content-Security-Policy` | restricts load sources; blocks injected inline or external scripts |
| `X-Content-Type-Options: nosniff` | stops the browser guessing content type and executing a JSON response |
| `Strict-Transport-Security` | forces HTTPS on later visits |
| `X-Frame-Options` | blocks framing — clickjacking protection |
| `Referrer-Policy` | prevents internal paths leaking through `Referer` |
| `X-Powered-By` | **removed** |

---

## 9. Missing Rate Limiting

- **Location:** whole project — `express-rate-limit` was not installed.
- **Risk:** unlimited password guessing on login and unrestricted abuse of creation endpoints.
- **Severity:** 🟡 Medium.
- **Remediation:** a general limit on `/api/` (100 requests / 15 min) plus a stricter limit on `/api/auth/login` (5 attempts / 15 min), both configurable through environment variables. `skipSuccessfulRequests` counts only failed logins, so a legitimate user is never locked out.
- **Verification:** repeated failed logins return **429** with a clear message; restarting the server resets the window.

---

## 10. Incomplete Input Validation

- **Location:** `categoriesController.js` (no validator at all), `usersController.js` (`is_active` unchecked), product `description` (no maximum length).
- **Risk:** a 3000-character category name and an 8000-character product description were accepted straight into the database. Wrong-typed values reached SQL and produced 500 responses that reveal internal detail.
- **Severity:** 🟡 Medium.
- **Remediation:** `express-validator` chains for products, categories, users, orders and auth, all funnelled through `middleware/validate.js` which returns one shape:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "price", "message": "Price must be greater than zero" }]
}
```

Maximum lengths: product name 150, description 2000, SKU 50, category name 100, category description 1000, full name 100, password 8–72.

- **Verification:** product with no name, price 0 or negative, negative or non-numeric stock, invalid email, short password, disallowed role, over-length description or category name — all **400** in the unified shape.

---

## 11. Route `:id` Accepted Malformed Values

- **Location:** every controller used `parseInt(req.params.id, 10)` with an `isNaN` guard.
- **Risk:** `parseInt("5abc")` returns `5`, so `GET /api/products/5abc` returned **200**. A negative id passed through to the query unchecked. The queries themselves were already parameterized, so this was not exploitable as SQL injection, but the task requires ids to be validated before the query runs.
- **Severity:** 🟡 Medium.
- **Remediation:** `middleware/validateParams.js` applies `param('id').isInt({ min: 1 })` on every `:id` route.
- **Verification:** `abc`, `5abc`, `-1` and `0` all → **400**, with no query reaching the database; a valid id → **200**.

---

## 12. JWT Payload Carried the User's Email

- **Location:** `src/controllers/authController.js` — `jwt.sign({ id, role, email }, ...)`.
- **Risk:** a JWT payload is base64, not encrypted. Anyone holding the token — or reading it from a log or a screenshot — can read every claim inside it.
- **Severity:** 🟡 Medium.
- **Remediation:** the payload now carries `id` and `role` only, with a fixed expiry from `JWT_EXPIRES_IN`.
- **Verification:** decoded payload is `{"id":3,"role":"customer","iat":…,"exp":…}`.

---

## 13. Missing Security Event Logging

- **Location:** whole project — no audit trail of failed logins or role changes.
- **Risk:** an intrusion attempt could not be detected or investigated after the fact.
- **Severity:** 🟢 Low.
- **Remediation:** `src/utils/securityLogger.js` records nine event types — `REGISTER_SUCCESS`, `LOGIN_SUCCESS`, `LOGIN_FAILURE`, `AUTH_MISSING_TOKEN`, `AUTH_INVALID_TOKEN`, `FORBIDDEN_ROLE`, `IDOR_ATTEMPT`, `VALIDATION_REJECTED`, `ADMIN_ACTION` — each with timestamp, event type, path, IP and user id where available.

A deny-list redacts any field named `password`, `password_hash`, `token`, `jwt`, `database_url`, `secret` or `api_key` before printing, so no credential can reach the log.

Sample:

```
[SECURITY] {"timestamp":"…","event":"LOGIN_FAILURE","method":"POST","path":"/api/auth/login","ip":"::1","reason":"bad_password","userId":3}
[SECURITY] {"timestamp":"…","event":"FORBIDDEN_ROLE","method":"POST","path":"/api/products","ip":"::1","userId":7,"userRole":"customer","requiredRoles":["admin"]}
[SECURITY] {"timestamp":"…","event":"IDOR_ATTEMPT","method":"GET","path":"/api/users/1","ip":"::1","userId":7,"resource":"user","targetId":1}
[SECURITY] {"timestamp":"…","event":"ADMIN_ACTION","method":"POST","path":"/api/products","ip":"::1","userId":1,"action":"CREATE_PRODUCT","productId":9}
```

- **Verification:** a run exercising all four paths emitted the four expected events, and a scan of the output for passwords, bcrypt hashes and JWTs found **zero** matches.

---

## 14. Stored XSS Risk

- **Location:** free-text fields — `products.description`, `categories.description`, `users.full_name`.
- **Risk:** HTML or JS stored in these fields and later rendered by a frontend without encoding executes in another user's browser.
- **Severity:** 🟡 Medium — the API itself serves JSON only, so the risk transfers to the frontend.
- **Remediation applied — defence in depth, not stripping:**
  - Strict maximum lengths on every text field via `express-validator`.
  - `express.json({ limit: '10kb' })` caps total payload size.
  - Responses are always `application/json`, never HTML, so the browser does not execute them.
  - `X-Content-Type-Options: nosniff` prevents the browser reinterpreting a response.
  - Helmet's Content-Security-Policy blocks inline and external scripts.
  - Input is **not** stripped or rewritten. Stripping corrupts legitimate text (a description may legitimately contain `<` or `>`) and deny-lists are always bypassable with different encoding. XSS is a *rendering* flaw, so the correct place to stop it is at output.
- **Frontend requirement:** stored text must be rendered as **data, not code** — `textContent` or the framework equivalent, never `innerHTML` / `dangerouslySetInnerHTML`.

---

## Already Correct Before the Fixes

- Every SQL statement used **parameterized queries** (`$1`, `$2`) — no string concatenation anywhere.
- `.env` was excluded via `.gitignore`, with a `.env.example` carrying no real values.
- `errorHandler` returned a generic 500 message without a stack trace.

---

## Postman Test Suite Results

| # | Scenario | Expected | Control verified | Result |
|:-:|---|:-:|---|:-:|
| 1 | Register with valid data | `201` | bcrypt hashing | PASS |
| 2 | Register with duplicate email | `409` | Unique constraint | PASS |
| 3 | Valid login | `200` | JWT issuance | PASS |
| 4 | Login with wrong password | `401` | Credential rejection | PASS |
| 5 | Protected route without token | `401` | Authentication guard | PASS |
| 6 | Protected route with invalid token | `401` | JWT verification | PASS |
| 7 | Customer on an admin route | `403` | RBAC | PASS |
| 8 | Admin on an admin route | `201` | Authorized access | PASS |
| 9 | Product with negative price | `400` | Input validation | PASS |
| 10 | Invalid email / malformed JSON | `400` | Payload validation | PASS |
| 11 | Access another user's record or order | `403` | IDOR protection | PASS |
| 12 | Exceed login rate limit | `429` | Brute-force protection | PASS |
| 13 | Unknown endpoint | `404` | notFound handler | PASS |
| 14 | `password_hash` omitted from responses | `200` | Sensitive field omission | PASS |
| 15 | Helmet security headers present | `200` | Security headers | PASS |

---

## Remaining Work Outside the Code

| Item | Action |
|---|---|
| Run the orders migration | `psql "$DATABASE_URL" -f db/migrations/001_create_orders.sql` before testing orders. If the database already holds an `orders` table with different columns, `CREATE TABLE IF NOT EXISTS` will skip it and inserts will fail — check with `information_schema.columns` first. |
| Set `NODE_ENV=production` when deploying | Enables `trust proxy` so the rate limiter reads the real client IP. |
| HTTPS | The HSTS header Helmet adds is meaningless over plain HTTP. |
| Token revocation | A JWT stays valid until it expires. The one-hour lifetime limits the window; a production system needs refresh tokens and a revocation list. |

# CafeDash Pick-up Feature — Design v3

**Status:** Design only. Phase 1 (database foundation) is complete. Phase 2 is **not**
implemented and must not be started without approval.

This document supersedes v2 on the question of **who may see the plaintext Pickup
Code** (Q8). Everything else from v2 stands.

---

## 0. Summary of the Q8 decision

| Question | Decision |
|---|---|
| Who changes the order to `Ready for Collection`? | **Kitchen Staff only.** |
| Who generates the Pickup Code? | A **Customer-authenticated API**, at the moment the authenticated Customer views their own eligible order. |
| Who may see the plaintext Code? | **Only the authenticated Customer**, in their own session. |
| What is stored? | **Only `HMAC-SHA256(code, PICKUP_CODE_KEY)`** — never plaintext. |
| Where does plaintext live? | Only in PHP memory + a **Customer-specific session namespace**, for that session. |
| Can staff ever obtain plaintext? | **No.** Staff verification accepts a submitted code; it never returns plaintext or hash. |
| Customer on another device? | **Documented staff-assisted identity + order verification fallback.** |

---

## 1. Why the earlier design was unsafe

v2 assumed the code could be minted when the order entered `Ready for Collection`
and stashed in `$_SESSION['pickup_code'][$trackingId]`. The §7 review in Phase 1
proved this is unsafe **in this codebase**, for a concrete structural reason:

```
One PHPSESSID cookie for the whole origin (path "/", samesite=Lax).
Neither login path clears the other role's key:
  - auth/staff_login.php:45         sets staff_id   (never clears user_id)
  - tracking/kitchen/login.php:57   sets staff_id   (never clears user_id)
  - tracking/kitchen/login.php:64   sets staff_id   (admin path)
  - tracking/kitchen/login.php:72   sets staff_id   (kitchen path)
  - tracking/courier/login.php:53   sets staff_id   (kitchen redirect)
  - tracking/courier/login.php:60   sets staff_id   (admin redirect)
  - tracking/courier/login.php:68   sets staff_id   (courier path)
  - auth/login.php:41               sets user_id    (never clears staff_id)
  - auth/register.php:37            sets user_id    (never clears staff_id)
```

**CORRECTION (code review, current round).** An earlier version of this section
claimed that `auth/logout.php` "clears both, on a deliberate logout". **That is
false** and the claim is withdrawn. The actual code is:

```php
// auth/logout.php
if (($_POST['who'] ?? '') === 'staff') {
    unset($_SESSION['staff_id']);
    redirect('auth/staff_login.php');
}
unset($_SESSION['user_id'], $_SESSION['User_name'], $_SESSION['cart']);
session_regenerate_id(true);
```

Staff logout clears **only** `staff_id`. Customer logout clears **only** the
customer keys. Neither path signs out both identities, so the shared-session
problem survives a logout as well as a login. `api/customer/account.php:69`
(deactivate) repeats the customer-side pattern verbatim.

**Second correction.** The earlier design assumed `require_customer()` and
`require_staff()` would reject a mixed session. They do not — each reads only its
own key:

```php
// app/bootstrap.php
function require_customer() { if (!current_user())  { ... 401 ... } }   // user_id
function require_staff()    { if (!current_staff()) { ... 403 ... } }   // staff_id
```

A session holding both keys therefore satisfies **both** guards. Nothing in the
current codebase rejects a mixed-role session. §2 below is the fix.

And critically, `track_demo_tick_all()` is called from kitchen, manager and courier
endpoints **before** `current_staff()` is evaluated. So the demo engine runs on a
**staff member's session**.

Consequence: if minting happened inside the demo tick or inside any kitchen/staff
request, the plaintext code would be written into `$_SESSION` of whoever triggered
that request — which may be Kitchen Staff. Staff could then read the code from their
own session and "verify" an order without the customer present. That defeats the
entire control, and requirement 4 forbids it explicitly.

**Conclusion: minting must be driven exclusively by an authenticated Customer
request, and plaintext must never be written into a session that any staff request
can also read.** Sections 2 and 3 implement exactly that.

---

## 2. Session isolation (prerequisite for Q8)

Even with customer-only minting, a shared session remains a hazard: a staff member
who is also logged in as a customer in the same browser could read
`$_SESSION['pickup']`. Two roles active at once is not a legitimate state for this
application.

### 2.1 Chosen approach — smallest safe change

**Mutually exclusive roles, enforced at the two shared choke points.** Not a new
session subsystem, not a second cookie, not a table.

Rationale for rejecting alternatives:

| Option | Why rejected |
|---|---|
| Separate cookie / second `session_name()` for staff | Real custom session handling; would break `auth/logout.php` and every existing guard. Too large for a student project, and easy to get subtly wrong. |
| New `Session` table with server-side role records | Schema churn + a migration + invalidation logic. Overkill. |
| **Clear the other role's keys on login** | **Two lines per choke point, no schema change, no new cookie, trivially auditable.** |

### 2.2 Exact changes proposed (Phase 2, not yet applied)

A single small helper in `app/bootstrap.php`, placed next to the other session
helpers:

```php
/**
 * A browser session is either a Customer session or a Staff session — never both.
 * Called from every sign-in path, immediately before the new role's key is written.
 * Keeps a staff member who is also a customer from reading customer-only state
 * (e.g. the Pickup Code) out of $_SESSION.
 */
function session_become_customer(int $userId, string $userName): void
{
    unset($_SESSION['staff_id'], $_SESSION['staff_attempts'],
          $_SESSION['kitchen_attempts'], $_SESSION['courier_attempts']);
    $_SESSION['user_id']   = $userId;
    $_SESSION['User_name'] = $userName;   // older pages greet by this key
}

function session_become_staff(int $staffId): void
{
    // Customer-only state must not survive into a staff session.
    unset($_SESSION['user_id'], $_SESSION['User_name'], $_SESSION['cart'],
          $_SESSION['login_attempts'], $_SESSION['promo_code'],
          $_SESSION['checkout_session'], $_SESSION['pickup']);
    $_SESSION['staff_id'] = $staffId;
}
```

Call sites — **five lines changed in total**:

| File | Line now | Change |
|---|---|---|
| `auth/login.php` | 41–42 `user_id` + `User_name` | → `session_become_customer((int) $user['User_ID'], $user['User_Name']);` |
| `auth/register.php` | 38–39 `user_id` + `User_name` | → `session_become_customer((int) db()->insert_id, $old['username']);` |
| `auth/staff_login.php` | 45 `staff_id` | → `session_become_staff((int) $row['Staff_ID']);` |
| `tracking/kitchen/login.php` | 57, 64, 72 | → `session_become_staff(...)` |
| `tracking/courier/login.php` | 53, 60, 68 | → `session_become_staff(...)` |
| `auth/logout.php` | 7–13 (both branches) | → `session_end_staff()` / `session_end_customer()` |
| `api/customer/account.php` | 69 (deactivate) | → `session_end_customer()` |

So `session_become_customer()` takes the display name too, because `User_name` is
read by the older pages for greetings:

`auth/logout.php` needs the same treatment, split by role:

```php
function session_end_customer(): void
{
    unset($_SESSION['user_id'], $_SESSION['User_name'], $_SESSION['cart'],
          $_SESSION['login_attempts'], $_SESSION['promo_code'],
          $_SESSION['checkout_session'], $_SESSION['pickup']);
    session_regenerate_id(true);
}

function session_end_staff(): void
{
    unset($_SESSION['staff_id'], $_SESSION['staff_attempts'],
          $_SESSION['kitchen_attempts'], $_SESSION['courier_attempts']);
    session_regenerate_id(true);
}
```

This is a **deliberate behaviour change**: staff logout would now also drop any
retained customer identity, where today it leaves `user_id` in place. That is the
point — the current behaviour is the bug.

Every call site already does `session_regenerate_id(true)` immediately before, so
the session ID still rotates on privilege change — that existing protection is kept.
`session_become_*()` therefore must **not** call `session_regenerate_id()` itself;
doing so would rotate twice and discard the pre-rotation state the existing code
relies on.

### 2.3 A second, independent defence

The isolation above is the primary control. As defence in depth, customer-only
session data lives in its **own namespace** — `$_SESSION['pickup']` — never mixed
into `$_SESSION['user_id']`. A future refactor that reintroduces shared sessions
would still have to reach into an obviously customer-named sub-array to leak a code,
rather than accidentally serialising a whole session.

**Note:** this changes existing login behaviour — signing in as staff while a
customer session exists will now sign the customer out. That is the intended
semantics ("either/or"), but it is a visible behaviour change and is called out here
so it can be accepted deliberately.

---

## 3. Pickup Code generation and verification flow

### 3.1 Generation — `tracking/api/pickup_code.php` (new, Phase 2)

Triggered **only** when an authenticated Customer opens their own order.

```
POST tracking/api/pickup_code.php
  body: { payment_id, _csrf }
```

Server-side checks, **in this order, all before any code is created**:

1. `require_customer()` — a valid `user_id` session; 401 otherwise.
2. `csrf_valid()` — per `app/bootstrap.php:127`; 403 otherwise.
3. **Order ownership** — `Payment.User_ID === current user`. A mismatch returns
   `404 Order not found`, *not* `403`, so the endpoint cannot be used to probe which
   payment IDs exist. This is deliberate.
4. **Order type** — `Payment.Order_type === 'Pickup'`. A Delivery order is refused.
5. **Order status** — `Order_Tracking.Order_status === 'Ready for Collection'`.
   Before that, there is no code to give; after `Collected`, the code is spent.
6. **Payment state** — `Payment.Payment_status === 'SUCCEEDED'`.
7. **Rate limit** — see §3.4.
8. **Idempotent mint, inside one transaction:**

```php
$db->begin_transaction();
// Lock the row so two tabs cannot both mint.
$t = q_one('SELECT * FROM Order_Tracking WHERE Payment_ID = ? FOR UPDATE', [$pid]);

if ($t['Collection_hash'] !== null) {
    // Already minted. Do NOT mint a second code, and do NOT return this one
    // (we cannot — only the hash is stored). Tell the customer to use the code
    // already shown, or use the staff fallback.
    $db->commit();
    json_out(true, ['code' => null, 'already_issued' => true]);
}

// Generate from a CSPRNG, retry on the (astronomically unlikely) collision.
do {
    $code = pickup_generate_code(PICKUP_CODE_LENGTH, PICKUP_CODE_ALPHABET);
    $hash = hash_hmac('sha256', $code, pickup_config()['code_key']);
    $clash = q_one('SELECT 1 FROM Order_Tracking
                     WHERE Order_status = ? AND Collection_hash = ? LIMIT 1',
                    [TRACK_STATUS_READY_COLLECTION, $hash]);
} while ($clash);

q('UPDATE Order_Tracking
      SET Collection_hash = ?, Ready_at = NOW(), Ready_notified_at = NOW()
    WHERE Payment_ID = ?', [$hash, $pid]);
$db->commit();

// Plaintext exists only here, in this response, and in this session.
$_SESSION['pickup'][$pid] = ['code' => $code, 'issued_at' => time()];
json_out(true, ['code' => $code, 'expires_in' => PICKUP_SESSION_TTL]);
```

Key properties:

- **The plaintext is generated in a Customer request.** No staff, demo, or polling
  path can reach this code.
- **Only the hash is persisted.** The DB never sees the plaintext.
- **The plaintext is returned once** and simultaneously parked in
  `$_SESSION['pickup'][$pid]` so a page refresh can re-render it for the same
  session without minting a new one.
- **`Collection_hash !== null` short-circuits** — a refresh, a second tab, or a
  double-tap cannot re-mint. Since only the hash is stored, the server cannot
  re-send the original plaintext; the session copy is the source for re-display.
- **`FOR UPDATE`** closes the two-tab race.

### 3.2 Display — `tracking/collection.php` (new, Phase 2)

A read-only page for the Customer. Guards: `require_customer()` + ownership.

- If `$_SESSION['pickup'][$pid]['code']` exists → render it (from the session, no DB
  read of any code, because none is stored).
- If it does not exist but `Collection_hash` is non-NULL → the code was issued on a
  different device or session. Render the explanation and the staff-assisted fallback
  (§3.5), **not** a code.
- The page never prints `Collection_hash`.

**Rendering rules (requirement 4):**
- The code is printed into the page body only — never into a URL, query string,
  `Location:` header, HTML comment, `data-` attribute, or JS variable.
- No `console.log`, no `error_log`, no analytics.
- The page sends `Cache-Control: no-store`, `Pragma: no-cache` so a shared device
  cannot recover it from history.
- After a successful collection, `$_SESSION['pickup'][$pid]` is unset and
  `Collection_hash` is set to NULL.

### 3.3 Verification — `tracking/api/verify_collection.php` (new, Phase 2)

**Kitchen Staff (and Manager, per role policy) only.** `require_staff([...])`.

```
POST: { payment_id, code, _csrf }
Returns: { ok: true } or { ok: false, error: '...' }
```

It **accepts** a code and **never returns** a code, a hash, or any part of either.
On success it returns nothing beyond the new status. Explicitly:

- No branch returns `Collection_hash`.
- The submitted code is never echoed back, even inside an error message
  (`Wrong code`, never `Wrong code: AB12...`).
- No timing side channel: `hash_equals()` is used, not `===`.

Checks:

1. `require_staff()` — authenticated staff.
2. `csrf_valid()`.
3. **Restaurant isolation** — the order contains items belonging to the staff
   member's `Assigned_Restaurant_ID`. A staff member cannot verify another café's
   order. (Reuses the `Payment_Item` → `Food` join already used in
   `tracking/api/kitchen_orders.php:122`.)
4. **Status gate** — must be `Ready for Collection`. Anything else is refused, so a
   code cannot be replayed after collection (requirement 8).
5. **Lockout** — if `Code_locked_until > NOW()`, refuse and state the remaining time.
6. **Compare** `hash_hmac('sha256', $submitted, $key)` against `Collection_hash`
   with `hash_equals()`.
7. **On failure** — `Code_attempts = Code_attempts + 1` atomically; at
   `PICKUP_MAX_ATTEMPTS`, set `Code_locked_until = NOW() + PICKUP_LOCKOUT_MINUTES`.
8. **On success, in one transaction:**
   - `Order_status = 'Collected'`, `Status_changed_at = NOW()`, `Collection_hash = NULL`
   - child rows → `Collected`
   - audit log row (`Order_Status_Log`) with `Changed_By = Staff_ID`
   - `Code_attempts = 0`, `Code_locked_until = NULL`

Because the code is single-use (hash nulled on success) and status-gated, a
duplicate collection is impossible: the second attempt finds status `Collected` and
is refused at step 4.

### 3.4 Rate limiting and attempt locking

Three independent limits, because they defend different things:

| Limit | Scope | Storage | Config |
|---|---|---|---|
| Verification attempts | **Per order** (not per session) | `Order_Tracking.Code_attempts` | `max_attempts` = 5 |
| Lockout duration | Per order | `Order_Tracking.Code_locked_until` | `lockout_minutes` = 15 |
| **Mint** requests | Per customer per order | `$_SESSION['pickup_mint'][$pid]` (timestamps) | max 5 / 10 min |

All three are **per order**, not per session — matching §4 of the v2 design. A
customer who mistypes is unaffected; an attacker who rotates sessions still hits the
same counter, because it lives on the order row.

Lockout is **lazily evaluated** (`Code_locked_until` in the past simply means "not
locked"), so no sweeper job is needed.

### 3.5 Staff-assisted fallback (customer on another device)

Retained as specified. Used when the customer cannot present the code — phone died,
signed in elsewhere, session expired.

**Preconditions, all mandatory:**

1. Authenticated staff member.
2. Order belongs to that staff member's `Assigned_Restaurant_ID`.
3. Order status is exactly `Ready for Collection`.
4. Order type is `Pickup`.
5. **Customer identity verified out-of-band** by the staff member — the customer
   states the **order ID and the name on the order**, which must match
   `Payment`/`User`. This is the step the UI must make explicit, not a silent
   click-through.

**Records an audit row** capturing staff ID, order ID, timestamp and a **free-text
reason** which the UI must require (non-empty). Minimum length enforced server-side.

**Must not** allow duplicate collection (status gate, same as §3.3 step 4) or bypass
restaurant isolation (same check as step 3).

The fallback is **logged as a distinct event** so a manager can review how often
codes are being bypassed — an abnormal spike is a signal that someone is abusing it.

---

## 4. What the plaintext code never touches

| Surface | Guarantee | Mechanism |
|---|---|---|
| Database | Never stored | Only `Collection_hash` column exists (migration §2) |
| Logs (`error_log`) | Never written | No code path logs the variable |
| URLs / query strings | Never appears | POST body only |
| Browser console | Never logged | No `console.log` in the JS |
| Staff API responses | Never returned | Whitelisted JSON keys only |
| Demo engine | Never involved | `TRACK_FLOW_PICKUP` ends at `Ready for Collection`; minting is a Customer endpoint only |
| Polling endpoints | Never involved | `order_status.php` returns status only |
| Kitchen/staff screens | Never rendered | `collection.php` is customer-guarded |

**Phase 2 must preserve one existing property:** staff endpoints use
`SELECT * FROM Order_Tracking` (e.g. `kitchen_orders.php:120`,
`update_status.php:170`) and then whitelist fields into `json_out()`. That is safe
**today** — verified in Phase 1: no whole-row payload, no `Collection_hash` reference.
It stays safe only as long as the whitelisting is maintained. Any future "just return
the row" change would leak `Collection_hash`. A hash is not the plaintext, but it is
still a verification oracle and must not be exposed.

---

## 5. Remaining security concerns

1. **`Collection_hash` is a verification oracle if leaked.** It is keyed, so a leak
   is not directly brute-forceable without `PICKUP_CODE_KEY`, but it removes the need
   to guess. Keep it out of every response (see §4).

2. **`PICKUP_CODE_KEY` loss makes undelivered codes unverifiable.** Codes are
   short-lived and the staff fallback exists, so this is acceptable — but rotating
   the key invalidates every outstanding code. Document this for the operator.

3. **The staff fallback is a human control, not a technical one.** It depends on the
   staff member genuinely checking identity. Mitigations: mandatory reason field,
   distinct audit event, manager visibility. It cannot be fully prevented, only made
   accountable and observable.

4. **Shared-device exposure.** The code is displayed in a browser. `no-store` reduces
   the risk; it cannot eliminate a shoulder-surf. This is inherent to showing a code
   to a human.

5. **Session fixation** — already handled: every login calls
   `session_regenerate_id(true)`. The §2 changes keep that ordering intact.

6. **`user_id` and `staff_id` both present in an old session.** Until §2 is applied,
   any pre-existing session that already holds both keys stays shared. Since this is a
   development database and sessions are short-lived, they expire naturally — but
   §2 should land before Phase 2 minting is enabled, not after.

7. **CORRECTION — `require_customer()` / `require_staff()` do not reject mixed
   sessions.** An earlier draft of this document implied they did. Both read only
   their own key (`app/bootstrap.php:201`, `:212`), so a session holding `user_id`
   *and* `staff_id` passes both guards. This is why §2 must be applied to the write
   paths: the read-side guards cannot be relied on to catch a mixed session. An
   optional extra hardening is to add a cross-check to both guards
   (`if (current_staff()) { reject }` inside `require_customer()`, and the reverse),
   but that changes guard semantics for every existing page and is out of scope
   unless separately approved.

8. **Legacy `admin_id` subsystem.** `admin/base.php` is a second, older application
   inside the same project: its own `new mysqli(...)`, its own `session_start()`,
   its own `Admin` table, its own `$_SESSION['admin_id']` / `admin_name`, **no CSRF**
   and a plain-text password fallback. It shares the same `PHPSESSID`. The §2 helpers
   do **not** clear `admin_id`, so an admin-console session can coexist with a
   customer session. Left untouched deliberately — it is a pre-existing issue,
   outside the Pick-up scope, and changing it would risk breaking the admin console
   that nothing in this feature depends on. It must not be treated as safe, only as
   *not made worse* by this feature.

9. **Cart destruction on role switch.** `$_SESSION['cart']` is keyed to the session,
   not to a user. `session_become_staff()` clears it, so a signed-in customer with a
   half-filled basket who then signs in as staff loses that basket. This is the
   intended "either/or" semantics, but it is a real, user-visible regression and
   should be accepted deliberately before §2 lands.

10. **`.gitignore` coverage.** `config/pickup.php` (holding `PICKUP_CODE_KEY`) is now
    ignored. Verify with `git check-ignore -v config/pickup.php` before any commit
    that adds the config directory.

11. **Timing attack on verification** — mitigated by `hash_equals()`. Note that the
    *lookup* is by order ID, not by hash, so there is no index-probe timing channel.

12. **`SELECT *` drift** — see §4. Worth a code-review checklist item.

---

## 6. Phase boundary

- **Phase 1 — DONE.** Schema, config, demo-engine parking, key handling.
- **Phase 2a — DONE (session isolation only).** Implemented as designed:
  - `app/session_roles.php` — NEW. Dependency-free home of the four helpers
    (`session_become_customer`, `session_become_staff`, `session_end_customer`,
    `session_end_staff`) plus two internal clearers (`session_clear_customer`,
    `session_clear_staff`). It has no `declare(strict_types=1)` on purpose so the
    legacy `base.php` can include it; `app/bootstrap.php` `require_once`s it, so
    there is exactly one implementation.
  - Call sites switched to the helpers: `auth/login.php`, `auth/register.php`,
    `auth/staff_login.php`, `tracking/kitchen/login.php` (3 writes),
    `tracking/courier/login.php` (3 writes), `auth/logout.php` (both branches),
    `api/customer/account.php` (deactivate).
  - **Additional call site found during implementation:** `base.php` — the legacy
    member login (`login/_member_login.php` → `loginHandle.php` → `sidebar/*` and
    `payment_cart/*`) wrote `user_id` directly with no isolation. Approved by the
    user and patched. Without it the mixed-role hole survived on that path.
  - `auth/logout.php` staff branch gained `session_regenerate_id(true)` (it
    previously performed no rotation on staff sign-out).
  - `require_customer()` / `require_staff()` were deliberately **not** changed.
- **Phase 2b — NOT STARTED.** Requires approval. Would deliver:
  `tracking/api/pickup_code.php`, `tracking/collection.php`,
  `tracking/api/verify_collection.php`, checkout `Order_type` write, kitchen
  `Ready for Collection` action, and the `$_SESSION['pickup']` namespace (already
  reserved and already cleared by the helpers).

§2 is implemented. §3 and §4 are not. Pickup Code generation and verification do
not exist yet.

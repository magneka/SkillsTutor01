# Identity reference: password hashing, roles and lockout

Language-neutral rules for authentication, compatible with ASP.NET Core Identity so the database can
be shared with an ASP.NET Core app. Implement them with the standard library or a well-known crypto
library of the chosen language. Never invent your own scheme.

## 1. Password hash (Identity V3 format)

Algorithm: PBKDF2 with HMAC-SHA512, 100,000 iterations, 128-bit (16 byte) random salt, 256-bit
(32 byte) derived key.

The stored value is the Base64 (standard alphabet, with padding) of this byte sequence:

| Offset | Length | Content                                      |
|--------|--------|----------------------------------------------|
| 0      | 1      | Format marker `0x01`                         |
| 1      | 4      | PRF, uint32 big-endian: `2` = HMAC-SHA512    |
| 5      | 4      | Iteration count, uint32 big-endian: `100000` |
| 9      | 4      | Salt length in bytes, uint32 big-endian: `16`|
| 13     | 16     | Salt (random, from a cryptographic RNG)      |
| 29     | 32     | Derived key (subkey)                         |

Total 61 bytes, 84 Base64 characters. Every hash starts with `AQAAAAIAAYag`.

### Hashing

1. Generate 16 random bytes (salt).
2. `subkey = PBKDF2(HMAC-SHA512, password as UTF-8, salt, 100000 iterations, 32 bytes)`.
3. Concatenate the header and salt and subkey as in the table, then Base64-encode.

### Verifying

1. Base64-decode. If the first byte isn't `0x01`, or the length isn't 13 + salt length + 32, fail.
2. Read the PRF, iteration count and salt length from the header. Support only PRF `2`; fail otherwise.
3. Recompute the subkey from the supplied password, the stored salt and the stored iteration count.
4. Compare with the stored subkey in **constant time**. Don't use a plain `==`.
5. A user with a NULL `PasswordHash` can never sign in with a password.

Always return the same generic error for an unknown user and a wrong password, so callers can't tell
which usernames exist.

### Test vector

Use this to check the implementation before relying on it.

| Item       | Value                                                                                      |
|------------|--------------------------------------------------------------------------------------------|
| Password   | `Test123!` (UTF-8)                                                                         |
| Salt (hex) | `000102030405060708090a0b0c0d0e0f`                                                         |
| Subkey (hex) | `eafad5610ea94366d5fe11edd127a573999b4282caf598908d1f3c946ffe7f83`                       |
| Stored hash | `AQAAAAIAAYagAAAAEAABAgMEBQYHCAkKCwwNDg/q+tVhDqlDZtX+Ee3RJ6VzmZtCgsr1mJCNHzyUb/5/gw==`   |

Required checks:

- Hashing `Test123!` with the fixed salt above must produce exactly the stored hash. (Test through an
  internal function that accepts the salt. Production code always uses a random salt.)
- Verifying `Test123!` against the stored hash must succeed; `test123!` must fail.
- The sample hashes in `assets/user.md` must verify: `Admin123!` for `admin@example.com` and
  `Kari123!` for `kari@example.com`.

## 2. Role tables

### Table: role (physical name `AspNetRoles`)

| Column           | Type         | Nullable | Default | Constraints | Description                                   |
|------------------|--------------|----------|---------|-------------|-----------------------------------------------|
| Id               | varchar(450) | no       |         | primary key | Role id, a GUID string                        |
| Name             | varchar(256) | yes      |         |             | Role name                                     |
| NormalizedName   | varchar(256) | yes      |         | unique      | Name in upper case (invariant culture)        |
| ConcurrencyStamp | text         | yes      |         |             | Random GUID string, regenerated on every update |

Index: `RoleNameIndex` on `NormalizedName`, unique.

### Table: user_role (physical name `AspNetUserRoles`)

| Column | Type         | Nullable | Constraints                                       |
|--------|--------------|----------|---------------------------------------------------|
| UserId | varchar(450) | no       | primary key (with RoleId), foreign key to `AspNetUsers.Id`, on delete cascade |
| RoleId | varchar(450) | no       | primary key (with UserId), foreign key to `AspNetRoles.Id`, on delete cascade |

Index: `IX_AspNetUserRoles_RoleId` on `RoleId`.

The same notes as in `assets/user.md` apply: keep the PascalCase names, and on MySQL use
`varchar(255)` instead of `varchar(450)` for the id columns.

### Seed data

| Id                                   | Name          | NormalizedName | ConcurrencyStamp                     |
|--------------------------------------|---------------|----------------|--------------------------------------|
| a1c4e7b2-3d5f-4a9b-8c6e-0f1d2b3a4c01 | Administrator | ADMINISTRATOR  | 9d8c7b6a-5e4f-4a3b-9c2d-1e0f9a8b7c01 |
| a1c4e7b2-3d5f-4a9b-8c6e-0f1d2b3a4c02 | User          | USER           | 9d8c7b6a-5e4f-4a3b-9c2d-1e0f9a8b7c02 |

| UserId (UserName)                                  | RoleId (Name) |
|----------------------------------------------------|---------------|
| 0b1f6a3e-5c4d-4e8a-9a51-2f7d3c9e1a01 (admin@example.com) | Administrator |
| 6c2d8b4f-1e7a-4f3b-8c92-5a4e7d1b3c02 (kari@example.com)  | User          |

### Role rules

- Role names are unique case-insensitively, through `NormalizedName`.
- The role names `Administrator` and `User` are fixed and seeded on startup. Seeding is idempotent.
- Only an Administrator can create or modify users, assign roles, or unlock users (step 13).
  Every other authenticated user gets 403. A request with no valid token gets 401.
- The JWT carries the user's id, user name and one `role` claim per role. The API checks roles from
  the token. Role changes take effect when the user next signs in or the token expires.
- The last Administrator can't be deleted or have the role removed (400).
- Deleting a user deletes their `user_role` rows (cascade). Deleting a role that's still assigned is
  rejected (400).

## 3. Lockout

Lockout state lives on the user row (`AspNetUsers`): `LockoutEnabled`, `LockoutEnd`,
`AccessFailedCount`. No separate table is needed.

### Settings

| Setting                      | Value      |
|------------------------------|------------|
| Max failed access attempts   | 5          |
| Default lockout duration     | 5 minutes  |
| Lockout enabled for new users | true      |

Keep these in configuration, not hard-coded.

### Sign-in flow

1. Look up the user by `NormalizedUserName` (upper-cased user name).
2. Unknown user: return the generic invalid-credentials error (401).
3. If `LockoutEnabled` and `LockoutEnd` is in the future (compare in UTC): return 423 Locked
   (or 401 with a lockout message if the framework can't), **without checking the password**.
   Don't reset the count or extend the lockout.
4. Check the password.
   - **Wrong:** if `LockoutEnabled`, increment `AccessFailedCount`. When it reaches the maximum,
     set `LockoutEnd = now (UTC) + duration` and reset `AccessFailedCount` to 0. Then regenerate
     `ConcurrencyStamp`. Return the generic invalid-credentials error (401), or 423 if this attempt
     triggered the lockout.
   - **Correct:** reset `AccessFailedCount` to 0 and clear `LockoutEnd`, then issue the JWT.
5. Update the count atomically (for example `UPDATE ... SET AccessFailedCount = AccessFailedCount + 1`)
   so parallel attempts can't bypass the limit.

An expired `LockoutEnd` (in the past) means not locked out. It doesn't need cleanup.

### Administrator unlock

`POST /users/{id}/unlock` (Administrator only) sets `LockoutEnd = NULL` and `AccessFailedCount = 0`.

### Lockout checks

- 5 wrong passwords in a row lock the user: the 5th response is 423, and `LockoutEnd` is about 5 minutes ahead.
- During the lockout, even the **correct** password is rejected.
- After `LockoutEnd` has passed, the correct password signs in and `AccessFailedCount` is 0.
- A correct sign-in after 3 wrong attempts resets `AccessFailedCount` to 0.
- A user with `LockoutEnabled = false` is never locked out.

## 4. Other Identity tables

`user_claim`, `user_login` and `user_token` (referenced by `assets/user.md`) are not needed by this
skill's steps. Create them only if the table specifications provided in step 3 include them.

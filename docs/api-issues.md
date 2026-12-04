# API issues found while testing the port (2026-12-04)

Found against the production API (`https://api.unimespace.com/api`) while testing the
ported post/board/desc pages logged in. These are backend problems; the frontend sends the
same requests React did. Left for later.

## 500 after the change is saved

The write succeeds, then the response is a 500, so the UI shows an error and doesn't
refresh (React behaved the same: it used `.unwrap()`).

- `POST /boards/{board}/posts/{post}/comments` (root comments and replies): the comment is
  saved, but `comments_count` on the post and `direct_children_count` on the parent stay
  at 0. Consequences in the UI (same in React):
  - "Comments (N)" shows the wrong number.
  - Replies are hidden: the "N replies" toggle is only shown when
    `direct_children_count > 0`.
  - Probably the counter update or a notification step after the insert fails.
  - Test comments (`/descs/{desc}/tests/{test}/comments`) not checked.
- `DELETE /boards/{board}/banner`: the banner is removed, response 500. The edit page
  keeps showing the old banner until reload. Avatar delete and desc banner not checked.

## Auth from localhost

- The session cookie is `unimespace_sid; domain=.unimespace.com; secure; httponly;
  samesite=lax`. CORS allows `http://localhost:3000`, but a page on localhost calling
  `api.unimespace.com` is cross-site, and browsers don't send Lax cookies there. So
  logging in through the app on localhost "succeeds" but no later request is
  authenticated. To work locally, the API would need `SameSite=None` (dev only), or the
  frontend needs to run on a `*.unimespace.com` host that is allowed by CORS.
  (The tests worked around it by injecting the cookie as `SameSite=None` into the test
  browser.)
- `GET /me` without `Accept: application/json` while logged out redirects (Laravel's
  "redirect to login" for web requests) to `GET /auth/login`, which answers 405. Seen as
  noise in the console on every page load. Sending `Accept: application/json` from the
  `$api` plugin would turn it into a plain 401.

## Leftovers from testing

There is no endpoint to delete uploaded files, so these test uploads (a copy of
`public/logo.png` and a one-line text file) are still served after their post/board was
deleted:

- `/files/2a6b225b-be87-426e-9934-4a04cf02adf2` (post image)
- `/files/05fffdec-cb8a-4c00-a59e-066ba66952c9` (post text file)
- `/files/e2738e19-7398-49bb-b59e-14ee6545e328` (board avatar)

Everything else created during testing (board `zz_port_test`/`zz_port_test2` id 34,
desc `zz_port_test_d` id 21, post 87092, comments 41 and 42, likes, subscriptions) was
deleted or undone.

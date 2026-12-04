# Porting the original React app's style (1:1)

Source: `github.com/meromah/unimespace_reactjs_build`, branch `cookie-feat` (HEAD `9770c61`).
Stack there: React 19 + Vite + Tailwind v4 + lucide-react + Redux. No component library —
every element is hand-written Tailwind, so the port is mostly copying class strings verbatim.

Rule for the port: **copy the Tailwind classes exactly**. Use plain `neutral-*` Tailwind
classes (not Nuxt UI semantic tokens like `text-muted`/`bg-elevated`), and avoid Nuxt UI
components where the React app used plain elements, because their built-in styling drifts.

## Global tokens (`src/index.css`)

| token | value | Vue equivalent |
| --- | --- | --- |
| `--primary-blue` | `#1901ad` | `--color-primary-blue` → `text-primary-blue`, `bg-primary-blue` |
| `--primary-yellow` | `#ffd44a` | `--color-primary-yellow` |
| `--primary-bg` | `#faf8f6` | `--color-primary-bg` (also already `--ui-bg` light) |
| `--primary-dark` | `#22272a` | `--color-primary-dark` |
| `--primary-light` | `#ebebeb` | `--color-primary-light` |
| `--secondary-light` | `#e6e7eb40` | `--color-secondary-light` |

- Body: `font-jakarta text-sm bg-primary-bg dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100`.
- Fonts: Plus Jakarta Sans (body), Roboto Mono (`.accent-text` = mono, xs, 60% opacity, mb-4).
- Dark mode: `.dark` class on `<html>`, same as Nuxt color-mode.
- `.scrollbar-hide` hides scrollbars (sidebars use it).
- `.virtual-item-padding-x` = `px-4 md:px-6`; `.virtual-item-margin-x` = `mx-4 md:mx-6`.
- Icons are lucide-react at the default 24px unless sized; `i-lucide-*` names are the same
  (kebab-case). `FileEdit` = `i-lucide-file-pen`, `Grid3x3` = `i-lucide-grid-3x3`.
- Assets: `src/assets/logo.png`, `logo_dark.png` (copied to `public/`),
  `public/images/default/user-avatar.svg` (fallback avatar; also used on img 404).

## App shell (`pages/user/UserPage.jsx`)

```
grid grid-cols-12 relative h-full md:min-h-screen dark:bg-neutral-950
├─ aside  col-span-12 md:col-span-4 lg:col-span-3 xl:col-span-3
│         border-r border-neutral-200 dark:border-neutral-700
│         md:h-screen md:sticky md:top-0 overflow-y-scroll scrollbar-hide   → UserSidebar
├─ main   col-span-12 md:col-span-8 lg:col-span-9 xl:col-span-6             → page
└─ aside  hidden xl:block xl:col-span-3 border-l ...                        → AsidePanel
```
(on `/explore/` the main is xl:col-span-9 and the right aside is hidden; no explore page in Vue.)

Note: the right panel only appears at `xl` (1280px+), not `lg` as the Vue app had it.

## Left sidebar (`components/UserSidebar.jsx`)

- Mobile (< md): sticky white bar with logo (32px box) + "UnimeSpace" (`text-lg font-semibold`)
  and a menu/X toggle. The sidebar itself is a fixed `w-72 h-dvh` drawer sliding in
  (`-translate-x-full` → `translate-x-0`, 300ms), with a `bg-neutral-900/50` overlay;
  Esc closes it, body scroll is locked while open.
- Desktop: `bg-white dark:bg-neutral-900`, full height column:
  1. Logo header `px-4 py-4 border-b`.
  2. Scroll area `px-3 py-4`:
     - (logged in) "Create new" toggle → Community / Post / Test / Drafts.
     - divider `h-px bg-neutral-200 dark:bg-neutral-700 my-2`
     - (logged in) "Joined Communities" label + ExpandableSection "Boards" + "Descs"
       (max 5 items each, "View all" if more).
     - "Recent" ExpandableSection (visited communities, Redux + localStorage).
     - Explore / All Boards / All Descs as MenuLink (icon, label, chevron on hover).
     - "Resources" ExpandableSection: (System if privileged), FAQ, Python Playground,
       About Us, Contact Us. Logged-out users also get the Dark Mode switch here.
  3. Bottom user card `border-t p-2`: avatar 32px, name, `u/username`, chevron; click
     opens an upward dropdown (email, Edit profile, Dark Mode switch, Log out).
     Logged out: full-width `bg-primary-blue` "Login" button. Loading: pulse skeleton.

Route mapping to the Vue app (React route → Vue route):

| React | Vue |
| --- | --- |
| `/home`, `/` | `/` |
| `b/all` / `d/all` | `/boards` / `/descs` |
| `/b/:name` / `/d/:name` | `/boards/:name` / `/descs/:name` |
| `/b/:board/post/:id` | `/boards/:board/posts/:id` |
| `/d/:desc/test/:id` | `/descs/:desc/tests/:id` |
| `/d/:desc/tests/:id/start` | `/descs/:desc/tests/:id/take` |
| `/create/community` | `/boards/create` (Vue splits board/desc creation; `/descs/create` for descs) |
| `/create/post` | `/boards` (pick a board first) |
| `/create/test` | `/descs` (pick a category first) |
| `/test/drafts` | `/descs/my` |
| `/profile`, `/profile/edit` | `/users/:username`, `/me` |
| `/u/:username` | `/users/:username` |
| `/contact`, `/terms` | `/contact`, `/terms` |
| `/explore/`, `/faq`, `/playground`, `/about`, `/search`, `/system` | **no Vue page yet** |

## Right panel (`components/AsidePanel.jsx`)

`xl:h-screen xl:sticky xl:top-0 overflow-y-auto scrollbar-hide px-4 space-y-4 bg-white dark:bg-neutral-900`
1. SearchPanel (`pt-4`): rounded-full input, search icon left, X clear button right,
   `bg-neutral-50 dark:bg-neutral-800 border-neutral-200 py-3 pl-10 pr-10`, focus ring-4
   neutral-100. Debounced dropdown with Boards/Descs results; Enter → `/search?query=`.
2. Announcements card: `bg-white rounded-lg shadow-sm border p-4`, h2 `text-sm font-semibold mb-3`,
   items `pb-4 border-b border-neutral-100 last:border-b-0`, title `text-base font-medium`,
   relative time `text-xs text-neutral-400`, body `text-sm text-neutral-600`.
3. Recommended Communities card (same card style): each `p-2 rounded-lg hover:bg-neutral-50`,
   `b/name` or `d/name` (`text-sm font-medium`), description, "N members", then a full-width
   rounded-full Join (`border-primary-blue text-primary-blue`) / Joined (`border-red-500 text-red-500`)
   button; hidden for the community's own author. A community is a board if it has `posts_count`.
4. Footer links `text-xs text-neutral-600 flex flex-wrap gap-2 mb-10`: Terms of Service,
   Privacy Policy, Cookie Policy, Trademark Disclaimer, Limitations of Liability, © year UnimeSpace
   (all `/terms#...` anchors).

Skeletons: AnnouncementsSkeleton (3 items) and RecommendedCommunitySkeleton (5 items) mirror the cards.

## Home feed (`pages/user/Feeds.jsx`)

Order, inside a `flex flex-col gap-4` scroll container:
1. **HomeSortBy**: `flex justify-between px-4 md:px-6 pt-3 pb-3.5 mb-4 md:mb-6 border-b`.
   Left: "Posts" / "Tests" text tabs (`gap-8`, `pb-3 text-sm font-medium`, active
   `text-neutral-900` + 2px `bg-neutral-900` underline that scales in; inactive `text-neutral-500`).
   Right: sort dropdown button (`px-4 py-2 border rounded-lg bg-white`, dark inverted
   `dark:bg-neutral-100 dark:text-neutral-900`) with options Latest / Oldest / Popular / Hot
   (`latest=1`, `oldest=1`, `popular=1`, `hot=1`), menu `w-40 rounded-lg shadow-lg`, active
   option `text-primary-blue font-medium bg-primary-blue/5`.
   Selected type is saved in localStorage (`homeFeed.selectedType`).
2. **CreateCTASection** (shown logged in *and* out): `mx-4 md:mx-6 flex items-center gap-3 p-4
   shadow shadow-neutral-300 rounded-lg hover:shadow-neutral-400` (dark: border neutral-800).
   32px avatar → profile; grey pill "What is on your mind, {username}?" → create post;
   paperclip icon button.
3. (mobile only, `sm:hidden`) Announcements as a horizontal strip.
4. Cards, each wrapped in `px-4 md:px-6`, **no gap between cards** — they form one continuous
   list (`border-x border-b`, rounding only on first/last). In the feed `isFirst`/`isLast` are
   always false, so cards have no top border and no rounded corners there.
5. Infinite scroll (virtualized in React; Vue uses an IntersectionObserver sentinel).
   PAGE_SIZE 50 in React (Vue keeps its own `limit: 10`).

Empty state: grey circle with Inbox icon, "No posts yet. Be a first one to post" (text-lg),
"Be the first to post something!".
Loading: FeedsSkeleton (2-col tab skeleton, sort skeleton, 20 PostCardSkeletons).

## PostCard (`pages/user/components/PostCard.jsx`) — posts and tests share it

`section bg-white dark:bg-neutral-900 border-x border-b border-neutral-200 dark:border-neutral-700`
- header `relative flex items-start justify-between p-4`:
  avatar `w-10 h-10 rounded-full`; column with `b/board` (or `d/desc`) in
  `text-primary-blue text-base` (dark: `text-neutral-200 font-semibold`), then
  `u/username` + relative time in `text-xs text-neutral-600`. "[deleted]" when no author.
  Top-right: PostMenu (MoreVertical, `p-2 rounded-full`) → Edit/Delete (author),
  Delete/Report (privileged), Report (others).
- content `flex flex-col gap-2 p-4 hover:bg-primary-bg dark:hover:bg-neutral-800`, click → item:
  - post: h2 `text-xl font-semibold mb-3 pb-3 border-b`, markdown body clamped to 10 lines
    with "Read More" (`text-primary-blue`), then images (black/55 blurred frame, prev/next,
    "i / n" counter) and file attachments (grey rows, coloured file icon, name, size).
  - test: h4 `text-xl font-bold mb-2 line-clamp-2`, description `text-sm line-clamp-3 mb-4`,
    meta row (`FileQuestion` N questions, `Clock` duration, `CheckCircle2` N submission(s)).
- footer `flex flex-col-reverse sm:flex-row justify-between p-4`, `text-neutral-600 text-sm gap-4`:
  comments (MessageCircle 18) count, like (Heart 18, red + filled when liked, toggles via API),
  share (Share2 18, opens ShareModal). Tests also get a "Start Test" button (`bg-primary-blue
  text-white rounded px-6 py-2`, Play icon; dark inverted).

Markdown styles for the card body are in `components/markdownViewer/PostCardMarkdownViewer.jsx`
(p: `text-sm text-neutral-700 leading-6 mb-3`, headings h1 2xl → h6 xs, blue left-border
blockquote, dark `pre`, inline code pill, gfm tables).

Relative time (`components/RelativeTime.jsx`): "just now", "N mins ago", "N hours ago",
"Yesterday HH:mm", "{Weekday} HH:mm" (< 7 days), "HH:mm, DD Mon" (same year-ish),
"HH:mm, DD Mon YYYY" (> 365 days).

Known quirk: React shows `item.duration` as "{duration} min" but the API value is in seconds;
the Vue port divides by 60 as the Vue app already did.

## Status of the Vue port

- [x] main page: shell (layout + both sidebars) + feed header + CTA + cards
- [x] auth: login, register, reset password (+ SuccessModal, step indicator, NameAvailabilityInput)
- [x] sidebar "Recent", React-style toasts
- [x] post/test page with comments, share/report/delete/edit modals, image gallery
- [x] board/desc pages, explore (`/boards`, `/descs`), edit, members
- [ ] profile, create flows, test builder/runner, search, static pages …

Where things live in the Vue app:

| React | Vue |
| --- | --- |
| `UserPage.jsx` | `app/layouts/default.vue` |
| `UserSidebar.jsx` | `app/components/nav/SidebarNav.vue` |
| `ExpandableSection.jsx` | `app/components/nav/ExpandableSection.vue` |
| `DarkModeSwitch.jsx` | `app/components/nav/DarkModeSwitch.vue` |
| `AsidePanel.jsx` + `Announcements.jsx` + skeletons | `app/components/nav/AsideSidebar.vue` |
| `SearchPanel.jsx` | `app/components/nav/SearchPanel.vue` |
| `Feeds.jsx` + `HomeSortBy` + `CreateCTASection` + `FeedsSkeleton` | `app/pages/index.vue` |
| `PostCard.jsx` + `PostImages` + `PostFiles` + `PostMenu` | `app/components/feed/ItemCard.vue` |
| `PostCardMarkdownViewer.jsx` | `.postcard-md` rules in `app/assets/css/main.css` |
| `UserAvatar.jsx` | `app/components/UserAvatar.vue` |
| `Toast.jsx` | `app/components/AppToaster.vue` + `useAppToast()` (rendered by both layouts) |
| `recentCommunitiesSlice.js` | `app/composables/useRecentCommunities.ts` (recorded on board/desc pages) |
| `pages/main/Login.jsx` | `app/pages/login.vue` |
| `pages/main/Register.jsx` | `app/pages/register.vue` |
| `pages/main/ResetPassword.jsx` | `app/pages/reset-password.vue` (alias `/forgot-password`) |
| `pages/main/components/SuccessModal.jsx` | `app/components/auth/SuccessModal.vue` |
| step indicator (inline in Register/ResetPassword) | `app/components/auth/StepIndicator.vue` |
| `NameAvailabilityInput.jsx` | `app/components/NameAvailabilityInput.vue` |
| auth pages had no layout | `app/layouts/auth.vue` (no background on purpose) |
| `RelativeTime.jsx` | `app/components/RelativeTime.vue` + `app/utils/relativeTime.ts` |
| `Post.jsx` (post + test detail) + `PostActions` | `app/components/post/ItemPage.vue` (routes are thin wrappers) |
| `CommentForm` / `CommentCard` / `CommentMenu` | `app/components/post/Comment*.vue` + `useCommentThread()` |
| `PostMenu` / `ShareModal` / `ReportModal` / `EditPostModal` / `DeleteModal` | `app/components/post/*.vue` |
| `CreatePost.jsx` (board page) | `app/components/post/CreatePost.vue` |
| `ImageModal` / `PostImages` / `PostFiles` | `app/components/feed/*.vue` |
| `MarkdownViewer.jsx` | `app/components/MarkdownViewer.vue` + `.md-viewer` rules in `main.css` |
| `Loading` / `NotFound` / `ErrorDisplay` | `app/components/App{Loading,NotFound,ErrorDisplay}.vue` |
| community avatar with initials fallback | `app/components/CommunityAvatar.vue` |
| `useSortBy` dropdown | `app/components/SortByMenu.vue` |
| `BoardPage.jsx` / `DescPage.jsx` | `app/components/community/CommunityPage.vue` |
| `CommunityHeader` + `CommunityMenu` | `app/components/community/CommunityHeader.vue`, `CommunityMenu.vue` |
| `ExploreBoards.jsx` / `ExploreDescs.jsx` | `app/components/community/CommunityExplore.vue` (`?sort=all\|my\|subscribed`) |
| `EditCommunity.jsx` + `ImageUploadManager.jsx` | `app/components/community/CommunityEdit.vue`, `app/components/ImageUploadManager.vue` |
| `CommunityMembers` + `MemberCard` / `MemberMenu` / `BlockUserModal` | `app/components/community/CommunityMembers.vue` |
| modal scroll lock + Escape | `app/composables/useModalBehavior.ts` |

Now unused, kept for reference: `blog/CommentThread`, `blog/CommentForm`, `blog/LikeButton`,
`blog/AuthorChip`, `blog/PostCard`, `blog/BoardCard`, `test/TestCommentThread`, `test/TestCard`,
`test/DescCard`, `PasswordInput`.

Deviations on the main page (behaviour, not look):
- Sidebar: all React entries are present, but Explore (`/explore`), FAQ (`/faq`),
  Python Playground (`/playground`), About Us (`/about`) and System (`/system`) lead to
  pages that don't exist yet (404). "Recent" is always empty: nothing records visits yet
  (React did it in BoardPage/DescPage via `addRecentCommunity`). Announcements has no
  sidebar link, as in React.
- `main.css` overrides Tailwind's indigo palette (indigo-500 = #1901ad) for Nuxt UI's
  primary colour; React used stock indigo. Ported markup that uses `indigo-*` must write
  the stock value out (e.g. the feed's loading spinner) until the override is removed.
- Search: Enter / clicking the query goes to `/boards?search=` (no `/search` page yet).
- Relative time uses real calendar-day differences (React compared day-of-month numbers).
- Test duration converted from seconds to minutes (React printed seconds as "min").
- Feed keeps the Vue app's 10-per-page infinite scroll instead of React's virtualized list.

## Notes from porting the auth pages

- `.btn-cta` must stay **unlayered** in `main.css` (as in React's `index.css`): it then
  beats utility classes, which is why React's yellow buttons are uppercase, `py-2`,
  blue-outlined, with a faint blue hover. Moving it into `@layer components` changes the look.
- React's `animate-fadeIn` (SuccessModal) and `animate-scale-in` had no keyframes, so they
  never animated; the port leaves them out. `animate-slide-in` (toasts) did exist and is ported.
- The register/reset progress line sits at `-z-10`; anything between it and `<body>` must
  not have a background, or the line disappears (hence the background-less auth layout).
- Toasts: React rendered one fixed toast per component; the port stacks them in one
  top-right column. Same look for a single toast.
- New toasts go through `useAppToast().show(message, type, ms)`; Nuxt UI's `useToast()`
  remains only on pages not ported yet.
- Recent communities reuse React's localStorage key and rebuild links from the id, so
  entries saved by the old React app on the same domain keep working.
- Local dev against the production API: CORS allows `https://unimespace.com` and
  `http://localhost:3000` only. Run the dev server on port 3000; on any other port
  client-side requests fail while SSR still works. Even on 3000, login doesn't stick:
  the session cookie is `SameSite=Lax` on `.unimespace.com` (see `docs/api-issues.md`).

## Notes from porting the post, board and desc pages

Deviations (behaviour, not look):
- After deleting a post/test from its own page, it navigates to the community (500 ms).
- Logged-out "Reply" goes to `/login`; the "N replies" text also toggles replies.
- Report modal shows a toast when the API call fails.
- Desc "Create Test" links to `/descs/{name}/tests/create`; React's pop-up builder is section 8.
- `/boards/my` and `/descs/my` redirect to `?sort=my` on the explore page. The sidebar's
  "Drafts" still points at `/descs/my` until the drafts page (section 8) exists.
- Explore pages also accept `?search=` (the sidebar search lands there until `/search` exists).
- The old Vue test page's "My attempts", author "Edit" link and draft badge are gone (not in React).
- Desc members use `/descs/{name}/subscribers`; React called `/desc/...`, which 404s.

API facts the port relies on:
- Board/desc `show` returns `subscribed` as an id array (the old Vue code used `!!subscribed`).
- Avatar/banner is two-step, as in React: `POST /files/{boards|descs}/{name}/{avatar|banner}`
  (`files[]`) → `{hash}`, then `POST /{boards|descs}/{name}/{slot} {file_hashes: [hash]}`.
  `useBoards()` still posts the file directly; it's no longer used by the edit page.
- Post attachments: `POST /files/post` (`payload[i][id]`, `payload[i][file]`) → hashes, then
  `POST /boards/{name}/posts {title, body, file_hashes}`.
- Some `/files/{hash}` URLs 404 on the server (data issue); avatars then show initials.

Pitfalls:
- In composables, bare `Comment` is the DOM type: `import type { Comment as PostComment }`.
- Lucide icons in React are 24px unless `w-*`/`h-*` is set; text-size classes don't resize
  an SVG, so use `size-6`.
- `animate-slide-up` (mobile image sheet) is ported to `main.css`.
- Logged-in flows tested on 2026-12-04 (session cookie injected into the test browser):
  create post with image + file, like post/comment, comment, reply, inline comment edit,
  edit-post modal, delete comment/post modals, board/desc menus, edit page (avatar +
  banner upload, banner remove, rename, description), members pages, Join/Joined on
  explore and community headers, explore `?sort=my|subscribed`, desc Create Test link,
  delete board/desc modals. All work; the failures were API-side (`docs/api-issues.md`).
  Not tested: report (reaches moderators), block/unblock (needs a second member),
  test comments.

## Paged feeds instead of infinite scroll (not in React)

Branch `paged-feeds`. React used infinite scroll; here the home feed, board posts and desc
tests show 20 items per page:
- `usePagedFeed()` loads one page with `useAsyncData`, keyed by the list and `?page=N`, so
  every page is server-rendered, shareable, and restored by back/forward.
- `useQueryChoice('sort', …)` keeps the sort in `?sort=` (default left out); changing it goes
  back to page 1. The home Posts/Tests tab stays in localStorage and also resets the page.
- `FeedPagination.vue`: Previous / Page N [of M] / Next, styled like React's members pager.
  The API sends no totals, so the home feed shows Next while a page is full; board and desc
  pages compute "of M" from `posts_count` / `tests_count`.
- Known gap: a page past the end (e.g. `?page=99`) shows the empty state; on the home feed
  without a Previous link.

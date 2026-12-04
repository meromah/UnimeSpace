# Porting progress: React app → Nuxt app

Every user-facing feature of the original React app (`unimespace_reactjs_build`, branch
`cookie-feat`), so progress can be measured. Style details and mappings are in
[`react-style-port.md`](./react-style-port.md).

Legend for the **Vue today** column (the state before porting each item):
- **exists** — a Vue page/feature is there but in the old Nuxt UI style
- **partial** — some of the feature exists in Vue
- **missing** — no Vue counterpart yet

Tick `[x]` only when the item looks *and* behaves like the React version.

## Summary

| Area | Items | Done |
| --- | --- | --- |
| 1. App shell | 9 | 9 |
| 2. Home feed | 8 | 8 |
| 3. Auth | 6 | 6 |
| 4. Post page & comments | 12 | 12 |
| 5. Boards | 9 | 9 |
| 6. Descs (test categories) | 9 | 9 |
| 7. Creating posts & communities | 4 | 0 |
| 8. Creating & editing tests | 10 | 0 |
| 9. Taking tests | 9 | 0 |
| 10. Profiles | 8 | 0 |
| 11. Search & explore | 6 | 0 |
| 12. Static & help pages | 6 | 0 |
| 13. Playground | 1 | 0 |
| 14. Admin (`/system`) | 4 | 0 |
| 15. Shared modals & widgets | 8 | 7 |
| **Total** | **109** | **60** |

## Verification and open follow-ups

Sections 1–6 were checked against the production API on 2026-12-04, logged out and
logged in (details in [`react-style-port.md`](./react-style-port.md)).

- [ ] Test reporting a post, comment, board and desc (reports reach the moderators)
- [ ] Test block / unblock on a members page (needs a second member)
- [ ] Test comments on tests (`/descs/{desc}/tests/{test}/comments`)
- [ ] API: comment create returns 500 and doesn't update the counters ([`api-issues.md`](./api-issues.md))
- [ ] API: `DELETE /boards/{board}/banner` returns 500 ([`api-issues.md`](./api-issues.md))
- [ ] API: session cookie is `SameSite=Lax`, so logging in from localhost doesn't persist ([`api-issues.md`](./api-issues.md))
- [ ] Remove the three leftover test uploads listed in [`api-issues.md`](./api-issues.md)
- [ ] Delete the unused old components (`blog/*`, `test/TestCard`, `test/DescCard`, `test/TestCommentThread`, `PasswordInput`)

- [x] Feeds are paged instead of infinite scroll (branch `paged-feeds`): 20 per page, `?page=N` and `?sort=` in the URL, server-rendered, Previous / Next links (`rel="prev"`/`"next"`) — a deliberate deviation from React
- [x] Server render: independent API requests on a page run in parallel (`Promise.all`) — post/test page, board/desc page, members, sidebars, profile settings, test take/edit/results
- [ ] Smoke-test the pages above in the browser after the parallel-requests change (lint and typecheck pass; runtime not checked yet)
- [ ] Comment paging: `?cpage=N` over top-level comments, oldest first, post shown on every page, `?comment=ID` for one thread. API supports `page`/`limit` and a single-comment endpoint but returns no total (backend change needed for "Page N of M")
- [ ] SEO: `sitemap.xml` listing every board, desc, post and test (`@nuxtjs/sitemap`, needs an API way to list ids)

These aren't counted in the totals above.

## 1. App shell — `UserPage.jsx`, `UserSidebar.jsx`, `AsidePanel.jsx`

- [x] Three-column layout (12-col grid, right panel from `xl`) — Vue: exists
- [x] Left sidebar: logo, Create new, Joined Communities, Explore links, Resources, user card + menu, Login button — Vue: exists
- [x] Mobile header + slide-in drawer — Vue: exists
- [x] Dark Mode switch — Vue: exists
- [x] "Recent" communities (recorded when visiting a board/desc) — Vue: missing
- [x] Right panel: search box with Boards/Descs dropdown — Vue: partial
- [x] Right panel: Announcements card — Vue: exists
- [x] Right panel: Recommended Communities with Join/Joined — Vue: exists
- [x] Toast notifications in React style (`Toast.jsx`) — Vue: exists (Nuxt UI toasts; unported pages still use those)

## 2. Home feed — `Feeds.jsx`

- [x] Posts / Tests tabs, remembered in localStorage — Vue: exists
- [x] Sort menu: Latest / Oldest / Popular / Hot — Vue: partial (had Latest/Popular)
- [x] "What is on your mind?" box — Vue: exists
- [x] Announcements strip on mobile — Vue: missing
- [x] Post card (header, markdown preview + Read More, images, files, comments/like/share) — Vue: exists
- [x] Test card (questions, duration, submissions, Start Test) — Vue: exists
- [x] Infinite scroll + loading skeleton + empty state — Vue: exists
- [x] Card ⋮ menu: Edit / Delete — Vue: missing (Report is under 15)

## 3. Auth — `pages/main/Login.jsx`, `Register.jsx`, `ResetPassword.jsx`

- [x] Login page — Vue: exists
- [x] Register: email → OTP → details, username availability — Vue: exists
- [x] Reset password (`/reset-password`) — Vue: exists as `/forgot-password` (kept as an alias)
- [x] Success modal after login/register/reset (`SuccessModal.jsx`) — Vue: missing
- [x] Return to the last visited page after login (`sessionStorage last-visit`) — Vue: partial (done with `?redirect=`)
- [x] Log out — Vue: exists

## 4. Post / test page & comments — `Post.jsx`

- [x] Post page layout (header, content, images, files) — Vue: exists
- [x] Test detail page (same page with `itemType="test"`) — Vue: exists
- [x] Like, share, comment count actions (`PostActions.jsx`) — Vue: exists
- [x] Edit post in a modal (`EditPostModal.jsx`) — Vue: exists as a separate edit page
- [x] Delete post modal (`DeletePostModal.jsx`) — Vue: partial
- [x] Report post (`ReportModal.jsx`) — Vue: missing
- [x] Comment form with auto-resizing textarea — Vue: exists
- [x] Comment list with replies (threaded) — Vue: exists
- [x] Edit comment — Vue: partial
- [x] Delete comment modal — Vue: partial
- [x] Like comment — Vue: exists
- [x] Report comment — Vue: missing

## 5. Boards — `BoardPage.jsx`, `ExploreBoards.jsx`, `EditBoard.jsx`, `BoardMembers.jsx`

- [x] Board page header (banner, avatar, name, description, counts, Join) — Vue: exists
- [x] Board feed with sort + infinite scroll — Vue: exists
- [x] Inline "create post" on the board page — Vue: partial (separate page)
- [x] Board ⋮ menu: Edit / Delete / Members / Report — Vue: partial
- [x] Edit board (banner + avatar upload) — Vue: exists
- [x] Delete board modal — Vue: partial
- [x] Board members list with pagination — Vue: missing
- [x] Block / unblock member (`BlockUserModal.jsx`) — Vue: missing
- [x] All boards (`/b/all`) with sort, incl. "subscribed" — Vue: exists (`/boards`, `/boards/my`)

## 6. Descs (test categories) — `DescPage.jsx`, `ExploreDescs.jsx`, `EditDesc.jsx`, `DescMembers.jsx`

- [x] Desc page header — Vue: exists
- [x] Desc test list with sort + infinite scroll — Vue: exists
- [x] Inline "create test" entry on the desc page — Vue: partial — ported as a link to the create page; React's pop-up builder is section 8
- [x] Desc ⋮ menu: Edit / Delete / Members / Report — Vue: partial
- [x] Edit desc (banner + avatar) — Vue: exists
- [x] Delete desc modal — Vue: partial
- [x] Desc members list — Vue: missing
- [x] Block / unblock member — Vue: missing
- [x] All descs (`/d/all`) — Vue: exists (`/descs`, `/descs/my`)

## 7. Creating posts & communities — `CreateAction.jsx`

- [ ] Create community: choose Board or Desc, name availability check — Vue: partial (two separate pages)
- [ ] Create post: pick community (`CommunitySelection.jsx`), title, markdown body — Vue: exists
- [ ] Post Edit/Preview tabs ("Markdown supported") — Vue: partial
- [ ] Attach images/files to a post (`ImageUploadManager.jsx`) — Vue: partial

## 8. Creating & editing tests — `CreateTest.jsx` and `testMcqType/`, `testCodeType/`

- [ ] Test header: title, details, Initialize / Update / Cancel — Vue: exists
- [ ] Add MCQ question (single + multi select) — Vue: exists
- [ ] Edit MCQ question — Vue: exists
- [ ] Add code (DSA) question: signature, test cases, arguments — Vue: exists
- [ ] Edit code question — Vue: exists
- [ ] Question previews (`McqPreview`, `CodePreview`, `QuestionPreviewItem`, actions menu) — Vue: partial
- [ ] Create test from JSON (`CreateTestFromJson.jsx`) — Vue: missing
- [ ] Test drafts page (`/test/drafts`) — Vue: exists (`/descs/my`)
- [ ] Pick a draft to continue (`TestDraftsSection.jsx`) — Vue: partial
- [ ] Save / publish test — Vue: exists

## 9. Taking tests — `test/TestPage.jsx`

- [ ] Instructions screen (description, questions, duration, submissions, Start, Back) — Vue: partial
- [ ] Choose style: One by One / All in One — Vue: missing
- [ ] One-by-one runner with progress bar (`QuestionRunner.jsx`) — Vue: partial
- [ ] All-in-one view (`AllInOneTest.jsx`) — Vue: missing
- [ ] Code question editor + run (`RenderCodeQuestion.jsx`) — Vue: exists
- [ ] Review answers before submitting, then edit one (`ReviewAnswers`, `EditAnswer`) — Vue: partial
- [ ] Timer and leave-page warning — Vue: exists
- [ ] Results page: score, MCQ and code results (`TestResultPage`, `McqResult`, `CodeResult`) — Vue: exists
- [ ] "Back to top" button on results — Vue: missing

## 10. Profiles — `Profile.jsx`, `EditProfile.jsx`

- [ ] Profile header (banner, avatar, name, joined date) — Vue: partial
- [ ] Overview tab — Vue: missing
- [ ] Posts tab — Vue: missing
- [ ] Tests tab — Vue: missing
- [ ] Comments tab — Vue: missing
- [ ] Profile ⋮ menu: Edit profile / Report user — Vue: missing
- [ ] Edit profile: name, username availability, bio, birth date, sex, enrollment year — Vue: exists
- [ ] Avatar and banner upload — Vue: exists

## 11. Search & explore

- [ ] Search page (`/search?query=`) — Vue: missing
- [ ] Search results: Posts tab — Vue: missing
- [ ] Search results: Tests tab — Vue: missing
- [ ] Search results: Boards tab — Vue: partial (search on `/boards`)
- [ ] Search results: Descs tab — Vue: partial (search on `/descs`)
- [ ] Explore page (`/explore`) — Vue: missing

## 12. Static & help pages

- [ ] Terms (with privacy, cookie, trademark, liability anchors) — Vue: exists
- [ ] Contact form — Vue: exists
- [ ] FAQ (`/faq`, markdown answers) — Vue: missing
- [ ] About Us (`/about`) — Vue: missing
- [ ] Not-found page (`NotFound.jsx`) — Vue: exists (`error.vue`)
- [ ] Error display (`ErrorDisplay.jsx`) — Vue: exists

## 13. Playground

- [ ] Python Playground (`/playground`, runs code via the API) — Vue: missing

## 14. Admin (`/system`, privileged users only)

- [ ] Admin layout + sidebar + dashboard — Vue: missing
- [ ] Create test as admin — Vue: missing
- [ ] Generate tests from JSON (`GenerateFromJSON.jsx`) — Vue: missing
- [ ] Reports page: list reports, update status (`ReportedItemCard`, `UpdateReportModal`) — Vue: missing

## 15. Shared modals & widgets

- [x] Share modal (copy link, WhatsApp / Telegram / Facebook / X) — Vue: missing (feed copies the link)
- [x] Report modal (posts, tests, comments, users, communities) — Vue: missing
- [x] Image modal (full-screen gallery) — Vue: missing
- [x] Generic delete modal (`DeleteModal.jsx`) — Vue: missing (feed uses browser confirm)
- [x] Name availability input — Vue: exists
- [x] Image upload manager — Vue: exists
- [x] User avatar with fallback image — Vue: exists
- [ ] Login warning prompt (`LoginWarning.jsx`) — Vue: missing

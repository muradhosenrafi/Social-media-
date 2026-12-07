# Dating Dashboard — Folder Map

A quick guide to where each part of the Dating dashboard lives across **Frontend (`frontend/`)** and **Backend (`backend/`)**.

---

## Frontend (`frontend/`)

| What you want to edit | File / Folder |
| :--- | :--- |
| `/dating` Next.js App Router entry | `app/(main)/dating/page.js` |
| Shared desktop left sidebar delegation | `components/layout/LeftSidebar.js` → `features/dating/components/DatingSidebar.js` |
| Mobile horizontal tab row | `features/dating/components/MobileTabRow.js` |
| Tab names, event constants | `features/dating/constants/tabs.js` |
| All Bangla labels, placeholders, error messages | `features/dating/constants/labels.js` |
| Request & payment status badges/mappings | `features/dating/constants/status.js` |
| Post card layout | `features/dating/components/PostCard.js` |
| Post composer (avatar, text, mandatory payment ৳, image) | `features/dating/components/PostComposer.js` |
| Right-side status (`Request` / `Pending` / `১টি রিকোয়েস্ট` / `কনফার্মড`) | `features/dating/components/StatusChip.js` |
| Incoming `Accept` / `বাতিল` buttons on own post | `features/dating/components/RequestActions.js` |
| Post comments box | `features/dating/components/PostComments.js` |
| Payment history UI | `features/dating/components/PaymentList.js` |
| Loading skeletons & empty states | `features/dating/components/PostSkeleton.js`, `EmptyState.js` |
| Tab containers (state & orchestration) | `features/dating/containers/` (`DatingDashboardContainer`, `DatingFeedContainer`, `RequestsContainer`, `ConfirmedContainer`, `PaymentContainer`) |
| Optimistic request / accept-reject / feed / payments hooks | `features/dating/hooks/` (`useDatingPosts`, `useSendRequest`, `useRequestAction`, `useDatingPayments`, `useDatingNotifications`) |
| All `/api/dating/*` & image upload calls | `features/dating/services/datingApi.js` |
| Bangla digits, currency (`৳`), relative time, role helpers | `features/dating/utils/` (`format.js`, `role.js`) |
| Reusable UI primitives & dashboard wrapper | `shared/components/ui/` (`Button`, `Chip`, `Avatar`, `Modal`), `shared/layouts/` (`DashboardLayout`, `PageContainer`) |
| Next.js API proxy to Express backend | `app/api/dating/proxy.js`, `app/api/dating/[...path]/route.js` |

---

## Backend (`backend/`)

| What you want to edit | File |
| :--- | :--- |
| MongoDB schemas (`DatingPost`, `DatingRequest`) | `model/datingPostSchema.js`, `model/datingRequestSchema.js`, `model/index.js` |
| Auth + existing verification protection | `middlewars/requireVerifiedMember.js`, `middlewars/index.js` |
| Input validation & Bangla error messages | `validators/dating.validator.js`, `validators/index.js` |
| Business rules (shared feed, same-role/own-post/duplicate blocks, accept/reject, notifications, payments) | `services/dating.service.js`, `services/index.js` |
| HTTP request/response handlers | `controllers/dating.controller.js`, `controllers/index.js` |
| Route definitions (`/api/dating/*`) | `route/api/dating.routes.js`, mounted in `route/api/index.js` |
| Unit & validation tests | `test/dating.test.js` |

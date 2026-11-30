# EventLift — Project Documentation (v.108)

## 1. Project Overview
- **Name**: EventLift (Team-8 Sponsorship Platform)
- **Origin**: B.Tech Mini Project — Government Engineering College Idukki
- **Description**: A campus sponsorship, crowdfunding, and gig-execution platform connecting college clubs with corporate sponsors, local businesses, and alumni.
- **Tech Stack**:
  - **Frontend**: React, Vite, Tailwind CSS v4 (`@tailwindcss/postcss`), Lucide React Icons
  - **Backend**: Node.js, Express.js
  - **Database**: MongoDB / MongoDB Atlas (`dbName: "sponsorship-platform"` via Mongoose ODM)
  - **Payments**: Stripe Checkout (`stripe`) + Webhook handler (`POST /api/webhooks/stripe`) + Checkout Session status fallback
  - **Auth & Security**: JWT (`jsonwebtoken`), `bcryptjs`, SHA-256 OTP hashing, custom rate limiting
  - **Storage & Email**: Cloudinary (`cloudinary`, `multer`), Nodemailer (`nodemailer`)

---

## 2. Directory Structure

### Root
- `package.json`: Root scripts (`dev`, `backend`, `frontend`) using `concurrently`.
- `README.md`: Quick-start setup, environment configuration, and test credentials.
- `PROJECT_DOCUMENTATION.md`: Architecture, data models, security, and API reference.

### Frontend (`frontend/src/`)
- **`context/ThemeContext.jsx`**: `ThemeProvider` and `useTheme` hook managing `light` (Soft Daylight) and `dark` (Calm Dark) via `data-theme` and `localStorage` (`eventlift-theme`).
- **`constants/institutions.js`**: `STANDARD_INSTITUTIONS` list for standardized college/alumni matching.
- **`services/api/`**: Modular API client (`core.js`, `auth.js`, `events.js`, `gigs.js`, `transactions.js`, `users.js`, `admin.js`, `sponsorLinks.js`) using `VITE_API_URL` and automatic `401` token cleanup.
- **`components/`**:
  - **Public Pages**: `LandingPage.jsx`, `PublicEvents.jsx` (`/events`), `AboutPage.jsx` (`/about`), `TransparencyPromisePage.jsx` (`/transparency-promise`), `PublicProfile.jsx` (`/u/:username`), `SponsorLinkView.jsx` (`/s/:token`), `OfferScanPage.jsx` (`/o/:offerCode`), `EventCheckInPage.jsx` (`/checkin/:id`).
  - **Auth & Onboarding**: `Login.jsx`, `Register.jsx`, `VerifyOTP.jsx`, `SetUsername.jsx`.
  - **Shared Layout & UI**: `DashboardLayout.jsx`, `ThemeToggle.jsx`, `Profile.jsx`, `Settings.jsx`, `UserSearch.jsx`, `PaymentSuccess.jsx`, `PaymentCancel.jsx`.
  - **Role Dashboards & Workflows**:
    - Admin: `AdminDashboard.jsx`, `AdminPanel.jsx`, `AdminTransactions.jsx`
    - Club: `ClubDashboard.jsx`, `ClubEventList.jsx`, `ClubEventFeed.jsx`, `CreateEventModal.jsx`, `ClubTeam.jsx`, `GigOpportunities.jsx`, `ImpactDashboard.jsx`
    - Company / Alumni: `CompanyDashboard.jsx`, `CompanyEventFeed.jsx`, `CompanyEventManagement.jsx`, `CreateGigForm.jsx`, `AlumniDashboard.jsx`, `AlumniEventFeed.jsx`, `ClubDirectory.jsx`, `ClubPublicProfile.jsx`, `TransactionHistory.jsx`

### Backend (`backend/server/`)
- **`server.js`**: Express app setup, raw-body Stripe webhook mount before `express.json()`, CORS, and route registration.
- **`config/database.js`**: Connects Mongoose to `MONGODB_URI` with `dbName: "sponsorship-platform"`.
- **`models/`**: `User`, `PendingUser` (24h TTL + `otpAttempts`), `ClubProfile`, `CompanyProfile`, `AlumniProfile`, `Event` (`claimedFootfall`, `checkedFootfall`, `deliverables`, `impactSummary`), `Gig`, `Transaction` (unique `stripeSessionId`), `SponsorOffer` (`token`, `offerCode`, `shopPin`, `scanCount`, `redemptionCount`).
- **`controllers/`**: `authController.js`, `eventController.js`, `gigController.js`, `transactionController.js`, `webhookController.js`, `sponsorLinkController.js`, `adminController.js`, `userController.js`, `fileController.js`.
- **`middleware/`**: `authMiddleware.js` (`protect`, role/verification checks), `rateLimitMiddleware.js`.
- **`utils/`**: `generateToken.js`, `sendEmail.js` (`sendEmail` + non-blocking `notifyEmail`), `UserProfilesHandler.js`.
- **`tests/securityAndReliability.test.js`**: Automated Node test suite (`node --test`).
- **`seed_test_users.js`**: CLI script to seed verified test accounts into `sponsorship-platform`.

---

## 3. Core Features & Architecture

### A. Authentication, Verification & Onboarding
- **Registration & OTP**: Creates a `PendingUser` with hashed OTP (`otpAttempts` capped at 5, 24-hour TTL) and supports `POST /api/auth/resend-otp`.
- **Username Gate**: Users without a `username` are routed to `/set-username` on login.
- **Admin Verification**: New non-admin users receive `verificationStatus: 'pending'` and see a non-blocking status banner in `DashboardLayout` with rejection feedback (`rejectionReason`) and `POST /api/auth/reupload-document` for PDF re-submission.

### B. Stripe Payments, Webhooks & Fallback Verification
- **Checkout Initiation**:
  - Event sponsorships (`POST /api/events/:id/sponsor`), gig held payments (`POST /api/transactions/gig-checkout/:id`), and no-login sponsor links (`POST /api/sponsor-links/:token/checkout`) create an `initiated` `Transaction` before redirecting to Stripe Checkout.
- **Idempotent Fulfillment**:
  - `webhookController.js` exposes `fulfillSponsorshipSession`, `fulfillGigSession`, and `fulfillSponsorLinkSession`, each atomically claiming `Transaction` (`status: 'initiated'`) via `findOneAndUpdate` so duplicate deliveries cannot double-count `Event.raised` or `Gig.status`.
  - **Local / No-Webhook Fallback**: `GET /api/transactions/status/:sessionId` and `GET /api/sponsor-links/:token?session_id=...` retrieve the Checkout Session directly from Stripe if the transaction is still `initiated`/`unpaid` and run the same atomic fulfillment helpers when `session.payment_status === 'paid'`.

### C. Gig State Machine
- Enforces atomic transitions via `findOneAndUpdate`:
  `open -> assigned -> funded -> submitted -> approved -> paid`
- Clubs cannot submit work (`PUT /api/gigs/:id/submit-work`) until the company funds the held payment (`funded`).

### D. Campus Proof & Local Sponsor Workflows
- **Claimed vs. Checked Footfall & Deliverables**: Public student check-in (`/checkin/:id` -> `POST /api/events/:id/checkin`) increments `checkedFootfall` with visitor deduplication; clubs upload deliverable proofs (`PUT /api/events/:id/deliverables/:index`) and complete impact reports (`PUT /api/events/:id/complete`).
- **Offer QR & Shop PIN**: `/o/:offerCode` deduplicates scans (`POST /api/sponsor-links/offer/:offerCode/scan`) to 1 per `visitorId` and confirms shop redemptions (`POST /api/sponsor-links/offer/:offerCode/redeem`) using a 4-digit `shopPin`.
- **No-Login Sponsor Link**: `/s/:token` renders an English/Malayalam (`EN/ML`) summary with Claimed vs. Checked metrics and guest Stripe Checkout.

### E. Eye-Comfort Theme System
- Defined in `frontend/src/index.css` via CSS custom properties on `:root[data-theme="light"]` (**Soft Daylight**: warm off-white `#ECE9E1` cards on `#E4E0D6` canvas, `#171C19` text, `#2B5B84` accent) and `:root[data-theme="dark"]` (**Calm Dark**: `#181E23` cards on `#101417` canvas, `#E4E8EC` text, `#3A73A3` accent).

---

## 4. API Endpoints Summary

### Authentication (`/api/auth`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| POST | `/register` | Register user + send OTP | Public (Rate-limited) |
| POST | `/verify-otp` | Verify OTP & activate user | Public (Rate-limited) |
| POST | `/resend-otp` | Resend OTP for pending user | Public (Rate-limited) |
| POST | `/login` | Authenticate & return JWT | Public (Rate-limited) |
| POST | `/reupload-document` | Re-upload verification PDF | Private |

### Events (`/api/events`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| GET | `/` | List events (populated organizer) | Public |
| GET | `/:id` | Get single event details | Public |
| POST | `/` | Create event | Club Admin (Verified) |
| PUT | `/:id` | Update event | Organizer / Admin |
| DELETE | `/:id` | Delete event | Organizer / Admin |
| POST | `/:id/sponsor` | Start Stripe sponsorship checkout | Company / Alumni (Verified) |
| POST | `/:id/checkin` | Deduplicated QR student check-in | Public |
| PUT | `/:id/deliverables/:index` | Upload deliverable proof | Club Admin |
| PUT | `/:id/complete` | Mark event completed + impact | Club Admin |

### Transactions & Webhooks
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| GET | `/api/transactions` | User transaction history | Private |
| GET | `/api/transactions/status/:sessionId` | Poll status + Stripe fallback check | Private |
| POST | `/api/transactions/gig-checkout/:id` | Start Stripe checkout for gig | Company (Verified) |
| POST | `/api/transactions/gig-confirm` | Confirm gig payment by session | Private |
| POST | `/api/webhooks/stripe` | Stripe webhook (`express.raw`) | Stripe Signature |

### Sponsor Links & Offers (`/api/sponsor-links`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| POST | `/` | Create sponsor link & offer QR | Club Admin |
| GET | `/event/:eventId` | List sponsor links for event | Club Admin |
| GET | `/:token` | View sponsor link + optional session verify | Public (Token-scoped) |
| POST | `/:token/checkout` | Start guest Stripe Checkout | Public (Token-scoped) |
| POST | `/offer/:offerCode/scan` | Record unique offer scan | Public |
| POST | `/offer/:offerCode/redeem` | Confirm redemption with 4-digit PIN | Public (PIN-protected) |

### Files & Admin
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| GET | `/api/files/event/:id/poster` | Serve event poster | Public |
| GET | `/api/files/event/:id/brochure` | Serve event brochure | Public |
| GET | `/api/files/user/:id/document` | Serve verification document | Owner / Admin Only |
| GET | `/api/admin/users/pending` | List pending verification users | Admin Only |
| PUT | `/api/admin/verify/:userId` | Approve/reject user with reason | Admin Only |

---

## 5. Running, Testing & Building
- **Start both servers**: `npm run dev` (root)
- **Run backend security & reliability tests**: `npm test --prefix backend/server`
- **Build frontend**: `npm run build --prefix frontend`

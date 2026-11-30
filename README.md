# EventLift — Campus Sponsorship & Event Platform

EventLift connects college clubs with corporate sponsors, local businesses, and alumni through transparent fundraising, deliverable tracking, and escrow-protected gig workflows.

## Tech Stack
- **Frontend**: React, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express
- **Database**: MongoDB / MongoDB Atlas (Mongoose — database: `sponsorship-platform`)
- **Payments**: Stripe Checkout & Webhooks (with automatic Checkout Session fallback verification)
- **Storage & Email**: Cloudinary (posters, brochures, verification PDFs, proof media), Nodemailer (OTP & status notifications)

## Key Features
1. **Authentication & Verification**
   - Role-based accounts: `administrator`, `club-admin`, `company`, and `alumni-individual`.
   - Email OTP verification with 24-hour `PendingUser` TTL, resend OTP, and 5-attempt lockout.
   - Username onboarding (`/set-username`) and public profiles (`/u/:username`).
   - Non-blocking verification banner with rejection reason display and PDF re-upload.
2. **Public Discovery & Information Pages**
   - **Upcoming Events (`/events`)**: Lists current upcoming campus events with hosting college, hosting club, category filter, search, and funding progress; redirects to `/login` for full details and sponsoring.
   - **About Us (`/about`)**: Story of EventLift (B.Tech mini project at Government Engineering College Idukki) and the team.
   - **Transparency Promise (`/transparency-promise`)**: Overview of payment auditing, gig escrow, QR check-ins, and deliverable proof tracking.
3. **Sponsorships & Gig Escrow**
   - Stripe Checkout for direct event sponsorships and held gig payments (`open -> assigned -> funded -> submitted -> approved -> paid`).
   - Atomic `Transaction` deduplication (`stripeSessionId` unique index) and automatic Stripe session fallback on `/payment/success` so confirmations and event totals update even without a local Stripe CLI webhook listener.
4. **Campus Proof & Local Sponsor Tools**
   - **Claimed vs. Checked Metrics**: Student QR event check-in (`/checkin/:id`) and club deliverable proof uploads.
   - **Scan-to-Sale Offer Tracking (`/o/:offerCode`)**: 1-scan-per-device deduplication and 4-digit shop PIN redemption confirmation.
   - **No-Login Sponsor Link (`/s/:token`)**: Shareable English/Malayalam sponsor summary page with direct guest Stripe Checkout.
5. **Eye-Comfort UI**
   - **Soft Daylight** (warm off-white/stone) and **Calm Dark** theme switcher (`ThemeToggle`) persisted in `localStorage`, plus show/hide password toggles on auth forms.

## Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas URI (or local MongoDB instance)
- Stripe test keys, Cloudinary credentials, and SMTP credentials (e.g. Gmail App Password)

### 1. Install Dependencies
From the repository root:
```bash
npm install
npm install --prefix backend/server
npm install --prefix frontend
```

### 2. Configure Environment Variables
Create `backend/server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173

STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_... # Optional in local dev; fallback verification is active

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

> **MongoDB Atlas Note:** Ensure your current IP address is whitelisted under **MongoDB Atlas -> Security -> Network Access** before starting the backend.

### 3. (Optional) Seed Verified Test Accounts
```bash
node backend/server/seed_test_users.js
```
Creates verified sample accounts (all with password `Password@123`):
- **Admin**: `admin@eventlift.com`
- **Club Admin**: `club@eventlift.com`
- **Company**: `company@eventlift.com`
- **Alumni**: `alumni@eventlift.com`

### 4. Run the Application
From the root directory:
```bash
npm run dev
```
Or run separately:
```bash
npm run backend   # http://localhost:5000
npm run frontend  # http://localhost:5173
```

## Testing & Verification
- **Backend API & Security Tests**:
  ```bash
  npm test --prefix backend/server
  ```
- **Frontend Production Build**:
  ```bash
  npm run build --prefix frontend
  ```

# Frontend

React and Vite interface for the Roam vehicle rental API.

## Setup

Copy `.env.example` to `.env` if the backend is not at `http://localhost:3000`, then set `VITE_API_BASE_URL` to the backend origin. Run `npm install` and `npm run dev` from this directory.

## Pages and components

- `src/App.jsx`: public fleet, date search, customer booking history, and role-specific views.
- `src/pages/AuthPage.jsx`: customer signup and sign-in form.
- `src/services/api.js`: API helper and bearer-token handling.
- `src/components/ManageVehicles.jsx`: staff vehicle listing and image management.
- `src/components/ManageBookings.jsx`: staff booking review.
- `src/components/ManageRentals.jsx`: pickup and return forms.
- `src/components/ManagePayments.jsx`: demo ledger form and display.

The site clears its saved account/token at initial page load, then keeps the token for API calls during that page session. Signing out also clears it. Authorization is enforced by the backend; hiding a staff panel in the frontend is only a presentation choice.

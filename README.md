# Color Graphic — Desktop App

A real desktop application (Electron) for the Color Graphic studio, with a proper backend and
persistent local storage — not just a UI mockup.

## What's inside

- **Backend** (`server/`): Node + Express REST API. Data is stored in `data/db.json`
  (created automatically on first run) using lowdb, so everything survives restarts.
  Invoice attachments (PDF or image) are saved to `uploads/` and served back to the app.
- **Desktop shell** (`main.js`, `preload.js`): Electron opens a native window, starts the
  backend automatically, and loads the UI — no separate terminal window needed once packaged.
- **Frontend** (`renderer/`): plain HTML/CSS/JS calling the backend over `fetch`.

### Pages
- **Dashboard** — quick stats + feature shortcuts, with a small rotating 3D cube motif
- **Attendance** — mark staff Present / Leave / Absent per day, plus a **yearly attendance count**
  per staff member (pick a year, see total present days as a bar)
- **Income & expense** — log entries, see income/expense/net totals
- **Invoices** — invoice ID, client, date, amount, optional PDF/image attachment, running full
  total, and an **income vs. expense bar chart** at the bottom
- **Common settings** — company name, currency symbol, accent color

### Design touches
- A small CSS 3D rotating cube (CMYK-colored faces) on the dashboard header
- Feature cards tilt slightly on hover for depth
- 2D registration-mark rings behind the sidebar logo, echoing print-shop crop marks

## Run it (development)

```bash
npm install
npm start
```

This launches the Electron window with the backend running on `http://localhost:4321`.

You can also run just the backend (useful for testing the API on its own):

```bash
npm run server
```

## Build a real installer (.exe / .dmg / .AppImage)

This project is wired for `electron-builder`. On a machine with the target OS
(or with `electron-builder`'s cross-build setup):

```bash
npm run build
```

This produces an installer in `dist/`:
- Windows → NSIS `.exe` installer
- macOS → `.dmg`
- Linux → `.AppImage`

> Packaging a Windows/macOS installer generally needs to happen on (or be cross-built for)
> that OS. Run `npm run build` on your own machine after `npm install`.

## Data location

- Local dev: `./data/db.json` and `./uploads/`
- You can point the database elsewhere with the `CG_DATA_DIR` environment variable, and
  attachments elsewhere with `CG_UPLOAD_DIR`.

## API reference (backend)

| Method | Endpoint              | Purpose                          |
|--------|------------------------|-----------------------------------|
| GET    | /api/staff             | List staff                       |
| POST   | /api/staff             | Add staff `{ name }`             |
| DELETE | /api/staff/:id         | Remove staff                     |
| GET    | /api/attendance        | All attendance records           |
| POST   | /api/attendance        | Mark `{ date, staffId, status }` |
| GET    | /api/transactions      | List income/expense entries      |
| POST   | /api/transactions      | Add `{ type, category, amount, date, note }` |
| DELETE | /api/transactions/:id  | Remove entry                     |
| GET    | /api/invoices          | List invoices                    |
| POST   | /api/invoices          | Add invoice (multipart form: `invoiceId, client, date, amount, attachment?`) |
| DELETE | /api/invoices/:id      | Remove invoice + its attachment  |
| GET    | /api/settings          | Get settings                     |
| PUT    | /api/settings          | Update settings                  |

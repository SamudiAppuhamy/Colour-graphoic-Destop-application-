const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const db = require("./db");

const uploadDir = process.env.CG_UPLOAD_DIR || path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const safe = Date.now() + "-" + file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    cb(null, safe);
  },
});
const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 } });

function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/uploads", express.static(uploadDir));

  // ---------- Staff ----------
  app.get("/api/staff", (req, res) => res.json(db.get("staff").value()));

  app.post("/api/staff", (req, res) => {
    const name = (req.body.name || "").trim();
    if (!name) return res.status(400).json({ error: "Name is required." });
    const member = { id: Date.now(), name };
    db.get("staff").push(member).write();
    res.status(201).json(member);
  });

  app.delete("/api/staff/:id", (req, res) => {
    db.get("staff").remove({ id: Number(req.params.id) }).write();
    res.status(204).end();
  });

  // ---------- Attendance ----------
  app.get("/api/attendance", (req, res) => res.json(db.get("attendance").value()));

  app.post("/api/attendance", (req, res) => {
    const { date, staffId, status } = req.body;
    if (!date || !staffId || !status) return res.status(400).json({ error: "date, staffId and status are required." });
    const attendance = db.get("attendance");
    if (!attendance.has(date).value()) attendance.set(date, {}).write();
    attendance.set(`${date}.${staffId}`, status).write();
    res.json(db.get("attendance").value());
  });

  // ---------- Income & expense transactions ----------
  app.get("/api/transactions", (req, res) => res.json(db.get("transactions").value()));

  app.post("/api/transactions", (req, res) => {
    const { type, category, amount, date, note } = req.body;
    if (!type || !category || !amount || !date) {
      return res.status(400).json({ error: "type, category, amount and date are required." });
    }
    const entry = { id: Date.now(), type, category, amount: Number(amount), date, note: note || "" };
    db.get("transactions").unshift(entry).write();
    res.status(201).json(entry);
  });

  app.delete("/api/transactions/:id", (req, res) => {
    db.get("transactions").remove({ id: Number(req.params.id) }).write();
    res.status(204).end();
  });

  // ---------- Invoices (with optional PDF/image attachment) ----------
  app.get("/api/invoices", (req, res) => res.json(db.get("invoices").value()));

  app.post("/api/invoices", upload.single("attachment"), (req, res) => {
    const { invoiceId, client, date, amount } = req.body;
    if (!invoiceId || !amount || !date) {
      return res.status(400).json({ error: "invoiceId, amount and date are required." });
    }
    const file = req.file
      ? { name: req.file.originalname, url: `/uploads/${req.file.filename}`, mimetype: req.file.mimetype }
      : null;
    const invoice = {
      id: Date.now(),
      invoiceId,
      client: client || "Walk-in client",
      date,
      amount: Number(amount),
      file,
    };
    db.get("invoices").unshift(invoice).write();
    res.status(201).json(invoice);
  });

  app.delete("/api/invoices/:id", (req, res) => {
    const invoice = db.get("invoices").find({ id: Number(req.params.id) }).value();
    if (invoice && invoice.file) {
      const filePath = path.join(uploadDir, path.basename(invoice.file.url));
      fs.existsSync(filePath) && fs.unlinkSync(filePath);
    }
    db.get("invoices").remove({ id: Number(req.params.id) }).write();
    res.status(204).end();
  });

  // ---------- Settings ----------
  app.get("/api/settings", (req, res) => res.json(db.get("settings").value()));

  app.put("/api/settings", (req, res) => {
    db.set("settings", { ...db.get("settings").value(), ...req.body }).write();
    res.json(db.get("settings").value());
  });

  return app;
}

function startServer(port = 4321) {
  const app = createApp();
  return app.listen(port, () => console.log(`Color Graphic backend running on http://localhost:${port}`));
}

module.exports = { createApp, startServer };

// Allow `node server/index.js` to run standalone for testing without Electron.
if (require.main === module) {
  startServer(process.env.PORT || 4321);
}

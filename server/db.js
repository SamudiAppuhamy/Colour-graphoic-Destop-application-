const path = require("path");
const fs = require("fs");
const low = require("lowdb");
const FileSync = require("lowdb/adapters/FileSync");

// Store the JSON database next to the app so data survives restarts.
const dbDir = process.env.CG_DATA_DIR || path.join(__dirname, "..", "data");
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const dbFile = path.join(dbDir, "db.json");
const adapter = new FileSync(dbFile);
const db = low(adapter);

db.defaults({
  staff: [
    { id: 1, name: "Nadia Fernando" },
    { id: 2, name: "Ruwan Perera" },
  ],
  attendance: {}, // { "2026-07-10": { "1": "present", "2": "absent" } }
  transactions: [], // { id, type, category, amount, date, note }
  invoices: [], // { id, invoiceId, client, date, amount, file: {name, path, mimetype} | null }
  settings: { companyName: "Color Graphic", currency: "$", accent: "#00AEEF" },
}).write();

module.exports = db;

import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Store the database file in backend/data/
const dataDir = path.join(__dirname, "../../../data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const DB_PATH = path.join(dataDir, "streamify.db");

const db = new Database(DB_PATH);

// Performance & integrity settings
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

const initializeTables = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id                TEXT PRIMARY KEY,
      full_name         TEXT NOT NULL,
      email             TEXT UNIQUE NOT NULL,
      password          TEXT NOT NULL,
      bio               TEXT DEFAULT '',
      profile_pic       TEXT DEFAULT '',
      native_language   TEXT DEFAULT '',
      learning_language TEXT DEFAULT '',
      location          TEXT DEFAULT '',
      is_onboarded      INTEGER DEFAULT 0,
      created_at        TEXT DEFAULT (datetime('now')),
      updated_at        TEXT DEFAULT (datetime('now'))
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS friends (
      user_id   TEXT REFERENCES users(id) ON DELETE CASCADE,
      friend_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, friend_id)
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS friend_requests (
      id           TEXT PRIMARY KEY,
      sender_id    TEXT REFERENCES users(id) ON DELETE CASCADE,
      recipient_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      status       TEXT DEFAULT 'pending',
      created_at   TEXT DEFAULT (datetime('now')),
      updated_at   TEXT DEFAULT (datetime('now'))
    );
  `);

  console.log("✅ SQLite tables ready");
};

export const connectToDB = () => {
  try {
    initializeTables();
    console.log(`✅ SQLite connected  →  ${DB_PATH}`);
  } catch (error) {
    console.error("❌ SQLite init error:", error.message);
    process.exit(1);
  }
};

export default db;

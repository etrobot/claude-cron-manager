import sqlite3 from 'sqlite3';
import { mkdir } from 'fs/promises';
import { dirname } from 'path';
import { homedir } from 'os';
import { join } from 'path';
import { platform } from 'os';

// Match Tauri's app_data_dir behavior (com.franklin.claude-cron-manager)
let DATA_DIR;
if (platform() === 'darwin') {
  DATA_DIR = join(homedir(), 'Library', 'Application Support', 'com.franklin.claude-cron-manager');
} else if (platform() === 'win32') {
  DATA_DIR = join(homedir(), 'AppData', 'Roaming', 'claude-cron-manager');
} else {
  DATA_DIR = join(homedir(), '.local', 'share', 'claude-cron-manager');
}

const DB_PATH = join(DATA_DIR, 'claude-cron-manager.db');

let db = null;

export async function initDb() {
  await mkdir(DATA_DIR, { recursive: true });

  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        reject(err);
      } else {
        createTables().then(() => resolve(db)).catch(reject);
      }
    });
  });
}

async function createTables() {
  const tables = [
    `CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      cron_expression TEXT NOT NULL,
      command TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      is_enabled INTEGER NOT NULL DEFAULT 1,
      tags TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS job_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'running',
      exit_code INTEGER,
      output TEXT NOT NULL DEFAULT '',
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      finished_at TEXT,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_job_logs_job_id ON job_logs(job_id)`,
    `CREATE INDEX IF NOT EXISTS idx_job_logs_started_at ON job_logs(started_at DESC)`,
  ];

  for (const sql of tables) {
    await run(sql);
  }
}

export function getDb() {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
}

export function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

export function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

export function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

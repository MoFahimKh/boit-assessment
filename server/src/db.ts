import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const schemaPath = new URL("../schema.sql", import.meta.url);
const dbPath =
  process.env.DB_PATH ?? fileURLToPath(new URL("../data.db", import.meta.url));

export const db: Database.Database = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(readFileSync(schemaPath, "utf8"));

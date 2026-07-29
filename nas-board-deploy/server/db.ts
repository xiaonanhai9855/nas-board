import initSqlJs, { SqlJsStatic, Database as SqlJsDb } from 'sql.js'
import fs from 'node:fs'
import path from 'node:path'

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'nas-board.db')
const NOTES_DIR = path.join(path.dirname(DB_PATH), 'notes')

let db: SqlJsDb

export async function getDb(): Promise<SqlJsDb> {
  if (db) return db
  const SQL = await initSqlJs()
  const dir = path.dirname(DB_PATH)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  if (!fs.existsSync(NOTES_DIR)) fs.mkdirSync(NOTES_DIR, { recursive: true })
  if (fs.existsSync(DB_PATH)) {
    const buf = fs.readFileSync(DB_PATH)
    db = new SQL.Database(buf)
  } else {
    db = new SQL.Database()
  }
  initTables(db)
  return db
}

function initTables(d: SqlJsDb) {
  d.run(`CREATE TABLE IF NOT EXISTS groups (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))`)
  d.run(`CREATE TABLE IF NOT EXISTS bookmarks (id INTEGER PRIMARY KEY AUTOINCREMENT, group_id INTEGER NOT NULL, title TEXT NOT NULL, lan_url TEXT NOT NULL DEFAULT '', wan_url TEXT NOT NULL DEFAULT '', icon_url TEXT, description TEXT, sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE)`)
  d.run(`CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL DEFAULT '无标题', sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')))`)
  d.run(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '')`)
  save()
}

export function save() {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

export function notesDir(): string { return NOTES_DIR }

export function run(sql: string, params: unknown[] = []): number {
  db.run(sql, params)
  const r = db.exec('SELECT last_insert_rowid() as id')
  const id = (r[0]?.values?.[0]?.[0] as number) || 0
  save()
  return id
}

export function get<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T | undefined {
  const stmt = db.prepare(sql)
  if (params.length > 0) stmt.bind(params)
  if (stmt.step()) {
    const cols = stmt.getColumnNames()
    const vals = stmt.get()
    stmt.free()
    const row: Record<string, unknown> = {}
    cols.forEach((c: string, i: number) => row[c] = vals[i])
    return row as T
  }
  stmt.free()
  return undefined
}

export function all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T[] {
  const stmt = db.prepare(sql)
  if (params.length > 0) stmt.bind(params)
  const results: T[] = []
  const cols = stmt.getColumnNames()
  while (stmt.step()) {
    const vals = stmt.get()
    const row: Record<string, unknown> = {}
    cols.forEach((c: string, i: number) => row[c] = vals[i])
    results.push(row as T)
  }
  stmt.free()
  return results
}

export function readNoteFile(id: number): string {
  const filePath = path.join(NOTES_DIR, `${id}.md`)
  if (!fs.existsSync(filePath)) return ''
  return fs.readFileSync(filePath, 'utf-8')
}

export function writeNoteFile(id: number, content: string): void {
  const filePath = path.join(NOTES_DIR, `${id}.md`)
  fs.writeFileSync(filePath, content, 'utf-8')
}

export function deleteNoteFile(id: number): void {
  const filePath = path.join(NOTES_DIR, `${id}.md`)
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
}


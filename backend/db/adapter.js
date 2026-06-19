// ────────────────────────────────────────────────────────
// Thin synchronous SQLite adapter using node:sqlite (built-in Node 22+)
// API mirrors better-sqlite3 so routes stay unchanged.
// ────────────────────────────────────────────────────────
const { DatabaseSync } = require('node:sqlite');

class DB {
  constructor(filepath) {
    this.db = new DatabaseSync(filepath);
    this.db.exec('PRAGMA foreign_keys = ON;');
  }

  exec(sql) { this.db.exec(sql); return this; }
  pragma()  { /* no-op: handled inline */ }

  prepare(sql) {
    const stmt = this.db.prepare(sql);
    return {
      run:  (...args) => stmt.run(...this._flatten(args)),
      get:  (...args) => stmt.get(...this._flatten(args)) || null,
      all:  (...args) => stmt.all(...this._flatten(args)),
    };
  }

  // Accept either spread args or a single array
  _flatten(args) {
    if (args.length === 1 && Array.isArray(args[0])) return args[0];
    return args;
  }

  close() { this.db.close(); }
}

module.exports = DB;

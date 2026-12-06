let db = null;
let SQL = null;

export async function initDb(onProgress = () => {}) {
  if (!window.initSqlJs) {
    throw new Error("sql.js yüklenemedi. vendor/sql.js/sql-wasm.js dosyasını kontrol edin.");
  }

  onProgress(0.04, "sql.js hazırlanıyor…");
  SQL = await window.initSqlJs({
    locateFile: (file) => new URL(`../vendor/sql.js/${file}`, import.meta.url).href,
  });

  onProgress(0.2, "veritabanı indiriliyor…");
  const url = new URL("../data/iumat-public.sqlite", import.meta.url);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Veritabanı yüklenemedi (HTTP ${response.status}).`);
  }

  const total = Number(response.headers.get("content-length")) || 0;
  let bytes;
  if (response.body && response.body.getReader) {
    const reader = response.body.getReader();
    const chunks = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      if (total) {
        onProgress(0.2 + (loaded / total) * 0.65, `veritabanı indiriliyor… ${Math.round((loaded / total) * 100)}%`);
      }
    }
    bytes = new Uint8Array(loaded);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
  } else {
    bytes = new Uint8Array(await response.arrayBuffer());
  }

  onProgress(0.88, "veritabanı açılıyor…");
  db = new SQL.Database(bytes);
  db.run("PRAGMA query_only = ON;");
  onProgress(1, "hazır");
  return { size: bytes.byteLength };
}

export function getDb() {
  if (!db) throw new Error("Veritabanı henüz hazır değil.");
  return db;
}

export function all(sql, params = []) {
  const stmt = getDb().prepare(sql);
  try {
    if (params.length) stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    return rows;
  } finally {
    stmt.free();
  }
}

export function one(sql, params = []) {
  return all(sql, params)[0] ?? null;
}

export function scalar(sql, params = []) {
  const row = one(sql, params);
  if (!row) return null;
  return Object.values(row)[0];
}

export function exec(sql) {
  return getDb().exec(sql);
}

export function qid(name) {
  return '"' + String(name).replaceAll('"', '""') + '"';
}

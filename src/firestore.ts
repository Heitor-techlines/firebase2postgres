// @worldlinesllc/firebase2postgres - Firestore above Postgres

type WhereClause = { field: string; op: string; value: any };
type OrderClause = { field: string; dir: "asc" | "desc" };

const POSTGRES_URL = process.env.DATABASE_URL || "";

async function queryPostgres(sql: string, params: any[] = []) {
  const res = await fetch(`${POSTGRES_URL}/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sql, params }),
  });
  if (!res.ok) throw new Error("Postgres query falhou");
  return res.json();
}

export function collection(db: any, path: string) {
  return { __type: "collection", path, db };
}

export function doc(db: any, collectionPath: string, docId?: string) {
  const id = docId || Math.random().toString(36).slice(2) + Date.now().toString(36);
  return { __type: "doc", path: `${collectionPath}/${id}`, id, db };
}

export function where(field: string, op: string, value: any): WhereClause {
  return { field, op, value };
}

export function orderBy(field: string, dir: "asc" | "desc" = "asc"): OrderClause {
  return { field, dir };
}

export function limit(n: number) {
  return { __type: "limit", n };
}

export function query(colRef: any, ...clauses: any[]) {
  return { __type: "query", colRef, clauses };
}

export async function getDocs(q: any) {
  const colPath = q.colRef?.path || q.path;
  const table = colPath.split("/")[0];

  let sql = `SELECT * FROM "${table}"`;
  const params: any[] = [];
  const wheres: WhereClause[] = [];
  let order: OrderClause | null = null;
  let limitN: number | null = null;

  for (const c of q.clauses || []) {
    if (c?.field) wheres.push(c);
    if (c?.dir) order = c;
    if (c?.__type === "limit") limitN = c.n;
  }

  if (wheres.length > 0) {
    const parts = wheres.map((w, i) => {
      params.push(w.value);
      const opMap: Record<string, string> = {
        "==": "=",
        "!=": "!=",
        ">": ">",
        ">=": ">=",
        "<": "<",
        "<=": "<=",
      };
      return `"${w.field}" ${opMap[w.op] || "="} $${i + 1}`;
    });
    sql += ` WHERE ${parts.join(" AND ")}`;
  }

  if (order) sql += ` ORDER BY "${order.field}" ${order.dir.toUpperCase()}`;
  if (limitN) sql += ` LIMIT ${limitN}`;

  const rows = await queryPostgres(sql, params);
  return {
    docs: (rows || []).map((row: any) => ({
      id: row.id,
      data: () => row,
      exists: () => true,
    })),
    empty: !rows || rows.length === 0,
  };
}

export async function getDoc(docRef: any) {
  const [table, id] = docRef.path.split("/");
  const rows = await queryPostgres(`SELECT * FROM "${table}" WHERE id = $1 LIMIT 1`, [id]);
  const row = rows?.[0];
  return {
    id,
    exists: () => !!row,
    data: () => row || null,
  };
}

export async function addDoc(colRef: any, data: any) {
  const table = colRef.path.split("/")[0];
  const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const full = { ...data, id, created_at: data.created_at || new Date().toISOString() };
  const keys = Object.keys(full);
  const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
  await queryPostgres(
    `INSERT INTO "${table}" (${keys.map((k) => `"${k}"`).join(", ")}) VALUES (${placeholders})`,
    keys.map((k) => full[k])
  );
  return { id, path: `${table}/${id}` };
}

export async function setDoc(docRef: any, data: any) {
  const [table, id] = docRef.path.split("/");
  const full = { ...data, id };
  const keys = Object.keys(full);
  const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
  const updates = keys.map((k) => `"${k}" = EXCLUDED."${k}"`).join(", ");
  await queryPostgres(
    `INSERT INTO "${table}" (${keys.map((k) => `"${k}"`).join(", ")}) VALUES (${placeholders}) ON CONFLICT (id) DO UPDATE SET ${updates}`,
    keys.map((k) => full[k])
  );
}

export async function updateDoc(docRef: any, data: any) {
  const [table, id] = docRef.path.split("/");
  const keys = Object.keys(data);
  const sets = keys.map((k, i) => `"${k}" = $${i + 2}`).join(", ");
  await queryPostgres(`UPDATE "${table}" SET ${sets} WHERE id = $1`, [id, ...keys.map((k) => data[k])]);
}

export async function deleteDoc(docRef: any) {
  const [table, id] = docRef.path.split("/");
  await queryPostgres(`DELETE FROM "${table}" WHERE id = $1`, [id]);
}

export function onSnapshot(q: any, callback: (snap: any) => void) {
  let stopped = false;
  const poll = async () => {
    if (stopped) return;
    try {
      const snap = await getDocs(q);
      callback(snap);
    } catch {}
    if (!stopped) setTimeout(poll, 2000);
  };
  poll();
  return () => {
    stopped = true;
  };
}

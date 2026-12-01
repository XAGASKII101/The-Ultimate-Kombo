import { firebaseConfig } from "./firebase";

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;

export type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

export interface FirestoreDocument {
  name: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

export function encodeFirestoreValue(val: unknown): FirestoreValue | undefined {
  if (val === undefined) return undefined;
  if (val === null) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    if (Number.isInteger(val)) {
      return { integerValue: String(val) };
    }
    return { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    const values = val
      .map((item) => encodeFirestoreValue(item))
      .filter((v): v is FirestoreValue => v !== undefined);
    return { arrayValue: { values } };
  }
  if (typeof val === "object") {
    return { mapValue: { fields: encodeFirestoreFields(val as Record<string, unknown>) } };
  }
  return { stringValue: String(val) };
}

export function encodeFirestoreFields(
  obj: Record<string, unknown>
): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [key, value] of Object.entries(obj)) {
    const encoded = encodeFirestoreValue(value);
    if (encoded !== undefined) {
      fields[key] = encoded;
    }
  }
  return fields;
}

export function decodeFirestoreValue(val: FirestoreValue): unknown {
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return val.doubleValue;
  if ("stringValue" in val) return val.stringValue;
  if ("timestampValue" in val) return val.timestampValue;
  if ("arrayValue" in val) {
    return (val.arrayValue.values || []).map((item) => decodeFirestoreValue(item));
  }
  if ("mapValue" in val) {
    return decodeFirestoreFields(val.mapValue.fields || {});
  }
  return null;
}

export function decodeFirestoreFields<T extends Record<string, unknown>>(
  fields: Record<string, FirestoreValue> = {}
): T {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(fields)) {
    out[key] = decodeFirestoreValue(val);
  }
  return out as T;
}

function docIdFromName(name: string): string {
  const parts = name.split("/");
  return parts[parts.length - 1] || "";
}

function buildHeaders(idToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (idToken) {
    headers.Authorization = `Bearer ${idToken}`;
  }
  return headers;
}

function firestoreUrl(pathSegment: string, query?: string): string {
  const sep = query ? `&` : "";
  const qs = query ? `?${query}${sep}key=${encodeURIComponent(firebaseConfig.apiKey)}` : `?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  return `${FIRESTORE_BASE}/${pathSegment}${qs}`;
}

export async function listCollection<T extends Record<string, unknown>>(
  collection: string,
  idToken?: string
): Promise<T[]> {
  const res = await fetch(firestoreUrl(collection, "pageSize=300"), {
    method: "GET",
    headers: buildHeaders(idToken),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) {
    if (res.status === 404) return [];
    const errText = await res.text();
    throw new Error(`Firestore list(${collection}) failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { documents?: FirestoreDocument[] };
  return (data.documents || []).map((doc) => {
    const parsed = decodeFirestoreFields<T>(doc.fields || {});
    return {
      id: docIdFromName(doc.name),
      ...parsed,
    };
  });
}

export async function getDocument<T extends Record<string, unknown>>(
  collection: string,
  docId: string,
  idToken?: string
): Promise<T | null> {
  const res = await fetch(firestoreUrl(`${collection}/${encodeURIComponent(docId)}`), {
    method: "GET",
    headers: buildHeaders(idToken),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore get(${collection}/${docId}) failed (${res.status}): ${errText}`);
  }

  const doc = (await res.json()) as FirestoreDocument;
  return {
    id: docIdFromName(doc.name),
    ...decodeFirestoreFields<T>(doc.fields || {}),
  };
}

export async function setDocument(
  collection: string,
  docId: string,
  data: Record<string, unknown>,
  idToken?: string
): Promise<void> {
  const fields = encodeFirestoreFields(data);
  const res = await fetch(firestoreUrl(`${collection}/${encodeURIComponent(docId)}`), {
    method: "PATCH",
    headers: buildHeaders(idToken),
    body: JSON.stringify({ fields }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `Permission denied (${res.status}): Sign in as an authorized Firebase admin or check your Firestore rules.`
      );
    }
    throw new Error(`Firestore write(${collection}/${docId}) failed (${res.status}): ${errText}`);
  }
}

export async function deleteDocument(
  collection: string,
  docId: string,
  idToken?: string
): Promise<void> {
  const res = await fetch(firestoreUrl(`${collection}/${encodeURIComponent(docId)}`), {
    method: "DELETE",
    headers: buildHeaders(idToken),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });

  if (res.status === 404) return;
  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `Permission denied (${res.status}): Sign in as an authorized Firebase admin or check your Firestore rules.`
      );
    }
    throw new Error(`Firestore delete(${collection}/${docId}) failed (${res.status}): ${errText}`);
  }
}

export function extractBearerToken(request: Request): string | undefined {
  const authHeader = request.headers.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    return token || undefined;
  }
  return undefined;
}

/**
 * Verifies a Firebase Auth ID token using Firebase Identity Toolkit REST API.
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ localId: string; email?: string } | null> {
  if (!idToken) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) return null;
    return { localId: user.localId, email: user.email };
  } catch {
    return null;
  }
}

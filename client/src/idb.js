// Minimal IndexedDB wrapper for offline snapshot + queued reviews.
const DB_NAME = 'studyflash';
const DB_VERSION = 1;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('snapshot')) db.createObjectStore('snapshot');
      if (!db.objectStoreNames.contains('pendingReviews'))
        db.createObjectStore('pendingReviews', { keyPath: 'key', autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(store, mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const result = fn(s);
    t.oncomplete = () => resolve(result?.result !== undefined ? result.result : result);
    t.onerror = () => reject(t.error);
  });
}

export async function saveSnapshot(snapshot) {
  return tx('snapshot', 'readwrite', (s) => s.put(snapshot, 'latest'));
}

export async function loadSnapshot() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction('snapshot').objectStore('snapshot').get('latest');
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function queueReview(review) {
  return tx('pendingReviews', 'readwrite', (s) => s.add(review));
}

export async function getPendingReviews() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction('pendingReviews').objectStore('pendingReviews').getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function clearPendingReviews() {
  return tx('pendingReviews', 'readwrite', (s) => s.clear());
}

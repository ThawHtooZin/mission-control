const IDB_NAME = 'mission-control-mission-db'
const IDB_STORE = 'blobs'
const IDB_KEY = 'sqlite'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore(IDB_STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'))
  })
}

export async function idbGetMissionSqlite(): Promise<Uint8Array | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly')
    const get = tx.objectStore(IDB_STORE).get(IDB_KEY)
    get.onsuccess = () => {
      const v = get.result
      db.close()
      if (v instanceof Uint8Array) resolve(v)
      else if (v instanceof ArrayBuffer) resolve(new Uint8Array(v))
      else resolve(null)
    }
    get.onerror = () => {
      db.close()
      reject(get.error ?? new Error('IndexedDB read failed'))
    }
  })
}

export async function idbSetMissionSqlite(data: Uint8Array): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite')
    tx.objectStore(IDB_STORE).put(data, IDB_KEY)
    tx.oncomplete = () => {
      db.close()
      resolve()
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error ?? new Error('IndexedDB write failed'))
    }
  })
}

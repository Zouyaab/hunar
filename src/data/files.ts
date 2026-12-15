/**
 * FILE STORAGE: work samples are too big for localStorage, so they live in IndexedDB, keyed by work id.
 * A real backend would replace these four functions with uploads to a file store.
 */
const STORE = 'files'

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('hunar.files', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode)
      const request = action(transaction.objectStore(STORE))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onerror = transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

export const putFile = (id: string, file: Blob) => run('readwrite', (store) => store.put(file, id))
export const getFile = (id: string) => run<Blob | undefined>('readonly', (store) => store.get(id))
export const deleteFile = (id: string) => run('readwrite', (store) => store.delete(id))
export const clearFiles = () => run('readwrite', (store) => store.clear())

let connection;

function openJournal() {
  if (!connection) {
    connection = new Promise((resolve, reject) => {
      const request = indexedDB.open('the-silver-grove-journal', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('entries', {keyPath: 'key'});
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(error => {
      connection = undefined;
      throw error;
    });
  }
  return connection;
}

export async function listEntries() {
  const database = await openJournal();
  return new Promise((resolve, reject) => {
    const request = database.transaction('entries').objectStore('entries').getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function storeEntry(entry) {
  const database = await openJournal();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('entries', 'readwrite');
    const store = transaction.objectStore('entries');
    if (entry.note.trim() || entry.bookmarked || entry.photo) {
      store.put(entry);
    } else {
      store.delete(entry.key);
    }
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
  });
}

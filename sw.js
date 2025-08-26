const CACHE_NAME = 'tracker-promotrices-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/css/styles.css',
  '/js/app.js',
  '/js/storage.js',
  '/js/offline.js',
  '/js/charts.js',
  '/manifest.json',
  'https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css',
  'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

// Installation du Service Worker
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Cache ouvert');
        return cache.addAll(urlsToCache);
      })
      .catch(error => {
        console.log('Erreur lors de la mise en cache:', error);
        // Continue même si certaines ressources ne peuvent pas être mises en cache
        return caches.open(CACHE_NAME)
          .then(cache => {
            const cachePromises = urlsToCache.map(url => {
              return cache.add(url).catch(error => {
                console.log('Impossible de mettre en cache:', url, error);
              });
            });
            return Promise.all(cachePromises);
          });
      })
  );
});

// Activation du Service Worker
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Suppression de l\'ancien cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Interception des requêtes
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Retourner la ressource du cache si elle existe
        if (response) {
          return response;
        }

        // Sinon, essayer de récupérer depuis le réseau
        return fetch(event.request).then(response => {
          // Vérifier si la réponse est valide
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // Cloner la réponse
          const responseToCache = response.clone();

          caches.open(CACHE_NAME)
            .then(cache => {
              cache.put(event.request, responseToCache);
            });

          return response;
        }).catch(() => {
          // Si hors ligne et pas dans le cache, retourner une page d'erreur basique
          if (event.request.destination === 'document') {
            return new Response(`
              <!DOCTYPE html>
              <html>
                <head>
                  <title>Hors ligne - Tracker Promotrices</title>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                </head>
                <body style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
                  <h1>Application hors ligne</h1>
                  <p>Vous êtes actuellement hors ligne. L'application fonctionne en mode local.</p>
                  <button onclick="window.location.reload()">Réessayer</button>
                </body>
              </html>
            `, {
              headers: { 'Content-Type': 'text/html' }
            });
          }
        });
      })
  );
});

// Synchronisation en arrière-plan
self.addEventListener('sync', event => {
  if (event.tag === 'background-sync') {
    event.waitUntil(syncData());
  }
});

async function syncData() {
  try {
    // Ici on pourrait synchroniser les données avec un serveur
    console.log('Synchronisation des données en arrière-plan');
    
    // Pour l'instant, on ne fait que logger
    // Dans une version future, on pourrait envoyer les données vers un serveur
    const entries = JSON.parse(localStorage.getItem('promotriceEntries') || '[]');
    console.log('Données à synchroniser:', entries.length, 'entrées');
    
    return Promise.resolve();
  } catch (error) {
    console.error('Erreur lors de la synchronisation:', error);
    return Promise.reject(error);
  }
}


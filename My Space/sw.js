var CACHE = 'myspace-v2';
var FILES = [
  '/',
  '/index.html',
  '/manifest.json',
  '/css/base.css',
  '/css/components.css',
  '/css/auth.css',
  '/css/shell.css',
  '/css/pages.css',
  '/js/alarm_sound.js',
  '/js/state.js',
  '/js/auth.js',
  '/js/app.js',
  '/js/timetable.js',
  '/js/tasks.js',
  '/js/alarms.js',
  '/js/calendar.js',
  '/js/notes.js',
  '/js/countdown.js'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){ return c.addAll(FILES); })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function(e){
  e.respondWith(
    caches.match(e.request).then(function(r){
      return r || fetch(e.request).catch(function(){
        return caches.match('/index.html');
      });
    })
  );
});
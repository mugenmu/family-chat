importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey:            "AIzaSyA6Lb6E1SjYp23Jmcz12b-uR-TkWmBJMbE",
  authDomain:        "family-chat-lipkins.firebaseapp.com",
  databaseURL:       "https://family-chat-lipkins-default-rtdb.europe-west1.firebasedatabase.app",
  projectId:         "family-chat-lipkins",
  storageBucket:     "family-chat-lipkins.firebasestorage.app",
  messagingSenderId: "364442135293",
  appId:             "1:3644442135293:web:cce6237874d90009176c94"
});

const messaging = firebase.messaging();

// Фоновые уведомления (когда вкладка закрыта или свёрнута)
messaging.onBackgroundMessage(payload => {
  const { title, body } = payload.notification;
  self.registration.showNotification(title, {
    body,
    icon: 'https://em-content.zobj.net/source/google/387/speech-balloon_1f4ac.png',
    badge: 'https://em-content.zobj.net/source/google/387/speech-balloon_1f4ac.png',
    vibrate: [200, 100, 200],
    tag: 'family-chat',
    renotify: true,
  });
});

// Клик по уведомлению — открыть/сфокусировать вкладку
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      return clients.openWindow('/');
    })
  );
});

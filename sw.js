const CACHE_NAME = 'forest-pomodoro-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/styles.css',
  '/manifest.json',
  '/src/main.js',
  '/src/modules/timer.js',
  '/src/modules/timer.worker.js',
  '/src/modules/tasks.js',
  '/src/modules/tree.js',
  '/src/modules/stats.js',
  '/src/modules/sound.js',
  '/src/modules/notification.js',
  '/src/utils/storage.js',
  '/src/utils/helpers.js'
];

// 安装时缓存静态资源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// 激活时清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// 拦截请求并提供缓存
self.addEventListener('fetch', (event) => {
  const { request } = event;
  
  // 跳过非 GET 请求
  if (request.method !== 'GET') {
    return;
  }
  
  // 跳过 Chrome 扩展请求
  if (request.url.startsWith('chrome-extension://')) {
    return;
  }
  
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      // 返回缓存或发起网络请求
      if (cachedResponse) {
        // 后台更新缓存
        fetch(request).then((response) => {
          if (response.ok) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, response.clone());
            });
          }
        }).catch(() => {});
        return cachedResponse;
      }
      
      return fetch(request).then((response) => {
        if (!response || !response.ok) {
          return response;
        }
        
        // 缓存新资源
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(request, responseToCache);
        });
        
        return response;
      });
    }).catch(() => {
      // 离线时返回默认页面
      if (request.mode === 'navigate') {
        return caches.match('/index.html');
      }
    })
  );
});

// 处理后台计时消息
self.addEventListener('message', (event) => {
  if (event.data.type === 'TIMER_COMPLETE') {
    self.registration.showNotification('Forest 番茄时钟', {
      body: event.data.message || '专注时间结束！你的树苗已长成大树 🌳',
      icon: '/assets/icons/icon-192x192.png',
      badge: '/assets/icons/icon-72x72.png',
      tag: 'timer-complete',
      requireInteraction: true,
      actions: [
        { action: 'start', title: '开始新专注' },
        { action: 'close', title: '关闭' }
      ]
    });
  }
});

// 处理通知点击
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  if (event.action === 'start') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

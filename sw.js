/**
 * 『어사출두 - 제1장 진안고원』 정식 배포용 Network-First PWA 서비스워커 (v1.0.0)
 * - 항상 최신 네트워크 응답을 우선 반환하여 배포 직후 구버전 캐시 잔류를 방지합니다.
 * - Supabase API 및 QR 생성 등 외부 API 통신은 서비스워커 캐시를 거치지 않고 네트워크로 직통 통과시킵니다.
 * - 오프라인 상태일 때만 프리캐시/캐시된 정적 에셋으로 안전하게 폴백합니다.
 */

const CACHE_NAME = "eosa-chuldu-v1.2.0";

const STATIC_PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css?v=1.2.0",
  "./assets/icons/mapae-icon.svg",
  "./assets/soldiers/elite_soldiers_sheet.webp",
  "./js/main.js",
  "./js/config/heroConfig.js",
  "./js/config/gameData.js",
  "./js/config/supabaseConfig.js",
  "./js/utils/spriteExtractor.js",
  "./js/utils/syncGuard.js",
  "./js/entities/Hero.js",
  "./js/entities/Monster.js",
  "./js/systems/CombatSystem.js",
  "./js/systems/GuardianSystem.js",
  "./js/systems/WorldRenderer.js",
  "./js/systems/EquipmentSystem.js",
  "./js/systems/OfflineSystem.js",
  "./js/systems/AudioSystem.js",
  "./js/systems/OpeningSceneSystem.js",
  "./js/systems/BattleCinemaSystem.js",
  "./js/systems/QuestAndNpcSystem.js",
  "./js/systems/LightingSystem.js",
  "./js/systems/CloudRankingSystem.js",
  "./js/systems/PwaAndShareSystem.js",
  "./js/systems/TowerAndEventSystem.js",
  "./js/systems/UiSystem.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_PRECACHE_ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const rawUrl = req.url || "";

  // 최상단 예외 가드: 비-GET 요청 및 Supabase / REST / QR 외부 API 통신은 캐시 없이 즉시 네트워크 직통
  if (
    req.method !== "GET" ||
    rawUrl.includes("supabase.co") ||
    rawUrl.includes("/rest/v1/") ||
    rawUrl.includes("api.qrserver.com")
  ) {
    return;
  }

  const url = new URL(rawUrl);
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200 && networkRes.type === "basic") {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() =>
        caches.match(req).then((cachedRes) => cachedRes || caches.match("./index.html"))
      )
  );
});

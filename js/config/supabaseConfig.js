/**
 * Supabase 클라우드 세이브 & 전국 서열 보드 연동 설정
 * - Supabase Dashboard -> Project Settings -> Data API (Project URL)
 * - Supabase Dashboard -> Project Settings -> API Keys (anon / publishable public key)
 * - url 또는 anonKey가 비어 있으면 에러 없이 자동으로 로컬 순찰 모드로 동작합니다.
 */
export const SUPABASE_CONFIG = {
  url: "https://jlxsngavjjsflsmuzryk.supabase.co",     // Project Settings -> Data API -> Project URL (예: "https://xxxx.supabase.co")
  anonKey: "sb_publishable_ngK_Vk-kiXooV5eCx5HPwQ_0Ftj6UcK", // Project Settings -> API Keys -> anon public key
  syncIntervalMs: 60000
};

export const JINAN_REGIONS = [
  "진안읍", "용담면", "안천면", "동향면", "상전면", "백운면",
  "성수면", "마령면", "부귀면", "정천면", "주천면", "팔도 파견단(타지역)"
];

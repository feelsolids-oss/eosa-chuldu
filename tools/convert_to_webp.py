#!/usr/bin/env python3
"""
『어사출두 - 제1장 진안고원』 원본 보존형 .webp 경량 이미지 일괄 변환 스크립트
- 시트 이미지 4장(hero_sheet, REF4FA0001, 4xjpgx7e9e08, monster_sheet_3) 및 opening_title_bg 원본(.jpg/.png)은
  폴백 안전성을 위해 절대 삭제하지 않고 그대로 유지합니다.
- 동일 폴더에 품질 85(quality=85, method=6)의 경량 .webp 파일을 생성/최적화합니다.
"""

import os
import sys

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

TARGET_EXTS = {".jpg", ".jpeg", ".png"}


def convert_all(quality=85):
    try:
        from PIL import Image
    except ImportError:
        print("[INFO] Pillow(PIL) 패키지가 현재 Python 환경에 설치되어 있지 않습니다.")
        print("       배포 전 `pip install Pillow` 후 `python tools/convert_to_webp.py`를 실행하면 즉시 변환됩니다.")
        return 0

    converted = 0
    saved_bytes = 0

    scan_dirs = [
        PROJECT_ROOT,
        os.path.join(PROJECT_ROOT, "assets"),
        os.path.join(PROJECT_ROOT, "assets", "hero"),
        os.path.join(PROJECT_ROOT, "assets", "monsters"),
        os.path.join(PROJECT_ROOT, "assets", "opening"),
        os.path.join(PROJECT_ROOT, "assets", "bg"),
    ]

    seen_files = set()

    for folder in scan_dirs:
        if not os.path.isdir(folder):
            continue
        for fname in sorted(os.listdir(folder)):
            stem, ext = os.path.splitext(fname)
            if ext.lower() not in TARGET_EXTS:
                continue
            src_path = os.path.normpath(os.path.join(folder, fname))
            if src_path in seen_files:
                continue
            seen_files.add(src_path)

            dst_path = os.path.join(folder, f"{stem}.webp")
            src_size = os.path.getsize(src_path)

            try:
                with Image.open(src_path) as im:
                    # 이미 최적화된 진짜 WEBP가 존재하고 크기가 더 작거나 같으면 유지
                    if os.path.isfile(dst_path):
                        try:
                            with Image.open(dst_path) as existing:
                                if existing.format == "WEBP" and os.path.getsize(dst_path) < src_size:
                                    print(f"[SKIP] {os.path.relpath(dst_path, PROJECT_ROOT)} (already optimized WebP)")
                                    continue
                        except Exception:
                            pass

                    tmp_path = dst_path + ".tmp.webp"
                    save_im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
                    save_im.save(tmp_path, format="WEBP", quality=quality, method=6)
                    new_size = os.path.getsize(tmp_path)

                    # 원본 파일 자체가 이미 더 작은 WEBP 포맷 바이트인 경우 더 가벼운 쪽을 채택
                    if im.format == "WEBP" and src_size <= new_size:
                        os.remove(tmp_path)
                        import shutil
                        shutil.copyfile(src_path, dst_path)
                        new_size = src_size
                    else:
                        os.replace(tmp_path, dst_path)
                    diff = max(0, src_size - new_size)
                    saved_bytes += diff
                    converted += 1
                    print(
                        f"[OK] {os.path.relpath(src_path, PROJECT_ROOT)} ({src_size:,}B) "
                        f"-> {os.path.relpath(dst_path, PROJECT_ROOT)} ({new_size:,}B, -{diff:,}B)"
                    )
            except Exception as exc:
                print(f"[WARN] {fname} 변환 건너뜀: {exc}")

    print(f"[DONE] 총 {converted}개 WebP 생성/최적화 완료 (절감 용량: {saved_bytes:,} bytes, 원본 .jpg/.png 100% 보존)")
    return 0


if __name__ == "__main__":
    sys.exit(convert_all(85))

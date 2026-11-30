"""
식품의약품안전처 「조리식품의 레시피 DB」(COOKRCP01) CSV를 앱에서 쓰는 js/recipes-data.js로 변환합니다.

사용법
    python tools/convert_recipes.py COOKRCP01.csv js/recipes-data.js

CSV는 식품안전나라(foodsafetykorea.go.kr) 공공데이터 > 조리식품의 레시피 DB에서 내려받습니다.

변환 과정
    1. 재료 문장 나누기   "연두부 75g(3/4모), 칵테일새우 20g(5마리)" → 괄호 안 쉼표는 건드리지 않고 쉼표·줄바꿈 기준으로 나눔
    2. 재료 이름 뽑기     분량, 괄호, "양념장 :" 같은 구분 표시를 지우고 마지막 단어를 이름으로 사용 ("다진 마늘" → "마늘")
    3. 이름 통일          "달걀" → "계란", "쇠고기" → "소고기", "파" → "대파"
    4. 양념 분리          소금 · 간장 · 참기름처럼 대부분의 집에 있는 재료는 기본 양념으로 따로 저장
                         (앱은 주재료만으로 보유 비율을 계산)
    5. 조리 순서 정리     "1. " 같은 앞 번호와 끝에 붙은 알파벳 표시를 지움
"""
import csv
import json
import re
import sys

# 재료 앞에 붙는 구분 표시 (예: "양념장 : 간장 1큰술")
LABELS = {
    "고명", "양념", "양념장", "소스", "재료", "주재료", "부재료", "육수", "드레싱", "곁들임", "곁들임채소",
    "반죽", "속재료", "소", "튀김옷", "장식", "토핑", "절임물", "기본재료", "필수재료", "선택재료",
}

# 기본 양념: 보유 비율 계산에서 제외하고 '기본 양념'으로 따로 보여 줌
SEASONINGS = {
    "소금", "천일염", "꽃소금", "죽염", "설탕", "황설탕", "흑설탕", "후추", "후춧가루", "백후춧가루", "흑후춧가루",
    "통후추", "간장", "진간장", "국간장", "저염간장", "양조간장", "저염국간장", "참기름", "들기름", "식용유",
    "올리브유", "포도씨유", "현미유", "카놀라유", "해바라기유", "튀김기름", "기름", "물", "깨", "참깨", "통깨",
    "깨소금", "흑임자", "식초", "사과식초", "현미식초", "고춧가루", "맛술", "청주", "정종", "미림", "올리고당",
    "물엿", "요리당", "조청", "매실액", "매실청", "굴소스", "케첩", "케찹", "토마토케첩", "마요네즈", "전분",
    "감자전분", "옥수수전분", "녹말", "녹말가루", "생강가루", "생강즙", "다진마늘", "마늘가루", "액젓",
    "멸치액젓", "까나리액젓", "새우젓", "맛간장", "다시다", "소금물", "레몬즙", "올리브오일", "흰후추",
    "파슬리가루", "꿀", "밀가루", "빵가루", "부침가루", "튀김가루", "월계수잎", "계피가루", "바닐라오일",
    "베이킹파우더", "베이킹소다", "카레가루", "겨자", "연겨자", "와사비",
}
SEASONING_SUFFIXES = ("간장", "후춧가루", "식초", "소금", "오일", "후추")
BULLETS = "●·•-*▶■□◆○◎※ "


def split_outside_brackets(text):
    """괄호 밖의 쉼표와 줄바꿈에서만 나눕니다."""
    parts, buf, depth = [], "", 0
    for ch in text:
        if ch in "([（":
            depth += 1
        elif ch in ")]）":
            depth = max(0, depth - 1)
        if ch in ",，\n" and depth == 0:
            parts.append(buf)
            buf = ""
        else:
            buf += ch
    parts.append(buf)
    return parts


def normalize(name):
    """같은 재료를 같은 이름으로 맞춥니다."""
    name = name.replace("달걀", "계란").replace("쇠고기", "소고기").replace(" ", "")
    name = re.sub(r"(다진것|다진거|다진|채썬것|간것)$", "", name)
    return {"파": "대파"}.get(name, name)


def parse_ingredients(recipe_name, text):
    """재료 문장을 [비교용 이름, 표시용 분량] 목록 두 개(주재료, 기본 양념)로 나눕니다."""
    main, seasonings, seen = [], [], set()
    compact_name = recipe_name.replace(" ", "")
    for token in split_outside_brackets(text):
        t = re.sub(r"\[[^\]]*\]", "", token)                 # [2인분] 같은 표시 제거
        t = re.sub(r"^\s*[(（][^)）]*[)）]\s*", "", t)       # 앞에 붙은 (속재료) 같은 표시 제거
        t = t.strip().lstrip(BULLETS).strip()
        if ":" in t or "：" in t:                            # "양념장 : 간장 1큰술" → "간장 1큰술"
            t = re.split(r"[:：]", t)[-1].strip()
        t = t.lstrip(BULLETS).strip()
        if not t or t.replace(" ", "") == compact_name or t in LABELS:
            continue

        m = re.match(r"^([^\d(（½¼¾⅓⅔⅛]+)", t)               # 숫자·괄호 앞까지가 이름
        if not m:
            continue
        name = re.sub(r"\s*(약간|적당량|적당히|조금|소량|少許|반개|한줌|넉넉히|기호에 맞게)$", "", m.group(1).strip()).strip()
        words = [w for w in name.split() if w]
        while words and words[0] in LABELS:
            words = words[1:]
        if not words:
            continue

        key = re.sub(r"(약간|적당량|조금)$", "", normalize(words[-1]))
        if not key or key in seen or re.fullmatch(r"[a-zA-Z.]+", key):
            continue
        seen.add(key)

        display = t[:40].strip()
        is_seasoning = key in SEASONINGS or key.endswith(SEASONING_SUFFIXES)
        (seasonings if is_seasoning else main).append([key, display])
    return main, seasonings


def clean_step(step):
    step = re.sub(r"^\d+\s*[.)]\s*", "", step.strip())
    step = re.sub(r"(?<=[.!?。])\s*[a-zA-Z]$", "", step)
    return step.strip()


def to_number(value):
    try:
        return round(float(value))
    except (TypeError, ValueError):
        return None


def convert(rows):
    recipes = []
    for row in rows:
        name = row["RCP_NM"].strip()
        if not name:
            continue
        steps, step_images = [], []
        for i in range(1, 21):
            step = clean_step(row.get(f"MANUAL{i:02d}", ""))
            if step:
                steps.append(step)
                step_images.append(row.get(f"MANUAL_IMG{i:02d}", "").strip())
        main, seasonings = parse_ingredients(name, row["RCP_PARTS_DTLS"])
        if not steps or not main:                             # 조리 순서나 주재료가 없으면 제외
            continue
        recipes.append({
            "n": name,
            "c": row["RCP_PAT2"] or "기타",
            "w": row["RCP_WAY2"],
            "k": to_number(row["INFO_ENG"]),
            "car": to_number(row["INFO_CAR"]),
            "pro": to_number(row["INFO_PRO"]),
            "fat": to_number(row["INFO_FAT"]),
            "na": to_number(row["INFO_NA"]),
            "img": row["ATT_FILE_NO_MAIN"].strip() or row["ATT_FILE_NO_MK"].strip(),
            "m": main,
            "s": seasonings,
            "st": steps,
            "si": step_images,
            "tip": row["RCP_NA_TIP"].strip(),
        })
    return recipes


HEADER = """/*
 * 식품의약품안전처 「조리식품의 레시피 DB」(COOKRCP01) — 식품안전나라 공공데이터
 * tools/convert_recipes.py로 CSV를 변환한 데이터 (레시피 1개 = 1줄)
 *
 * n: 음식 이름   c: 분류(밥/반찬/국&찌개/일품/후식/기타)   w: 조리 방법
 * k/car/pro/fat/na: 열량(kcal)/탄수화물/단백질/지방(g)/나트륨(mg)
 * img: 완성 사진   m: 주재료 [비교용 이름, 표시용 분량]   s: 기본 양념
 * st: 조리 순서   si: 단계별 사진   tip: 저감 조리 팁
 */
const PUBLIC_RECIPES = [
"""


def main():
    if len(sys.argv) != 3:
        sys.exit("사용법: python tools/convert_recipes.py COOKRCP01.csv js/recipes-data.js")
    src, dst = sys.argv[1], sys.argv[2]
    with open(src, encoding="utf-8-sig") as f:
        recipes = convert(csv.DictReader(f))
    lines = ",\n".join("  " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in recipes)
    with open(dst, "w", encoding="utf-8") as f:
        f.write(HEADER + lines + "\n];\n")
    print(f"{len(recipes)}개 레시피를 {dst}에 저장했습니다.")


if __name__ == "__main__":
    main()

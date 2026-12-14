/* ===== 식재료별 기본 보관기간 =====
 * 등록할 때 유통기한 칸을 자동으로 채우는 데 쓰는 "대략적인" 기준표입니다.
 * 가정에서 개봉·손질 후 보관하는 경우를 기준으로 한 일반적인 권장 기간이며,
 * 포장지에 날짜가 적혀 있으면 그 날짜가 우선입니다.
 *
 * d: [냉장, 냉동, 실온] 보관 일수. null은 그 보관 방법을 권하지 않는다는 뜻입니다.
 * 위에서부터 먼저 맞는 항목을 쓰므로, 더 구체적인 이름(예: 대파)을 넓은 이름(예: 파)보다 위에 둡니다.
 */
const SHELF_LIFE = [
  // 먼저 걸러야 하는 가공품 (예: 배추김치, 고추장, 오징어채)
  { re: /김치|깍두기|겉절이/, d: [60, null, null] },
  { re: /고추장|된장|쌈장|춘장|굴소스/, d: [365, null, null] },
  { re: /고춧가루/, d: [180, 365, 90] },
  { re: /멸치|건새우|북어|황태|오징어채|진미채|쥐포/, d: [180, 365, 60] },
  { re: /참치캔|통조림|스팸/, d: [null, null, 730] },
  { re: /만두|냉동/, d: [3, 180, null] },

  // 채소
  { re: /대파|쪽파|실파/, d: [10, 60, null] },
  { re: /양파/, d: [30, 60, 30] },
  { re: /감자/, d: [30, null, 30] },
  { re: /고구마/, d: [null, 60, 21] },
  { re: /당근/, d: [21, 60, null] },
  { re: /^무$|무우|^무[0-9]|알타리|총각무/, d: [14, 60, null] },
  { re: /양배추/, d: [21, null, null] },
  { re: /배추|알배기/, d: [14, null, null] },
  { re: /상추|깻잎|시금치|쑥갓|부추|미나리|청경채|샐러드|양상추|케일|루꼴라/, d: [5, null, null] },
  { re: /콩나물|숙주/, d: [3, null, null] },
  { re: /버섯/, d: [7, 30, null] },
  { re: /애호박|호박/, d: [7, 30, null] },
  { re: /오이/, d: [7, null, null] },
  { re: /토마토/, d: [10, null, 5] },
  { re: /파프리카|피망/, d: [10, 30, null] },
  { re: /고추/, d: [14, 90, null] },
  { re: /브로콜리|콜리플라워/, d: [7, 60, null] },
  { re: /가지/, d: [7, null, null] },
  { re: /마늘|생강/, d: [30, 90, 14] },
  { re: /두부/, d: [5, 30, null] },
  { re: /나물/, d: [3, 30, null] },
  { re: /옥수수/, d: [3, 90, null] },

  // 육류
  { re: /다진(소|돼지|닭)?고기|간고기|민찌/, d: [2, 90, null] },
  { re: /닭|치킨|오리/, d: [2, 180, null] },
  { re: /소고기|쇠고기|한우|우삼겹|차돌|등심|안심|갈비|불고기/, d: [4, 180, null] },
  { re: /돼지|삼겹|목살|앞다리|뒷다리|항정|제육/, d: [3, 180, null] },
  { re: /햄|소시지|베이컨/, d: [7, 60, null] },
  { re: /고기/, d: [3, 180, null] },

  // 해산물
  { re: /어묵|맛살|게맛살/, d: [7, 60, null] },
  { re: /새우|오징어|문어|낙지|주꾸미|쭈꾸미/, d: [2, 90, null] },
  { re: /조개|바지락|홍합|굴|전복|가리비/, d: [2, 90, null] },
  { re: /고등어|연어|생선|갈치|삼치|동태|명태|대구|참치|광어|우럭/, d: [2, 90, null] },
  { re: /김(?!치)|미역|다시마/, d: [180, 365, 90] },

  // 유제품 · 달걀
  { re: /계란|달걀|메추리알/, d: [30, null, null] },
  { re: /우유|생크림/, d: [7, null, null] },
  { re: /요거트|요구르트/, d: [10, null, null] },
  { re: /버터/, d: [60, 180, null] },
  { re: /치즈/, d: [21, 90, null] },

  // 과일
  { re: /바나나/, d: [null, 60, 5] },
  { re: /사과/, d: [30, null, 14] },
  { re: /배(?!추)/, d: [30, null, 14] },
  { re: /귤|오렌지|레몬|자몽|한라봉/, d: [21, null, 10] },
  { re: /딸기|블루베리|체리|산딸기/, d: [4, 90, null] },
  { re: /포도|샤인머스캣/, d: [10, 90, null] },
  { re: /키위|복숭아|자두|망고|아보카도/, d: [7, 60, 4] },
  { re: /수박|참외|멜론/, d: [5, null, 3] },

  // 견과 · 건과일
  { re: /호두|아몬드|땅콩|잣|캐슈|피스타치오|마카다미아|견과|건포도|크랜베리/, d: [180, 365, 60] },

  // 조미료 · 장류
  { re: /소금|설탕|후추|식초|물엿|올리고당/, d: [null, null, 730] },
  { re: /간장|식용유|올리브유|카놀라유/, d: [null, null, 365] },
  { re: /참기름|들기름/, d: [180, null, 90] },
  { re: /마요네즈|케첩|머스타드|소스|드레싱/, d: [60, null, null] },
  { re: /참깨|들깨|깨소금/, d: [180, 365, 90] },

  // 곡류 · 면 · 빵
  { re: /밥/, d: [2, 30, 1] },
  { re: /떡/, d: [3, 90, 1] },
  { re: /식빵|빵|베이글/, d: [7, 30, 3] },
  { re: /생면|우동|칼국수면/, d: [7, 60, null] },
  { re: /쌀|현미|잡곡|찹쌀|밀가루|부침가루|튀김가루|전분/, d: [null, null, 180] },
  { re: /라면|국수|소면|파스타|스파게티|당면/, d: [null, null, 180] },
];

// 카테고리만 알 때 쓰는 기본값 [냉장, 냉동, 실온]
const SHELF_LIFE_BY_CATEGORY = {
  채소: [7, 30, 3],
  육류: [3, 180, null],
  해산물: [2, 90, null],
  유제품: [10, null, null],
  과일: [7, 60, 5],
  조미료: [180, null, 365],
  곡류: [30, 90, 180],
  냉동식품: [3, 180, null],
  기타: [7, 30, 7],
};

const STORAGE_INDEX = { 냉장: 0, 냉동: 1, 실온: 2 };

/* 이름 · 보관 위치 · 카테고리로 권장 보관 일수를 찾습니다.
 * 반환: { days, source: "name" | "category", note } (못 찾으면 null)
 * note: 고른 보관 위치가 권장되지 않을 때 사용자에게 보여 줄 한 줄 */
function suggestShelfLife(name, storage, category) {
  const n = String(name || "").replace(/\s+/g, "");
  const idx = STORAGE_INDEX[storage] ?? 0;
  let row = null,
    source = "category";
  if (n) {
    const hit = SHELF_LIFE.find((r) => r.re.test(n));
    if (hit) {
      row = hit.d;
      source = "name";
    }
  }
  if (!row) row = SHELF_LIFE_BY_CATEGORY[category];
  if (!row) return null;
  let days = row[idx],
    note = "";
  if (days == null) {
    // 고른 보관 위치를 권하지 않는 재료: 권장되는 위치의 기간을 쓰고 알려 줌
    const best = ["냉장", "실온", "냉동"].find((s) => row[STORAGE_INDEX[s]] != null);
    if (!best) return null;
    days = row[STORAGE_INDEX[best]];
    note = `${storage} 보관보다 ${best} 보관을 권해요.`;
  }
  return { days, source, note };
}

/* 보관 위치를 따로 정하지 않았을 때, 재료에 가장 알맞은 보관 위치 */
function suggestStorage(name, fallback) {
  const n = String(name || "").replace(/\s+/g, "");
  const hit = n && SHELF_LIFE.find((r) => r.re.test(n));
  if (!hit) return fallback;
  if (fallback && hit.d[STORAGE_INDEX[fallback]] != null) return fallback;
  return ["냉장", "실온", "냉동"].find((s) => hit.d[STORAGE_INDEX[s]] != null) || fallback;
}

/* ===== 포장지 날짜 글자 해석 =====
 * 사진에서 읽은 글자 중 날짜처럼 보이는 것을 모두 찾아, 가장 늦은 날짜를 유통기한으로 봅니다.
 * (포장지에는 제조일과 유통기한이 같이 찍힌 경우가 많고, 유통기한이 더 늦은 날짜이기 때문)
 * 반환: "YYYY-MM-DD" 또는 null */
function parseExpiryText(text, today = new Date()) {
  const t = String(text || "")
    // 글자 인식에서 자주 헷갈리는 문자를 숫자로
    .replace(/[Oo]/g, "0")
    .replace(/[Il|]/g, "1")
    .replace(/\s*(년|월)\s*/g, ".")
    .replace(/\s*일/g, " ");
  const found = [];
  const push = (y, m, d) => {
    y = Number(y);
    if (y < 100) y += 2000;
    m = Number(m);
    d = Number(d);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return;
    const diffDays = (dt - today) / 86400000;
    if (diffDays < -365 || diffDays > 365 * 5) return; // 너무 먼 과거·미래는 날짜가 아님
    found.push(dt);
  };
  let m;
  // 2026.12.31 / 2026-12-31 / 2026/12/31 / 26.12.31
  const sep = /(?<!\d)(\d{4}|\d{2})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})(?!\d)/g;
  while ((m = sep.exec(t))) push(m[1], m[2], m[3]);
  // 20261231
  const compact = /(?<!\d)(20\d{2})(\d{2})(\d{2})(?!\d)/g;
  while ((m = compact.exec(t))) push(m[1], m[2], m[3]);
  if (!found.length) {
    // 연도 없이 12.31 처럼만 적힌 경우: 올해(이미 지났으면 내년) 날짜로
    const md = /(?<!\d)(\d{1,2})\s*[.\-/]\s*(\d{1,2})(?![\d.\-/])/g;
    while ((m = md.exec(t))) {
      const y = today.getFullYear();
      const cand = new Date(y, Number(m[1]) - 1, Number(m[2]));
      push(cand < today ? y + 1 : y, m[1], m[2]);
    }
  }
  if (!found.length) return null;
  const last = new Date(Math.max(...found));
  const p = (n) => String(n).padStart(2, "0");
  return `${last.getFullYear()}-${p(last.getMonth() + 1)}-${p(last.getDate())}`;
}

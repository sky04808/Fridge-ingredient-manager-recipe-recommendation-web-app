/* ===== 데이터 ===== */
const categories = ["채소", "육류", "해산물", "유제품", "과일", "조미료", "곡류", "냉동식품", "기타"];
const CATEGORY_STYLE = {
  채소: ["🥬", "#e1f2df"],
  육류: ["🥩", "#fde3e0"],
  해산물: ["🦐", "#dfedfb"],
  유제품: ["🥛", "#fdf4d6"],
  과일: ["🍎", "#fde6ee"],
  조미료: ["🧂", "#efe7dc"],
  곡류: ["🍚", "#f5eedb"],
  냉동식품: ["🧊", "#e0f0f7"],
  기타: ["🍱", "#ececec"],
};
const STORAGES = ["냉장", "냉동", "실온"];
const STORAGE_ICON = { 냉장: "❄️", 냉동: "🧊", 실온: "🏠" };
const SLOTS = ["breakfast", "lunch", "dinner"];
const SLOT_NAME = { breakfast: "아침", lunch: "점심", dinner: "저녁" };
const SLOT_ICON = { breakfast: "🌅", lunch: "☀️", dinner: "🌙" };
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const PAGE_META = {
  homePage: ["냉장고 관리", "홈"],
  fridgePage: ["냉장고 관리", "내 냉장고"],
  recipePage: ["요리", "음식 추천 · 레시피"],
  mealPage: ["계획", "식단표"],
  shopPage: ["계획", "장보기 목록"],
};

function defaultStorage(cat) {
  return cat === "냉동식품" ? "냉동" : cat === "조미료" || cat === "곡류" ? "실온" : "냉장";
}
function safeLoad(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v && typeof v === "object" ? v : fallback;
  } catch (e) {
    return fallback;
  }
}
let foods = safeLoad("myFridgeFoods", []);
if (!Array.isArray(foods)) foods = [];
foods = foods
  .filter((f) => f && f.name && /^\d{4}-\d{2}-\d{2}$/.test(f.expiry))
  .map((f) => ({
    ...f,
    id: String(f.id || Date.now() + Math.random()),
    quantity: f.quantity || "1개",
    storage: STORAGES.includes(f.storage) ? f.storage : defaultStorage(f.category),
  }));
let mealPlans = safeLoad("myMealPlans", {});
if (Array.isArray(mealPlans)) mealPlans = {};
let shopList = safeLoad("myShopList", []);
if (!Array.isArray(shopList)) shopList = [];
shopList = shopList
  .filter((s) => s && s.name)
  .map((s) => ({ name: s.name, done: !!s.done, for: Array.isArray(s.for) ? s.for : [] }));

/* 화면 상태 */
let currentPage = "homePage";
let panelState = null; // 보조 영역에 표시 중인 항목 {type, id|index|key}
let storageFilter = "",
  statusFilter = "",
  sortMode = "expiry",
  viewMode = "card",
  nameFilter = "";
let recipeMode = "all",
  pendingMeal = "";
let mealView = "week",
  mealAnchor = todayKey(),
  selectedMealDate = todayKey();
let lastCompact = null;

const BASE_RECIPES = [
  {
    name: "계란 볶음밥",
    icon: "🍳",
    description: "계란과 남은 채소, 밥을 활용한 간단한 한 끼",
    ingredients: ["계란", "양파", "대파", "햄", "밥"],
    steps: [
      "양파와 대파, 햄을 먹기 좋은 크기로 썹니다.",
      "팬에 기름을 두르고 양파와 햄을 볶습니다.",
      "밥을 넣고 재료와 골고루 섞어 볶습니다.",
      "계란을 넣고 익을 때까지 볶은 뒤 대파와 함께 마무리합니다.",
    ],
  },
  {
    name: "햄 계란 토스트",
    icon: "🥪",
    description: "아침 식사로 간편하게 만들 수 있는 토스트",
    ingredients: ["햄", "계란", "식빵", "우유"],
    steps: [
      "계란에 우유를 조금 넣고 잘 섞습니다.",
      "팬에 계란물을 부어 익힙니다.",
      "식빵을 굽고 계란과 햄을 올립니다.",
      "기호에 따라 소스를 더해 완성합니다.",
    ],
  },
  {
    name: "김치찌개",
    icon: "🍲",
    description: "김치와 냉장고 속 재료를 활용한 따뜻한 찌개",
    ingredients: ["김치", "햄", "양파", "대파"],
    steps: [
      "김치와 양파, 햄을 먹기 좋은 크기로 준비합니다.",
      "냄비에 김치를 넣고 적당히 볶습니다.",
      "양파와 햄, 물을 넣고 끓입니다.",
      "재료가 익으면 대파를 넣고 간을 맞춥니다.",
    ],
  },
  {
    name: "간단 샐러드",
    icon: "🥗",
    description: "남은 채소를 활용할 수 있는 간단한 샐러드",
    ingredients: ["상추", "양파", "토마토", "오이"],
    steps: [
      "채소를 흐르는 물에 깨끗하게 씻습니다.",
      "상추와 토마토, 오이, 양파를 먹기 좋은 크기로 자릅니다.",
      "준비한 채소를 그릇에 담습니다.",
      "기호에 맞는 드레싱을 뿌려 완성합니다.",
    ],
  },
  {
    name: "계란말이",
    icon: "🍳",
    description: "계란과 채소를 함께 넣어 만드는 반찬",
    ingredients: ["계란", "양파", "대파"],
    steps: [
      "계란을 그릇에 풀어줍니다.",
      "양파와 대파를 잘게 썰어 계란에 넣습니다.",
      "팬에 기름을 두르고 계란물을 조금씩 부어 말아줍니다.",
      "속까지 익힌 뒤 먹기 좋은 크기로 잘라 완성합니다.",
    ],
  },
  {
    name: "감자 양파볶음",
    icon: "🥔",
    description: "감자와 양파로 만드는 간단한 반찬",
    ingredients: ["감자", "양파", "식용유"],
    steps: [
      "감자와 양파를 얇게 썹니다.",
      "팬에 기름을 두르고 감자를 먼저 볶습니다.",
      "감자가 어느 정도 익으면 양파를 넣습니다.",
      "소금으로 간을 맞추고 충분히 익혀 완성합니다.",
    ],
  },
  {
    name: "토마토 계란볶음",
    icon: "🍅",
    description: "토마토와 계란을 함께 볶아 만드는 요리",
    ingredients: ["토마토", "계란", "대파"],
    steps: [
      "토마토를 한입 크기로 자르고 계란을 풀어둡니다.",
      "팬에 계란을 먼저 넣어 부드럽게 익힌 뒤 잠시 덜어둡니다.",
      "토마토를 볶다가 계란을 다시 넣습니다.",
      "대파와 소금으로 간을 맞춰 마무리합니다.",
    ],
  },
  {
    name: "햄 채소볶음",
    icon: "🥘",
    description: "남은 햄과 채소를 함께 활용하는 볶음 요리",
    ingredients: ["햄", "양파", "당근", "대파"],
    steps: [
      "햄과 채소를 먹기 좋은 크기로 자릅니다.",
      "팬에 기름을 두르고 당근과 양파를 볶습니다.",
      "햄을 넣고 재료가 익을 때까지 볶습니다.",
      "대파를 넣고 간을 맞춰 완성합니다.",
    ],
  },
  {
    name: "계란 덮밥",
    icon: "🍚",
    description: "밥 위에 계란과 양파를 올린 간단한 덮밥",
    ingredients: ["계란", "양파", "대파", "밥"],
    steps: [
      "양파와 대파를 얇게 썹니다.",
      "팬에 기름을 두르고 양파를 볶습니다.",
      "계란을 풀어 넣고 반숙 정도로 익힙니다.",
      "밥 위에 올리고 대파를 뿌려 완성합니다.",
    ],
  },
  {
    name: "햄 덮밥",
    icon: "🍛",
    description: "햄과 양파를 볶아 밥 위에 올린 한 그릇 요리",
    ingredients: ["햄", "양파", "대파", "밥"],
    steps: [
      "햄과 양파, 대파를 먹기 좋게 썹니다.",
      "팬에 기름을 두르고 양파와 햄을 볶습니다.",
      "간장이나 소금으로 간을 맞춥니다.",
      "밥 위에 올리고 대파를 뿌려 완성합니다.",
    ],
  },
];
const BASE_CAT = {
  "계란 볶음밥": "밥",
  "햄 계란 토스트": "일품",
  김치찌개: "국&찌개",
  "간단 샐러드": "반찬",
  계란말이: "반찬",
  "감자 양파볶음": "반찬",
  "토마토 계란볶음": "반찬",
  "햄 채소볶음": "반찬",
  "계란 덮밥": "밥",
  "햄 덮밥": "밥",
};
const RECIPE_CATS = ["밥", "반찬", "국&찌개", "일품", "후식", "기타"];
const CAT_ICON = { 반찬: "🥢", "국&찌개": "🍲", 후식: "🍮", 일품: "🍛", 밥: "🍚", 기타: "🍽️" };
// 앱 기본 레시피 10개 + 식품의약품안전처 '조리식품의 레시피 DB' (식품안전나라 공공데이터)
const recipes = [
  ...BASE_RECIPES.map((r) => ({
    ...r,
    cat: BASE_CAT[r.name] || "기타",
    seasonings: [],
    amounts: {},
    stepImgs: [],
    img: "",
    src: "base",
  })),
  ...PUBLIC_RECIPES.map((p) => ({
    name: p.n,
    icon: CAT_ICON[p.c] || "🍽️",
    cat: RECIPE_CATS.includes(p.c) ? p.c : "기타",
    way: p.w,
    description: [p.c, p.w, p.k ? p.k + "kcal" : ""].filter(Boolean).join(" · "),
    ingredients: p.m.map((x) => x[0]),
    seasonings: p.s.map((x) => x[0]),
    amounts: Object.fromEntries([...p.m, ...p.s]),
    steps: p.st,
    stepImgs: p.si,
    img: p.img,
    nutri: { k: p.k, car: p.car, pro: p.pro, fat: p.fat, na: p.na },
    tip: p.tip,
    src: "mfds",
  })),
];
const PAGE_SIZE = 24;
let recipeCat = "",
  recipeQuery = "",
  recipeLimit = PAGE_SIZE;

/* ===== 공통 함수 ===== */
let foodsVersion = 0,
  analysisCache = null,
  analysisVersion = -1,
  analysisDay = "";
function saveFoods() {
  foodsVersion++;
  localStorage.setItem("myFridgeFoods", JSON.stringify(foods));
}
function saveMealPlans() {
  localStorage.setItem("myMealPlans", JSON.stringify(mealPlans));
}
function saveShop() {
  localStorage.setItem("myShopList", JSON.stringify(shopList));
}
function esc(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c],
  );
}
function jsq(v) {
  return esc(String(v).replace(/\\/g, "\\\\").replace(/'/g, "\\'"));
}
function todayDate() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function daysUntil(expiry) {
  return Math.round((new Date(expiry + "T00:00:00") - todayDate()) / 86400000);
}
function dateKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function keyOf(dt) {
  return dateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
}
function parseKey(k) {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function addDays(k, n) {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return keyOf(d);
}
function todayKey() {
  return keyOf(todayDate());
}
function formatDate(key) {
  const d = parseKey(key);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`;
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove("show"), 2600);
}
function closeModal(id) {
  document.getElementById(id).classList.remove("show");
}

function expiryInfo(expiry) {
  const d = daysUntil(expiry);
  if (d < 0) return { status: "expired", state: "기한 지남", num: `${Math.abs(d)}일 지남`, days: d };
  if (d <= 2) return { status: "danger", state: "임박", num: d === 0 ? "D-DAY" : `D-${d}`, days: d };
  if (d <= 6) return { status: "warning", state: "주의", num: `D-${d}`, days: d };
  return { status: "normal", state: "여유", num: `D-${d}`, days: d };
}
function foodEmoji(food) {
  const pairs = [
    [/계란|달걀/, "🥚"],
    [/우유/, "🥛"],
    [/양파/, "🧅"],
    [/감자/, "🥔"],
    [/당근/, "🥕"],
    [/토마토/, "🍅"],
    [/오이/, "🥒"],
    [/사과/, "🍎"],
    [/바나나/, "🍌"],
    [/김치|상추|배추/, "🥬"],
    [/햄|베이컨/, "🥓"],
    [/소고기|돼지고기|고기/, "🥩"],
    [/닭/, "🍗"],
    [/새우/, "🦐"],
    [/생선|고등어|연어/, "🐟"],
    [/치즈/, "🧀"],
    [/식빵|빵/, "🍞"],
    [/쌀|밥/, "🍚"],
    [/대파|파/, "🌿"],
  ];
  const f = pairs.find(([r]) => r.test(food.name));
  return f ? f[1] : (CATEGORY_STYLE[food.category] || CATEGORY_STYLE["기타"])[0];
}
function foodIconHtml(food) {
  const bg = (CATEGORY_STYLE[food.category] || CATEGORY_STYLE["기타"])[1];
  return `<div class="food-icon" style="background:${bg}">${foodEmoji(food)}</div>`;
}
const CART_SVG =
  '<svg class="i" viewBox="0 0 24 24"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 7H6"/></svg>';

/* ===== 화면 이동 (12주차(2) 6번: 어떤 방법으로 이동해도 메뉴·제목이 함께 바뀜) ===== */
function showPage(pageId) {
  currentPage = pageId;
  document.querySelectorAll(".page").forEach((p) => p.classList.toggle("active", p.id === pageId));
  document
    .querySelectorAll(".menu button")
    .forEach((b) => b.classList.toggle("active", b.dataset.page === pageId));
  const [group, title] = PAGE_META[pageId];
  document.getElementById("tbTitle").textContent = title;
  document.title = `${title} · 알뜰 냉장고`;
  closePanel();
  hideSearch();
  if (pageId === "fridgePage") renderFoods();
  if (pageId === "recipePage") renderRecipes();
  if (pageId === "mealPage") renderMeal();
  if (pageId === "shopPage") {
    renderShop();
    if (window.innerWidth > 1100) openShopPanel();
  }
  if (pageId === "homePage") renderHome();
  window.scrollTo({ top: 0 });
}
document
  .querySelectorAll(".menu button")
  .forEach((b) => b.addEventListener("click", () => showPage(b.dataset.page)));
function goFridge(status) {
  statusFilter = status;
  storageFilter = "";
  nameFilter = "";
  showPage("fridgePage");
}
function goMealDate(key) {
  selectedMealDate = key;
  mealAnchor = key;
  showPage("mealPage");
  if (!isCompact()) openDayPanel(key);
}

/* ===== 보조 영역 (오른쪽 패널) ===== */
function openPanel(state) {
  panelState = state;
  document.getElementById("workspace").classList.add("panel-open");
  renderPanel();
  highlightSelection();
}
function closePanel() {
  const wasOpen = !!panelState;
  panelState = null;
  document.getElementById("workspace").classList.remove("panel-open");
  highlightSelection();
  if (wasOpen && currentPage === "mealPage") renderMeal();
}
function openFoodPanel(id) {
  openPanel({ type: "food", id: String(id) });
}
function openRecipePanel(index) {
  openPanel({ type: "recipe", index: Number(index) });
}
function openDayPanel(key) {
  selectedMealDate = key;
  openPanel({ type: "day", key });
}
function openShopPanel() {
  openPanel({ type: "shop" });
}
function renderPanel() {
  if (!panelState) return;
  let r = null;
  if (panelState.type === "food") {
    const f = foods.find((x) => x.id === panelState.id);
    if (!f) {
      closePanel();
      return;
    }
    r = foodPanel(f);
  } else if (panelState.type === "recipe") {
    if (!recipes[panelState.index]) {
      closePanel();
      return;
    }
    r = recipePanel(panelState.index);
  } else if (panelState.type === "day") r = dayPanel(panelState.key);
  else if (panelState.type === "shop") r = shopPanel();
  if (!r) return;
  document.getElementById("spTitle").textContent = r.title;
  document.getElementById("spBody").innerHTML = r.body;
  document.getElementById("spFoot").innerHTML = r.foot || "";
  document.getElementById("spBody").scrollTop = 0;
}
function highlightSelection() {
  document
    .querySelectorAll("[data-food]")
    .forEach((el) =>
      el.classList.toggle(
        "selected",
        !!panelState && panelState.type === "food" && el.dataset.food === panelState.id,
      ),
    );
  document
    .querySelectorAll("[data-recipe]")
    .forEach((el) =>
      el.classList.toggle(
        "selected",
        !!panelState && panelState.type === "recipe" && el.dataset.recipe === String(panelState.index),
      ),
    );
}

function foodPanel(f) {
  const i = expiryInfo(f.expiry);
  const n = normalizeIngredientName(f.name);
  const usesAll = analyzeAll().filter((a) =>
      a.recipe.ingredients.some((ing) => ingredientMatch(n, normalizeIngredientName(ing))),
    ),
    uses = usesAll.slice(0, 5).map((a) => ({ r: a.recipe, idx: a.index, a }));
  return {
    title: "식재료 정보",
    body: `
  <div class="detail-hero">${foodIconHtml(f)}<div><h2>${esc(f.name)}</h2><p>${esc(f.category)} · ${STORAGE_ICON[f.storage]} ${esc(f.storage)} 보관</p></div></div>
  <div class="big-dday ${i.status}"><span class="n">${i.num}</span><span class="state-pill ${i.status}">${i.state}</span></div>
  <div class="detail-section"><div class="info-grid">
   <div class="info-cell"><div class="k">수량</div><div class="v">${esc(f.quantity)}</div></div>
   <div class="info-cell"><div class="k">유통기한</div><div class="v">${esc(f.expiry.replaceAll("-", "."))}</div></div>
   <div class="info-cell"><div class="k">카테고리</div><div class="v">${esc(f.category)}</div></div>
   <div class="info-cell"><div class="k">보관 위치</div><div class="v">${esc(f.storage)}</div></div>
  </div></div>
  <div class="detail-section"><h3>이 재료로 만들 수 있는 음식 <small>${usesAll.length}개</small></h3>
   ${uses.length ? `<div class="row-list">${uses.map(({ r, idx, a }) => `<button class="row-item" onclick="openRecipePanel(${idx})">${recipeThumb(r, 38)}<div><strong>${esc(r.name)}</strong><div class="sub">보유 재료 ${a.owned.length}/${r.ingredients.length} · ${esc(r.cat)}</div></div><span class="right" style="font-size:14px;color:var(--primary)">›</span></button>`).join("")}</div>${usesAll.length > 5 ? `<button class="secondary-button" style="width:100%;margin-top:8px" onclick="showRecipesFor('${jsq(f.name)}')">이 재료로 만드는 음식 ${usesAll.length}개 모두 보기</button>` : ""}` : '<div class="empty-mini">이 재료를 쓰는 레시피가 아직 없어요.</div>'}
  </div>`,
    foot: `<button class="secondary-button" onclick="editFood('${jsq(f.id)}')">✏️ 수정</button><button class="danger-button" style="padding:10px 16px;font-size:14px" onclick="deleteFood('${jsq(f.id)}')">삭제</button>`,
  };
}

/* ===== 식재료 등록 · 수정 · 삭제 ===== */
function openAddModal() {
  document.getElementById("foodModalTitle").textContent = "식재료 등록";
  document.getElementById("addMethodGrid").style.display = "";
  ["foodId", "foodName", "foodQuantity", "foodExpiry"].forEach(
    (id) => (document.getElementById(id).value = ""),
  );
  document.getElementById("foodCategory").value = "채소";
  document.getElementById("foodStorage").value = defaultStorage("채소");
  resetExpiryAuto(false);
  changeAddMethod("direct", document.querySelector(".add-method"));
  document.getElementById("foodModal").classList.add("show");
  hideSearch();
  setTimeout(() => document.getElementById("foodName").focus(), 50);
}
function changeAddMethod(method, button) {
  document.querySelectorAll(".add-method").forEach((i) => i.classList.remove("active"));
  if (button) button.classList.add("active");
  document.getElementById("receiptPanel").classList.toggle("show", method === "receipt");
  document.getElementById("voicePanel").classList.toggle("show", method === "voice");
  document.getElementById("directFoodForm").style.display = method === "direct" ? "block" : "none";
}
function setExpiry(days) {
  const d = todayDate();
  d.setDate(d.getDate() + days);
  document.getElementById("foodExpiry").value = keyOf(d);
  markExpiryTouched();
}

/* ===== 유통기한 자동 채우기 =====
 * 새 재료를 등록할 때 이름을 치면 카테고리 · 보관 위치 · 유통기한을 알아서 채웁니다.
 * 사용자가 직접 고른 칸은 그 뒤로 건드리지 않습니다. 기준표는 js/shelf-life.js */
const autoFill = { expiry: true, category: true, storage: true };
// editing=true(수정 창)이면 기존 값을 지키기 위해 자동 채우기를 끔
function resetExpiryAuto(editing) {
  autoFill.expiry = autoFill.category = autoFill.storage = !editing;
  setExpiryHint("");
}
function setExpiryHint(text) {
  const el = document.getElementById("expiryHint");
  if (el) el.textContent = text;
}
function markExpiryTouched() {
  autoFill.expiry = false;
  setExpiryHint("");
}
function onFoodNameInput() {
  if (document.getElementById("foodId").value) return;
  const name = document.getElementById("foodName").value.trim();
  const catEl = document.getElementById("foodCategory"),
    stEl = document.getElementById("foodStorage");
  if (autoFill.category) {
    const g = guessCategory(name);
    catEl.value = name && g !== "기타" ? g : "채소";
  }
  if (autoFill.storage) stEl.value = suggestStorage(name, defaultStorage(catEl.value));
  autoFillExpiry();
}
function autoFillExpiry() {
  if (!autoFill.expiry || document.getElementById("foodId").value) return;
  const name = document.getElementById("foodName").value.trim(),
    category = document.getElementById("foodCategory").value,
    storage = document.getElementById("foodStorage").value,
    expEl = document.getElementById("foodExpiry");
  const r = name && suggestShelfLife(name, storage, category);
  if (!r) {
    expEl.value = "";
    setExpiryHint("");
    return;
  }
  const d = todayDate();
  d.setDate(d.getDate() + r.days);
  expEl.value = keyOf(d);
  const basis = r.source === "name" ? `${name} ${storage} 보관` : `${category} ${storage} 보관 기본값`;
  setExpiryHint(
    `✨ ${basis} 기준 약 ${r.days}일로 자동으로 넣었어요. ${r.note ? r.note + " " : ""}포장지에 날짜가 있으면 그 날짜로 바꿔 주세요.`,
  );
}
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    s.onload = res;
    s.onerror = rej;
    document.body.appendChild(s);
  });
}
async function readExpiryPhoto(input) {
  const file = input.files[0];
  input.value = ""; // 같은 사진을 다시 골라도 동작하도록
  if (!file) return;
  setExpiryHint("📷 사진에서 날짜를 읽는 중이에요...");
  try {
    await loadTesseract();
    const result = await Tesseract.recognize(file, "kor+eng");
    const date = parseExpiryText(result.data.text, todayDate());
    if (!date) {
      setExpiryHint("");
      toast("날짜를 찾지 못했어요. 날짜 부분만 가까이 찍거나 직접 입력해 주세요.");
      return;
    }
    document.getElementById("foodExpiry").value = date;
    autoFill.expiry = false;
    setExpiryHint(`📷 사진에서 ${date.replaceAll("-", ".")}을(를) 읽었어요. 맞는지 한 번 확인해 주세요.`);
  } catch (e) {
    setExpiryHint("");
    toast("사진을 읽지 못했어요. 인터넷 연결을 확인하거나 직접 입력해 주세요.");
  }
}
function editFood(id) {
  const food = foods.find((f) => f.id === String(id));
  if (!food) return;
  changeAddMethod("direct", document.querySelector(".add-method"));
  document.getElementById("addMethodGrid").style.display = "none";
  document.getElementById("foodModalTitle").textContent = "식재료 수정";
  document.getElementById("foodId").value = food.id;
  document.getElementById("foodName").value = food.name;
  document.getElementById("foodCategory").value = food.category;
  document.getElementById("foodStorage").value = food.storage;
  document.getElementById("foodQuantity").value = food.quantity;
  document.getElementById("foodExpiry").value = food.expiry;
  resetExpiryAuto(true);
  document.getElementById("foodModal").classList.add("show");
}
function saveFood(event) {
  event.preventDefault();
  const id = document.getElementById("foodId").value;
  const item = {
    id: id || String(Date.now()),
    name: document.getElementById("foodName").value.trim(),
    category: document.getElementById("foodCategory").value,
    storage: document.getElementById("foodStorage").value,
    quantity: document.getElementById("foodQuantity").value.trim() || "1개",
    expiry: document.getElementById("foodExpiry").value,
  };
  if (!item.name || !item.expiry) {
    toast("식재료 이름과 유통기한을 입력해주세요.");
    return;
  }
  const year = Number(item.expiry.slice(0, 4));
  if (isNaN(daysUntil(item.expiry)) || year < 2000 || year > 2100) {
    toast("유통기한 날짜를 다시 확인해주세요.");
    return;
  }
  if (daysUntil(item.expiry) < 0 && !confirm("이미 유통기한이 지난 날짜예요. 그래도 등록할까요?")) return;
  const dup = foods.find(
    (f) =>
      f.id !== item.id &&
      normalizeIngredientName(f.name) === normalizeIngredientName(item.name) &&
      f.expiry === item.expiry,
  );
  if (dup) {
    toast(`같은 유통기한의 '${dup.name}'이(가) 이미 있어요. 기존 재료의 수량을 수정해주세요.`);
    return;
  }
  if (id) foods = foods.map((f) => (f.id === id ? item : f));
  else foods.push(item);
  // 12주차(2) 8번: 등록 창에서 저장하면 현재 화면 · 요약 · 보조 영역까지 함께 갱신
  saveFoods();
  renderAll();
  closeModal("foodModal");
  toast(id ? `'${item.name}' 정보를 수정했어요.` : `'${item.name}'을(를) 냉장고에 넣었어요.`);
}
function deleteFood(id) {
  const food = foods.find((f) => f.id === String(id));
  if (!food) return;
  if (!confirm(`'${food.name}'을(를) 삭제할까요?`)) return;
  foods = foods.filter((f) => f.id !== String(id));
  saveFoods();
  renderAll();
  toast(`'${food.name}'을(를) 삭제했어요.`);
}

/* ===== 내 냉장고 ===== */
function setView(v) {
  viewMode = v;
  renderFoods();
}
function renderFoods() {
  // 보관 위치 탭
  const sc = (s) => foods.filter((f) => !s || f.storage === s).length;
  document.getElementById("storageTabs").innerHTML = [
    ["", "전체"],
    ...STORAGES.map((s) => [s, `${STORAGE_ICON[s]} ${s}`]),
  ]
    .map(
      ([v, l]) =>
        `<button class="${storageFilter === v ? "active" : ""}" onclick="storageFilter='${v}';renderFoods()">${l} <span class="cnt">${sc(v)}</span></button>`,
    )
    .join("");
  document
    .querySelectorAll("#viewToggle button")
    .forEach((b) => b.classList.toggle("active", b.dataset.view === viewMode));
  // 상태 필터 (개수 포함)
  const inStorage = foods.filter((f) => !storageFilter || f.storage === storageFilter);
  const stc = (s) => inStorage.filter((f) => !s || expiryInfo(f.expiry).status === s).length;
  document.getElementById("statusFilter").innerHTML = [
    ["", "전체 상태"],
    ["danger", "임박"],
    ["warning", "주의"],
    ["normal", "여유"],
    ["expired", "기한 지남"],
  ]
    .map(([v, l]) => `<option value="${v}">${l} (${stc(v)})</option>`)
    .join("");
  document.getElementById("statusFilter").value = statusFilter;
  document.getElementById("sortSelect").value = sortMode;
  document.getElementById("nameChip").innerHTML = nameFilter
    ? `<span class="filter-chip">검색: ${esc(nameFilter)}<button onclick="nameFilter='';renderFoods()" aria-label="검색 해제">×</button></span>`
    : "";

  const cat = document.getElementById("categoryFilter").value,
    q = nameFilter.toLowerCase();
  const list = inStorage
    .filter(
      (f) =>
        f.name.toLowerCase().includes(q) &&
        (!cat || f.category === cat) &&
        (!statusFilter || expiryInfo(f.expiry).status === statusFilter),
    )
    .sort(
      sortMode === "name"
        ? (a, b) => a.name.localeCompare(b.name, "ko")
        : sortMode === "recent"
          ? (a, b) => Number(b.id) - Number(a.id)
          : (a, b) => daysUntil(a.expiry) - daysUntil(b.expiry),
    );
  const box = document.getElementById("foodContainer");
  if (!list.length) {
    box.innerHTML = `<div class="empty-state"><div class="empty-icon">🥬</div><h3>${foods.length ? "조건에 맞는 식재료가 없어요" : "냉장고가 비어 있어요"}</h3><p>${foods.length ? "보관 위치나 필터를 바꿔보세요." : "식재료를 등록하면 유통기한과 음식 추천을 관리할 수 있어요."}</p>${foods.length ? "" : '<button class="primary-button" onclick="openAddModal()">＋ 식재료 추가하기</button>'}</div>`;
    return;
  }
  if (viewMode === "list") {
    box.innerHTML = `<div class="food-table"><div class="ft-row head"><span>식재료</span><span class="c-cat">카테고리</span><span>보관</span><span class="c-qty">수량</span><span class="c-exp">유통기한</span><span style="text-align:right">남은 기간</span></div>${list
      .map((f) => {
        const i = expiryInfo(f.expiry);
        return `<div class="ft-row st-${i.status}" data-food="${esc(f.id)}" onclick="openFoodPanel('${jsq(f.id)}')"><span class="nm">${foodIconHtml(f)}<span>${esc(f.name)}</span></span><span class="c-cat">${esc(f.category)}</span><span>${esc(f.storage)}</span><span class="c-qty">${esc(f.quantity)}</span><span class="c-exp">${esc(f.expiry.replaceAll("-", "."))}</span><span class="dd">${i.num}</span></div>`;
      })
      .join("")}</div>`;
  } else {
    // 선반 보기: 고른 보관 칸의 색으로 냉장고 안을 그리고, 재료를 선반 위에 올려 둠
    const zone = storageFilter === "냉동" ? "freezer" : storageFilter === "실온" ? "pantry" : "chill";
    box.innerHTML = `<div class="shelf-wall ${zone}"><div class="shelf-grid">${list
      .map((f) => {
        const i = expiryInfo(f.expiry);
        return `<button class="item st-${i.status}" data-food="${esc(f.id)}" onclick="openFoodPanel('${jsq(f.id)}')" aria-label="${esc(f.name)}, ${esc(i.state)} ${esc(i.num)}">
      <span class="item-face" style="background:${(CATEGORY_STYLE[f.category] || CATEGORY_STYLE["기타"])[1]}">${foodEmoji(f)}<span class="item-sticker">${i.status === "expired" ? "지남" : i.num}</span></span>
      <span class="item-name">${esc(f.name)}</span>
      <span class="item-sub">${esc(f.quantity)}${storageFilter ? "" : ` · ${esc(f.storage)}`}</span>
     </button>`;
      })
      .join("")}</div></div>`;
  }
  highlightSelection();
}

/* ===== 음식 추천 ===== */
function normalizeIngredientName(name) {
  const n = String(name || "")
    .replace(/\s/g, "")
    .toLowerCase()
    .replace(/달걀/g, "계란")
    .replace(/쇠고기/g, "소고기");
  return { 파: "대파" }[n] || n;
}
// 재료 이름 비교: 같은 이름, 한쪽이 다른 쪽을 포함(방울토마토↔토마토, 칵테일새우↔새우), 한 글자 재료는 끝 글자 일치(현미밥↔밥)
function ingredientMatch(owned, target) {
  if (!owned || !target) return false;
  if (owned === target) return true;
  if (target.length >= 2 && owned.includes(target)) return true;
  if (owned.length >= 2) return target.includes(owned);
  return target.length <= 4 && target.endsWith(owned);
}
// 유통기한이 지난 재료는 보유 재료에서 제외
function findOwnedFood(ingredient) {
  const target = normalizeIngredientName(ingredient);
  if (!target) return null;
  return (
    foods.find((f) => daysUntil(f.expiry) >= 0 && ingredientMatch(normalizeIngredientName(f.name), target)) ||
    null
  );
}
function isIngredientOwned(i) {
  return Boolean(findOwnedFood(i));
}
function analyzeRecipe(recipe, index) {
  const found = recipe.ingredients.map(findOwnedFood);
  const owned = recipe.ingredients.filter((_, k) => found[k]),
    missing = recipe.ingredients.filter((_, k) => !found[k]);
  const matched = found.filter(Boolean);
  const urgent = matched.some((f) => daysUntil(f.expiry) <= 2),
    warning = matched.some((f) => {
      const d = daysUntil(f.expiry);
      return d >= 3 && d <= 6;
    });
  return {
    recipe,
    index,
    owned,
    missing,
    urgent,
    warning,
    score: owned.length,
    ratio: owned.length / recipe.ingredients.length,
  };
}
// 레시피가 1,000개가 넘으므로 식재료가 바뀔 때만 다시 계산 (날짜가 바뀌어도 다시 계산)
function analyzeAll() {
  const day = todayKey();
  if (analysisCache && analysisVersion === foodsVersion && analysisDay === day) return analysisCache;
  const rank = (r) => r.ratio + (r.urgent ? 0.25 : 0) + (r.warning ? 0.1 : 0);
  analysisCache = recipes
    .map(analyzeRecipe)
    .sort((a, b) => rank(b) - rank(a) || a.missing.length - b.missing.length || b.score - a.score);
  analysisVersion = foodsVersion;
  analysisDay = day;
  return analysisCache;
}
// 추천: 주재료의 40% 이상을 갖고 있거나 3개 이상 갖고 있는 음식
function isRecommended(r) {
  return r.score > 0 && (r.ratio >= 0.4 || r.score >= 3);
}
function getPossibleRecipes() {
  return analyzeAll().filter(isRecommended);
}
function recipeThumb(r, size) {
  const st = size
    ? `style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.52)}px;border-radius:${Math.round(size * 0.3)}px"`
    : "";
  return `<div class="recipe-emoji" ${st}>${r.icon}${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</div>`;
}
function progressColor(r) {
  return r >= 1 ? "var(--primary)" : r >= 0.5 ? "#7cb98f" : "#e0a63c";
}
function recipeTags(item) {
  const { missing, urgent, warning } = item;
  return [
    urgent
      ? '<span class="tag tag-urgent">⏰ 임박 재료 활용</span>'
      : warning
        ? '<span class="tag tag-warning">주의 재료 활용</span>'
        : "",
    !missing.length
      ? '<span class="tag tag-ready">✓ 바로 가능</span>'
      : `<span class="tag tag-need">${missing.length}개 재료 부족</span>`,
  ].join("");
}
function progressHtml(item) {
  return `<div class="progress-wrap"><div class="progress-label"><span>보유 재료</span><span><b>${item.owned.length}</b> / ${item.recipe.ingredients.length}개</span></div><div class="progress"><div style="width:${Math.round(item.ratio * 100)}%;background:${progressColor(item.ratio)}"></div></div></div>`;
}
function needText(item) {
  const m = item.missing;
  if (!m.length) return "지금 바로 만들 수 있어요";
  if (m.length <= 2) return `${m.join(", ")}만 있으면 돼요`;
  return `${m.slice(0, 2).join(", ")} 외 ${m.length - 2}개가 더 필요해요`;
}
function recipeCard(item) {
  const { recipe, index, missing, urgent } = item;
  return `<article class="recipe-tile c4 full-sm" data-recipe="${index}" onclick="openRecipePanel(${index})">
  <div class="tile-photo ${recipe.img ? "" : "no-img"}">${recipe.icon}${recipe.img ? `<img src="${esc(recipe.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}${urgent ? `<span class="tile-sticker">빨리 먹을 재료</span>` : ""}${missing.length ? `<button class="tile-cart" title="부족한 재료 장보기에 담기" aria-label="${esc(recipe.name)} 부족한 재료 장보기에 담기" onclick="event.stopPropagation();addRecipeMissing(${index})">${CART_SVG}</button>` : ""}</div>
  <div class="tile-body">
   <h3>${esc(recipe.name)}</h3>
   <p class="tile-need ${missing.length ? "" : "ready"}">${esc(needText(item))}</p>
   <p class="tile-meta">${esc(recipe.cat)} · 있는 재료 ${item.owned.length}/${recipe.ingredients.length}${recipe.nutri && recipe.nutri.k ? ` · ${recipe.nutri.k}kcal` : ""}</p>
  </div>
 </article>`;
}
function renderRecipes() {
  const all = analyzeAll(),
    possible = all.filter(isRecommended);
  const q = normalizeIngredientName(recipeQuery);
  const inScope = (r) =>
    (!recipeCat || r.recipe.cat === recipeCat) &&
    (!q ||
      normalizeIngredientName(r.recipe.name).includes(q) ||
      r.recipe.ingredients.some((x) => normalizeIngredientName(x).includes(q)));
  const cnt = (list) => list.filter(inScope).length;
  const ready = possible.filter((r) => !r.missing.length),
    urgent = possible.filter((r) => r.urgent);
  const modes = [
    ["all", `추천 ${cnt(possible)}`],
    ["ready", `바로 가능 ${cnt(ready)}`],
    ["urgent", `임박 재료 활용 ${cnt(urgent)}`],
    ["every", `모든 레시피 ${cnt(all)}`],
  ];
  document.getElementById("recipeFilter").innerHTML = modes
    .map(
      ([v, l]) =>
        `<button class="chip-btn ${recipeMode === v ? "active" : ""}" onclick="recipeMode='${v}';recipeLimit=PAGE_SIZE;renderRecipes()">${l}</button>`,
    )
    .join("");
  document.getElementById("recipeCatTabs").innerHTML = [["", "전체"], ...RECIPE_CATS.map((c) => [c, c])]
    .map(
      ([v, l]) =>
        `<button class="${recipeCat === v ? "active" : ""}" onclick="recipeCat='${v}';recipeLimit=PAGE_SIZE;renderRecipes()">${l}</button>`,
    )
    .join("");
  const src =
    recipeMode === "every"
      ? all
      : recipeMode === "ready"
        ? ready
        : recipeMode === "urgent"
          ? urgent
          : possible;
  const list = src.filter(inScope);
  document.getElementById("recipeCount").textContent = list.length
    ? `${list.length}개 중 ${Math.min(recipeLimit, list.length)}개 표시 · 보유 재료가 많고 임박 재료를 쓰는 음식이 먼저 나와요`
    : "";
  const box = document.getElementById("recipeContainer");
  if (!list.length) {
    const none = !possible.length && recipeMode !== "every";
    box.innerHTML = `<div class="empty-state c12"><div class="empty-icon">🍳</div><h3>${none ? "추천할 음식이 아직 없어요" : "해당하는 음식이 없어요"}</h3><p>${none ? "냉장고에 식재료를 등록하거나 '모든 레시피'에서 찾아보세요." : "검색어나 분류를 바꿔보세요."}</p>${none ? '<button class="primary-button" onclick="openAddModal()">식재료 등록하기</button>' : ""}</div>`;
    return;
  }
  box.innerHTML =
    list.slice(0, recipeLimit).map(recipeCard).join("") +
    (list.length > recipeLimit
      ? `<div class="more-wrap"><button class="secondary-button" onclick="recipeLimit+=PAGE_SIZE;renderRecipes()">더 보기 (${list.length - recipeLimit}개 남음)</button></div>`
      : "");
  highlightSelection();
}

/* 레시피 (보조 영역) — 버튼은 아래쪽에 고정 */
function recipePanel(index) {
  const r = recipes[index],
    item = analyzeRecipe(r, index),
    missing = item.missing,
    amt = (k) => r.amounts[k] || k,
    n = r.nutri;
  return {
    title: "레시피",
    body: `
  ${r.img ? `<div class="detail-cover">${r.icon}<img src="${esc(r.img)}" alt="${esc(r.name)} 완성 사진" referrerpolicy="no-referrer" onerror="this.remove()"></div>` : ""}
  <div class="detail-hero">${r.img ? "" : recipeThumb(r)}<div><h2>${esc(r.name)}</h2><p>${esc(r.description)}</p></div></div>
  <div class="tags" style="margin-top:0">${recipeTags(item)}</div>
  ${progressHtml(item)}
  ${n && n.k ? `<div class="nutri"><div><b>${n.k}</b><span>kcal</span></div><div><b>${n.car ?? "-"}g</b><span>탄수화물</span></div><div><b>${n.pro ?? "-"}g</b><span>단백질</span></div><div><b>${n.fat ?? "-"}g</b><span>지방</span></div><div><b>${n.na ?? "-"}</b><span>나트륨mg</span></div></div>` : ""}
  <div class="detail-section">${missing.length ? `<div class="alert-box" style="margin:0">🛒 추가로 준비할 재료: <b>${missing.map(esc).join(", ")}</b></div>` : '<div class="alert-box ok" style="margin:0">✓ 주재료를 모두 가지고 있어요.</div>'}</div>
  <div class="detail-section"><h3>주재료 <small>보유 ${item.owned.length} / ${r.ingredients.length}개</small></h3>
   <ul class="ingredient-list">${r.ingredients
     .map((i) => {
       const f = findOwnedFood(i);
       return `<li class="${f ? "have" : "need"}" title="${esc(amt(i))}">${f ? "✓" : "＋"} ${esc(amt(i))}<small>${f ? expiryInfo(f.expiry).num : "추가 필요"}</small></li>`;
     })
     .join("")}</ul></div>
  ${r.seasonings.length ? `<div class="detail-section"><h3>기본 양념 <small>집에 있는지 확인하세요</small></h3><div class="season-chips">${r.seasonings.map((x) => `<span>${esc(amt(x))}</span>`).join("")}</div></div>` : ""}
  <div class="detail-section"><h3>조리 순서 <small>${r.steps.length}단계</small></h3><ol class="recipe-steps">${r.steps.map((s, k) => `<li><div class="step-body">${esc(s)}${r.stepImgs[k] ? `<img src="${esc(r.stepImgs[k])}" alt="${k + 1}단계 사진" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</div></li>`).join("")}</ol></div>
  ${r.tip ? `<div class="detail-section"><h3>저감 조리 팁</h3><div class="tip-box">💡 ${esc(r.tip)}</div></div>` : ""}
  ${r.src === "mfds" ? '<div class="source-note">출처: 식품의약품안전처 「조리식품의 레시피 DB」 (식품안전나라 공공데이터)</div>' : ""}`,
    foot: `${missing.length ? `<button class="secondary-button" onclick="addRecipeMissing(${index})">🛒 부족한 재료 담기</button>` : ""}<button class="primary-button" onclick="addRecipeToMeal(${index})">📅 식단표에 추가</button>`,
  };
}
function openRecipe(index) {
  openRecipePanel(index);
}
function showRecipesFor(name) {
  recipeQuery = name;
  recipeMode = "every";
  recipeCat = "";
  recipeLimit = PAGE_SIZE;
  showPage("recipePage");
  document.getElementById("recipeSearch").value = name;
  renderRecipes();
}
function addRecipeToMeal(index) {
  pendingMeal = recipes[index].name;
  document.getElementById("addMealName").textContent = "선택한 음식: " + pendingMeal;
  document.getElementById("addMealDate").value = todayKey();
  document.getElementById("addMealModal").classList.add("show");
}
function confirmAddMeal() {
  const date = document.getElementById("addMealDate").value,
    slot = document.getElementById("addMealSlot").value;
  if (!date) {
    toast("날짜를 선택해주세요.");
    return;
  }
  const plan = mealPlans[date] || {};
  if (!plan[slot]) plan[slot] = pendingMeal;
  else if (
    !plan[slot]
      .split(",")
      .map((s) => s.trim())
      .includes(pendingMeal)
  )
    plan[slot] += ", " + pendingMeal;
  mealPlans[date] = plan;
  saveMealPlans();
  closeModal("addMealModal");
  renderHome();
  goMealDate(date);
  toast(`${formatDate(date)} ${SLOT_NAME[slot]}에 추가했어요.`);
}

/* ===== 홈 (대시보드) ===== */
function renderHome() {
  document.getElementById("todayMealDate").textContent = formatDate(todayKey());
  renderMemo();
  renderFridgeViz();

  // 오늘 식단: 색 상자 대신 시간대별 한 줄
  const plan = mealPlans[todayKey()] || {};
  document.getElementById("homeMeals").innerHTML = SLOTS.map(
    (s) =>
      `<button class="meal-line ${s}" onclick="${plan[s] ? `goMealDate(todayKey())` : `openMealModal(todayKey(),'${s}')`}"><span class="when">${SLOT_NAME[s]}</span><span class="what ${plan[s] ? "" : "none"}">${plan[s] ? esc(plan[s]) : "아직 안 정했어요"}</span></button>`,
  ).join("");

  // 지금 있는 재료로 만들 수 있는 음식: 있는 재료와 필요한 재료를 문장으로
  const recs = getPossibleRecipes();
  const recBox = document.getElementById("homeRecs");
  if (!recs.length) {
    recBox.innerHTML = `<p class="plain-empty">재료를 넣으면 만들 수 있는 음식이 여기에 나와요.</p>`;
  } else {
    recBox.innerHTML = recs
      .slice(0, 4)
      .map((r) => {
        const have = r.owned.slice(0, 3).join(", ") + (r.owned.length > 3 ? " 등" : "");
        const need = r.missing.length
          ? `${r.missing.slice(0, 2).join(", ")}${r.missing.length > 2 ? ` 외 ${r.missing.length - 2}개` : ""}만 있으면 돼요`
          : "지금 바로 만들 수 있어요";
        return `<button class="rec-line" data-recipe="${r.index}" onclick="openRecipePanel(${r.index})">${recipeThumb(r.recipe, 52)}<span class="rec-text"><strong>${esc(r.recipe.name)}</strong><span>${esc(have)} 있음 · ${esc(need)}</span></span></button>`;
      })
      .join("");
  }
  highlightSelection();
}
// 받침 유무에 따라 조사 선택 (예: 계란은 / 우유는)
function josa(word, withFinal, withoutFinal) {
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return word + withFinal + "(" + withoutFinal + ")";
  return word + ((c - 0xac00) % 28 ? withFinal : withoutFinal);
}
function whenText(d) {
  if (d < 0) return `${-d}일 지남`;
  if (d === 0) return "오늘까지";
  if (d === 1) return "내일까지";
  if (d === 2) return "모레까지";
  return `${d}일 남음`;
}
/* 냉장고 문에 붙은 손글씨 메모: 먼저 먹거나 정리할 재료 */
function renderMemo() {
  const memo = document.getElementById("homeMemo");
  const t = todayDate();
  const list = foods
    .filter((f) => daysUntil(f.expiry) <= 6)
    .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry));
  const alive = list.filter((f) => daysUntil(f.expiry) >= 0);
  let title;
  if (!foods.length) title = "장 보러 가기!";
  else if (alive.length && daysUntil(alive[0].expiry) <= 2) title = `오늘은 ${alive[0].name}부터!`;
  else if (alive.length) title = `이번 주엔 ${josa(alive[0].name, "을", "를")} 먼저`;
  else if (list.length) title = "냉장고 정리하기";
  else title = "다 넉넉해요 :)";
  const lines = list.slice(0, 4);
  memo.innerHTML = `
    <span class="magnet" aria-hidden="true"></span>
    <p class="memo-date">${t.getMonth() + 1}/${t.getDate()} ${WEEK[t.getDay()]}</p>
    <p class="memo-title">${esc(title)}</p>
    ${
      lines.length
        ? `<ul>${lines
            .map((f) => {
              const d = daysUntil(f.expiry);
              return `<li><button class="${d < 0 ? "gone" : d <= 2 ? "hot" : ""}" data-food="${esc(f.id)}" onclick="openFoodPanel('${jsq(f.id)}')"><span>${esc(f.name)}</span> <em>${d < 0 ? "버리기" : whenText(d)}</em></button></li>`;
            })
            .join("")}</ul>${list.length > 4 ? `<p class="memo-more">그리고 ${list.length - 4}개 더</p>` : ""}`
        : `<p class="memo-more">${foods.length ? "급한 재료 없음" : "산 재료를 넣어 두면 기한을 챙겨 줄게요"}</p>`
    }
    <button class="memo-add" onclick="openAddModal()">＋ 재료 넣기</button>`;
}
function jarHtml(f) {
  const i = expiryInfo(f.expiry);
  const tag = i.status === "expired" ? "지남" : i.num;
  return `<button class="jar ${i.status === "normal" ? "" : i.status}" data-food="${esc(f.id)}" onclick="openFoodPanel('${jsq(f.id)}')" title="${esc(f.name)} · ${esc(i.state)} ${esc(i.num)}" aria-label="${esc(f.name)}, ${esc(i.state)} ${esc(i.num)}"><span class="face">${foodEmoji(f)}</span><span class="tagline">${esc(tag)}</span></button>`;
}
function shelfHtml(list, emptyText, max) {
  if (!list.length) return `<div class="shelf"><span class="shelf-empty">${emptyText}</span></div>`;
  const shown = list.slice(0, max),
    rest = list.length - shown.length;
  return `<div class="shelf">${shown.map(jarHtml).join("")}${rest > 0 ? `<button class="jar more" onclick="goFridge('')" aria-label="${rest}개 더 보기"><span class="face">+${rest}</span><span class="tagline" style="background:var(--ink)">더 보기</span></button>` : ""}</div>`;
}
function renderFridgeViz() {
  const box = document.getElementById("fridgeViz");
  if (!box) return;
  const by = (st) =>
    foods.filter((f) => f.storage === st).sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry));
  const freezer = by("냉동"),
    chill = by("냉장"),
    pantry = by("실온");
  // 냉장 칸은 선반 두 줄: 위 선반에 먼저 먹어야 할 재료가 오도록 정렬된 순서대로 나눔
  const per = 6;
  const top = chill.slice(0, per),
    bottom = chill.slice(per);
  box.innerHTML = `
    <div class="fridge-body">
      <div class="fridge-zone freezer"><span class="zone-name">냉동 ${freezer.length}</span>${shelfHtml(freezer, "얼려 둔 재료가 없어요", per - 1)}</div>
      <div class="fridge-zone chill"><span class="zone-name">냉장 ${chill.length}</span>${shelfHtml(top, "냉장 칸이 비어 있어요", per)}${chill.length > per ? shelfHtml(bottom, "", per - 1) : `<div class="shelf"></div>`}</div>
    </div>
    <span class="fridge-handle top"></span><span class="fridge-handle bottom"></span>
    <div class="pantry"><span class="zone-name">실온 ${pantry.length}</span>${shelfHtml(pantry, "실온 보관 재료가 없어요", per)}</div>`;
}
function updateBanner() {
  const b = document.getElementById("expiryBanner"),
    expired = foods.filter((f) => daysUntil(f.expiry) < 0);
  if (!b) return;
  if (!expired.length) {
    b.innerHTML = "";
    return;
  }
  const names =
    expired
      .slice(0, 3)
      .map((f) => esc(f.name))
      .join(", ") + (expired.length > 3 ? " 외" : "");
  b.innerHTML = `<div class="alert-box danger" style="align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:200px">⚠️ 유통기한이 지난 재료 ${expired.length}개: <b>${names}</b> — 음식 추천에서는 제외돼요.</span><button class="link-button" style="color:inherit" onclick="goFridge('expired')">확인하기 ›</button></div>`;
}
function updateBadges() {
  const urgent = foods.filter((f) => daysUntil(f.expiry) <= 2).length,
    shop = shopList.filter((s) => !s.done).length;
  const fb = document.getElementById("fridgeBadge"),
    sb = document.getElementById("shopBadge");
  fb.style.display = urgent ? "" : "none";
  fb.textContent = urgent;
  sb.style.display = shop ? "" : "none";
  sb.textContent = shop;
}

/* ===== 식단표 (주간 기본 · 월간 전환) ===== */
const KOREAN_HOLIDAYS = {
  "2026-01-01": "신정",
  "2026-03-01": "삼일절",
  "2026-05-05": "어린이날",
  "2026-06-06": "현충일",
  "2026-08-15": "광복절",
  "2026-10-03": "개천절",
  "2026-10-09": "한글날",
  "2026-12-25": "크리스마스",
  "2027-01-01": "신정",
  "2027-03-01": "삼일절",
  "2027-05-05": "어린이날",
  "2027-06-06": "현충일",
  "2027-08-15": "광복절",
  "2027-10-03": "개천절",
  "2027-10-09": "한글날",
  "2027-12-25": "크리스마스",
};
function isCompact() {
  return document.getElementById("content").clientWidth < 640;
}
function setMealView(v) {
  mealView = v;
  renderMeal();
}
function mealChips(plan) {
  return SLOTS.filter((s) => plan[s])
    .map((s) => `<div class="meal-chip ${s}" title="${SLOT_NAME[s]} ${esc(plan[s])}">${esc(plan[s])}</div>`)
    .join("");
}
function renderMeal() {
  const compact = isCompact();
  lastCompact = compact;
  document
    .querySelectorAll("#mealViewToggle button")
    .forEach((b) => b.classList.toggle("active", b.dataset.view === mealView));
  const title = document.getElementById("calendarTitle"),
    body = document.getElementById("mealBody"),
    today = todayKey();
  document.querySelector("#mealPage .legend").style.display = compact ? "none" : "";
  if (mealView === "week" && compact) {
    // 좁은 화면: 하루씩 넘겨 보기
    const k = mealAnchor,
      plan = mealPlans[k] || {};
    selectedMealDate = k;
    title.textContent = (k === today ? "오늘 · " : "") + formatDate(k);
    body.innerHTML = `<div class="day-view">${SLOTS.map((s) => `<button class="dv-slot ${s}" onclick="openMealModal('${k}','${s}')"><span class="slot-label">${SLOT_ICON[s]} ${SLOT_NAME[s]}</span><span class="slot-menu ${plan[s] ? "" : "none"}">${plan[s] ? esc(plan[s]) : "＋ 식단 추가"}</span></button>`).join("")}</div>`;
    return;
  }
  if (mealView === "week") {
    const start = addDays(mealAnchor, -parseKey(mealAnchor).getDay()),
      days = [...Array(7)].map((_, i) => addDays(start, i));
    const s = parseKey(days[0]),
      e = parseKey(days[6]);
    title.textContent = `${s.getFullYear()}년 ${s.getMonth() + 1}월 ${s.getDate()}일 – ${e.getMonth() + 1}월 ${e.getDate()}일`;
    let h = "<div></div>";
    days.forEach((k) => {
      const d = parseKey(k),
        wd = d.getDay(),
        hol = KOREAN_HOLIDAYS[k];
      h += `<button class="wk-head ${wd === 0 || hol ? "sun" : wd === 6 ? "sat" : ""} ${k === today ? "today" : ""} ${k === selectedMealDate && panelState ? "sel" : ""}" onclick="openDayPanel('${k}');renderMeal()"><span class="wd">${WEEK[wd]}</span><b>${d.getDate()}</b>${hol ? `<small>${hol}</small>` : ""}</button>`;
    });
    SLOTS.forEach((sl) => {
      h += `<div class="wk-label ${sl}"><span>${SLOT_ICON[sl]}</span>${SLOT_NAME[sl]}</div>`;
      days.forEach((k) => {
        const menu = (mealPlans[k] || {})[sl],
          sel = k === selectedMealDate && panelState && panelState.type === "day" ? "sel" : "",
          tc = k === today ? "today-col" : "";
        h += menu
          ? `<button class="wk-cell filled ${sl} ${sel}" title="더블클릭하면 편집" onclick="openDayPanel('${k}');renderMeal()" ondblclick="openMealModal('${k}','${sl}')">${esc(menu)}</button>`
          : `<button class="wk-cell blank ${sel} ${tc}" aria-label="${formatDate(k)} ${SLOT_NAME[sl]} 추가" onclick="openMealModal('${k}','${sl}')">＋</button>`;
      });
    });
    body.innerHTML = `<div class="week-grid">${h}</div>`;
    return;
  }
  // 월간
  const a = parseKey(mealAnchor),
    y = a.getFullYear(),
    m = a.getMonth(),
    first = new Date(y, m, 1).getDay(),
    last = new Date(y, m + 1, 0).getDate();
  title.textContent = `${y}년 ${m + 1}월`;
  if (compact) {
    let list = "";
    for (let d = 1; d <= last; d++) {
      const k = dateKey(y, m, d),
        wd = new Date(y, m, d).getDay(),
        plan = mealPlans[k] || {},
        has = plan.breakfast || plan.lunch || plan.dinner;
      list += `<div class="meal-row ${k === today ? "today" : ""}" onclick="openMealModal('${k}')"><div class="d"><b>${d}</b><span>${WEEK[wd]}</span></div><div class="m">${
        has
          ? SLOTS.filter((s) => plan[s])
              .map((s) => `<span class="meal-chip ${s}">${SLOT_NAME[s]} · ${esc(plan[s])}</span>`)
              .join("")
          : '<div class="none">+ 식단 추가</div>'
      }</div></div>`;
    }
    body.innerHTML = `<div class="meal-list">${list}</div>`;
    return;
  }
  let html = WEEK.map((d) => `<div class="calendar-weekday">${d}</div>`).join("");
  for (let i = 0; i < first; i++) html += '<div class="calendar-day empty"></div>';
  for (let d = 1; d <= last; d++) {
    const k = dateKey(y, m, d),
      wd = new Date(y, m, d).getDay(),
      plan = mealPlans[k] || {},
      hol = KOREAN_HOLIDAYS[k],
      has = plan.breakfast || plan.lunch || plan.dinner;
    const cls = [
      wd === 0 || hol ? "sunday" : wd === 6 ? "saturday" : "",
      has ? "has-meal" : "",
      k === today ? "today" : "",
      k === selectedMealDate && panelState ? "selected" : "",
    ]
      .filter(Boolean)
      .join(" ");
    html += `<div class="calendar-day ${cls}" onclick="openDayPanel('${k}');renderMeal()" ondblclick="openMealModal('${k}')"><div class="date-number">${d}</div>${hol ? `<div class="holiday-name">${hol}</div>` : ""}${mealChips(plan)}</div>`;
  }
  body.innerHTML = `<div class="calendar-grid">${html}</div>`;
}
function mealNav(dir) {
  if (mealView === "month") {
    const a = parseKey(mealAnchor);
    mealAnchor = keyOf(new Date(a.getFullYear(), a.getMonth() + dir, 1));
  } else mealAnchor = addDays(mealAnchor, isCompact() ? dir : dir * 7);
  renderMeal();
}
function goToToday() {
  mealAnchor = todayKey();
  selectedMealDate = mealAnchor;
  if (panelState && panelState.type === "day") openDayPanel(mealAnchor);
  renderMeal();
}
function dayPanel(key) {
  const plan = mealPlans[key] || {};
  const slots = SLOTS.map((s) => {
    const menu = plan[s];
    let ings = "";
    if (menu) {
      const used = menu
        .split(",")
        .map((n) => recipes.find((r) => r.name === n.trim()))
        .filter(Boolean)
        .flatMap((r) => r.ingredients);
      if (used.length) ings = `<div class="slot-ings">재료: ${[...new Set(used)].map(esc).join(", ")}</div>`;
    }
    return `<div class="slot ${s}"><div class="slot-label">${SLOT_ICON[s]} ${SLOT_NAME[s]}</div><div class="slot-menu ${menu ? "" : "none"}">${menu ? esc(menu) : "아직 정하지 않았어요"}</div>${ings}</div>`;
  }).join("");
  return {
    title: key === todayKey() ? "오늘의 식단" : "선택한 날의 식단",
    body: `<div class="detail-hero" style="margin-bottom:16px"><div><h2>${formatDate(key)}</h2><p>${KOREAN_HOLIDAYS[key] ? KOREAN_HOLIDAYS[key] + " · " : ""}${SLOTS.filter((s) => plan[s]).length}끼 계획됨</p></div></div>${slots}`,
    foot: `<button class="primary-button" onclick="openMealModal('${key}')">✏️ 식단 편집</button>`,
  };
}
function openMealModal(key, focusSlot) {
  selectedMealDate = key;
  const plan = mealPlans[key] || {};
  document.getElementById("mealDate").textContent = formatDate(key);
  SLOTS.forEach((s) => (document.getElementById(s).value = plan[s] || ""));
  document.getElementById("mealModal").classList.add("show");
  setTimeout(() => document.getElementById(focusSlot || "breakfast").focus(), 50);
}
function saveMealPlan() {
  const plan = {
    breakfast: document.getElementById("breakfast").value.trim(),
    lunch: document.getElementById("lunch").value.trim(),
    dinner: document.getElementById("dinner").value.trim(),
  };
  if (!plan.breakfast && !plan.lunch && !plan.dinner) delete mealPlans[selectedMealDate];
  else mealPlans[selectedMealDate] = plan;
  saveMealPlans();
  closeModal("mealModal");
  renderAll();
  toast("식단을 저장했어요.");
}
function deleteSelectedDayMeals() {
  if (!confirm("이 날짜의 식단을 모두 삭제할까요?")) return;
  delete mealPlans[selectedMealDate];
  saveMealPlans();
  closeModal("mealModal");
  renderAll();
  toast("식단을 삭제했어요.");
}

/* ===== 장보기 목록 ===== */
function shopChanged() {
  saveShop();
  renderShop();
  updateBadges();
  renderPanel();
}
function addToShop(names, forRecipe) {
  let n = 0;
  names.forEach((name) => {
    if (isIngredientOwned(name)) return;
    const ex = shopList.find((s) => s.name === name);
    if (ex) {
      if (forRecipe && !ex.for.includes(forRecipe)) ex.for.push(forRecipe);
      if (ex.done) {
        ex.done = false;
        n++;
      }
      return;
    }
    shopList.push({ name, done: false, for: forRecipe ? [forRecipe] : [] });
    n++;
  });
  shopChanged();
  toast(n ? `${n}개 재료를 장보기 목록에 담았어요.` : "이미 담겨 있거나 보유 중인 재료예요.");
}
function addRecipeMissing(index) {
  const r = recipes[index];
  addToShop(
    r.ingredients.filter((i) => !isIngredientOwned(i)),
    r.name,
  );
}
function addShopManual(e) {
  e.preventDefault();
  const input = document.getElementById("shopInput"),
    name = input.value.trim();
  if (!name) return;
  const ex = shopList.find((s) => s.name === name);
  if (ex && !ex.done) {
    toast(`'${name}'은(는) 이미 담겨 있어요.`);
  } else {
    if (ex) ex.done = false;
    else shopList.push({ name, done: false, for: [] });
    shopChanged();
    toast(
      isIngredientOwned(name) ? `'${name}'을(를) 담았어요. (냉장고에도 있어요)` : `'${name}'을(를) 담았어요.`,
    );
  }
  input.value = "";
  input.focus();
}
function shopItemHtml(s, i) {
  return `<div class="note-line ${s.done ? "done" : ""}"><label><input type="checkbox" ${s.done ? "checked" : ""} onchange="toggleShop(${i})"><span class="box" aria-hidden="true"></span><span class="word">${esc(s.name)}</span></label>${s.for.length ? `<span class="for">${s.for.map(esc).join(", ")}</span>` : ""}<button class="erase" onclick="removeShop(${i})" aria-label="${esc(s.name)} 지우기">×</button></div>`;
}
function renderShop() {
  const indexed = shopList.map((s, i) => [s, i]),
    todo = indexed.filter(([s]) => !s.done),
    done = indexed.filter(([s]) => s.done);
  document.getElementById("shopTodoCount").textContent = todo.length;
  document.getElementById("shopDoneCount").textContent = done.length;
  const groups = {};
  todo.forEach(([s, i]) => {
    const c = guessCategory(s.name);
    (groups[c] = groups[c] || []).push([s, i]);
  });
  document.getElementById("shopTodo").innerHTML = todo.length
    ? categories
        .filter((c) => groups[c])
        .map(
          (c) =>
            `<div class="shop-group"><h3>${c}</h3>${groups[c].map(([s, i]) => shopItemHtml(s, i)).join("")}</div>`,
        )
        .join("")
    : `<p class="note-empty">${shopList.length ? "다 샀어요! 아래에서 냉장고에 넣어 주세요." : "적어 둔 게 없어요."}</p>`;
  document.getElementById("shopDone").innerHTML = done.length
    ? done.map(([s, i]) => shopItemHtml(s, i)).join("")
    : '<p class="note-empty">산 재료에 체크하면 여기로 내려와요.</p>';
  document.getElementById("shopDoneActs").innerHTML = done.length
    ? `<button class="link-button" onclick="clearDone()">지우기</button><button class="primary-button" style="padding:8px 15px;font-size:13.5px" onclick="buyChecked()">냉장고에 넣기</button>`
    : "";
}
function shopPanel() {
  const left = shopList.filter((s) => !s.done).length,
    done = shopList.length - left;
  const byRecipe = {};
  shopList.forEach((s) => {
    (s.for.length ? s.for : ["직접 담은 재료"]).forEach((r) => {
      (byRecipe[r] = byRecipe[r] || []).push(s);
    });
  });
  const keys = Object.keys(byRecipe).sort((a, b) => (a === "직접 담은 재료") - (b === "직접 담은 재료"));
  return {
    title: "음식별 장보기",
    body: `
  <div class="shop-big">${left}<span>개 남음</span></div><p style="font-size:13.5px;color:var(--text-2);margin:2px 0 16px">${shopList.length ? `전체 ${shopList.length}개 중 ${done}개를 샀어요.` : "레시피에서 부족한 재료를 담아보세요."}</p>
  ${
    keys.length
      ? keys
          .map((k) => {
            const rec = recipes.find((r) => r.name === k);
            return `<div class="by-recipe"><h4>${rec ? rec.icon : "📝"} ${esc(k)}</h4><div class="chips-sm">${byRecipe[k].map((s) => `<span class="${s.done ? "done" : ""}">${esc(s.name)}</span>`).join("")}</div></div>`;
          })
          .join("")
      : '<div class="empty-mini">담긴 재료가 없어요.</div>'
  }`,
    foot: done
      ? `<button class="primary-button" onclick="buyChecked()">산 재료 ${done}개 냉장고에 넣기</button>`
      : "",
  };
}
function toggleShop(i) {
  shopList[i].done = !shopList[i].done;
  shopChanged();
}
function removeShop(i) {
  shopList.splice(i, 1);
  shopChanged();
}
function clearDone() {
  shopList = shopList.filter((s) => !s.done);
  shopChanged();
}
function buyChecked() {
  const bought = shopList.filter((s) => s.done);
  if (!bought.length) {
    toast("산 재료를 먼저 체크해주세요.");
    return;
  }
  bought.forEach((s) => addFoodByName(s.name));
  shopList = shopList.filter((s) => !s.done);
  saveFoods();
  saveShop();
  renderAll();
  toast(`${bought.length}개 재료를 냉장고에 넣었어요. 유통기한은 재료별 보통 보관기간으로 넣었으니 확인해 주세요.`);
}

/* ===== 상단 검색 ===== */
function hideSearch() {
  document.getElementById("searchResults").classList.remove("show");
}
function onGlobalSearch() {
  const q = document.getElementById("globalSearch").value.trim(),
    box = document.getElementById("searchResults");
  if (!q) {
    hideSearch();
    return;
  }
  const lq = q.toLowerCase(),
    nq = normalizeIngredientName(q);
  const fs = foods
    .filter((f) => f.name.toLowerCase().includes(lq))
    .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry))
    .slice(0, 5);
  const nameHits = [],
    ingHits = [];
  recipes.forEach((r, i) => {
    if (normalizeIngredientName(r.name).includes(nq)) nameHits.push({ r, i });
    else if (r.ingredients.some((x) => normalizeIngredientName(x).includes(nq))) ingHits.push({ r, i });
  });
  const rs = [...nameHits, ...ingHits].slice(0, 5),
    rTotal = nameHits.length + ingHits.length;
  let h = "";
  if (fs.length)
    h +=
      '<div class="sr-label">내 냉장고</div>' +
      fs
        .map((f) => {
          const i = expiryInfo(f.expiry);
          return `<button class="sr-item" onmousedown="event.preventDefault();pickSearchFood('${jsq(f.id)}')">${foodIconHtml(f)}<div><div>${esc(f.name)}</div><div class="sr-sub">${esc(f.category)} · ${esc(f.storage)}</div></div><span class="sr-right" style="color:var(--${i.status === "normal" ? "ok" : i.status})">${i.num}</span></button>`;
        })
        .join("");
  if (rs.length)
    h +=
      '<div class="sr-label">음식 · 레시피</div>' +
      rs
        .map(
          ({ r, i }) =>
            `<button class="sr-item" onmousedown="event.preventDefault();pickSearchRecipe(${i})">${recipeThumb(r, 32)}<div style="min-width:0"><div>${esc(r.name)}</div><div class="sr-sub">${esc(r.ingredients.slice(0, 6).join(", "))}${r.ingredients.length > 6 ? " …" : ""}</div></div></button>`,
        )
        .join("") +
      (rTotal > rs.length
        ? `<button class="sr-item sr-all" onmousedown="event.preventDefault();clearSearch();showRecipesFor('${jsq(q)}')">레시피 ${rTotal}개 모두 보기 ›</button>`
        : "");
  if (!h) h = `<div class="sr-empty">'${esc(q)}'에 해당하는 식재료나 음식이 없어요.</div>`;
  if (fs.length)
    h += `<button class="sr-item sr-all" onmousedown="event.preventDefault();searchInFridge()">냉장고에서 '${esc(q)}' 모두 보기 ›</button>`;
  box.innerHTML = h;
  box.classList.add("show");
}
function clearSearch() {
  const s = document.getElementById("globalSearch");
  s.value = "";
  s.blur();
  hideSearch();
}
function pickSearchFood(id) {
  clearSearch();
  if (currentPage !== "fridgePage") showPage("fridgePage");
  openFoodPanel(id);
}
function pickSearchRecipe(i) {
  clearSearch();
  if (currentPage !== "recipePage") showPage("recipePage");
  openRecipePanel(i);
}
function searchInFridge() {
  const q = document.getElementById("globalSearch").value.trim();
  clearSearch();
  nameFilter = q;
  storageFilter = "";
  statusFilter = "";
  if (currentPage !== "fridgePage") showPage("fridgePage");
  else renderFoods();
}

/* ===== 영수증 · 음성 등록 ===== */
function guessCategory(name) {
  if (/상추|배추|양파|당근|감자|토마토|오이|마늘|대파|고추(?!장)|김치|두부|버섯|호박|브로콜리|시금치|콩나물|숙주|파프리카|무우|깻잎|부추|가지/.test(name)) return "채소";
  if (/소고기|돼지고기|삼겹살|목살|닭|고기|햄|베이컨|소시지/.test(name)) return "육류";
  if (/새우|오징어|고등어|생선|연어|문어|조개|어묵|멸치|굴(?!소스)|홍합|갈치/.test(name)) return "해산물";
  if (/우유|치즈|요거트|요구르트|버터|계란|달걀/.test(name)) return "유제품";
  if (/사과|배|바나나|딸기|포도|오렌지|귤/.test(name)) return "과일";
  if (/소금|설탕|간장|고추장|된장|식초|참기름|후추|식용유/.test(name)) return "조미료";
  if (/쌀|밥|밀가루|국수|라면|파스타|식빵/.test(name)) return "곡류";
  if (/냉동|만두/.test(name)) return "냉동식품";
  return "기타";
}
function futureDate(days = 7) {
  const d = todayDate();
  d.setDate(d.getDate() + days);
  return keyOf(d);
}
// 영수증 · 음성 · 장보기로 넣는 재료도 재료별 기본 보관기간으로 유통기한을 채움
function addFoodByName(name, quantity = "1개") {
  name = name.trim();
  if (!name) return false;
  const category = guessCategory(name);
  // 배포 직후 예전 파일이 섞여 shelf-life.js가 없어도 등록은 되도록
  const hasTable = typeof suggestShelfLife === "function";
  const storage = hasTable ? suggestStorage(name, defaultStorage(category)) : defaultStorage(category);
  const r = hasTable ? suggestShelfLife(name, storage, category) : null;
  const item = {
    id: String(Date.now() + Math.random()),
    name,
    category,
    storage,
    quantity: quantity || "1개",
    expiry: futureDate(r ? r.days : 7),
  };
  foods.push(item);
  return item;
}
async function scanReceipt() {
  const file = document.getElementById("receiptImage").files[0];
  if (!file) {
    toast("영수증 이미지를 선택해주세요.");
    return;
  }
  const box = document.getElementById("receiptText");
  box.value = "영수증을 읽는 중입니다...";
  try {
    await loadTesseract();
    const result = await Tesseract.recognize(file, "kor+eng");
    box.value = result.data.text.trim();
  } catch (e) {
    box.value = "";
    toast("영수증 인식에 실패했어요. 직접 입력을 이용해주세요.");
  }
}
function addReceiptFoods() {
  const text = document.getElementById("receiptText").value.trim();
  if (!text || text === "영수증을 읽는 중입니다...") {
    toast("먼저 영수증을 읽어주세요.");
    return;
  }
  const lines = text
    .split(/\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^\d+[,.]?\d*원?$/.test(l) && /[가-힣]/.test(l));
  let count = 0;
  lines.forEach((l) => {
    const c = l
      .replace(/[₩,]?\s?\d{1,3}(?:,\d{3})+원?/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (c.length >= 2 && c.length <= 30 && addFoodByName(c)) count++;
  });
  if (!count) {
    toast("식재료 후보를 찾지 못했어요. 직접 입력을 이용해주세요.");
    return;
  }
  saveFoods();
  renderAll();
  closeModal("foodModal");
  toast(`${count}개 항목을 등록했어요. 유통기한은 재료별 보통 보관기간으로 넣었으니 확인해주세요.`);
}
let voiceRecognition = null;
function startVoiceRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    toast("이 브라우저는 음성 인식을 지원하지 않아요. Chrome에서 시도해주세요.");
    return;
  }
  if (voiceRecognition) voiceRecognition.stop();
  voiceRecognition = new SR();
  voiceRecognition.lang = "ko-KR";
  voiceRecognition.continuous = false;
  voiceRecognition.interimResults = false;
  const st = document.getElementById("voiceStatus");
  st.textContent = "듣고 있어요. 식재료와 수량을 말해주세요.";
  voiceRecognition.onresult = (e) => {
    const text = e.results[0][0].transcript;
    const m = text.match(/(\d+(?:\.\d+)?)\s*(개|병|팩|봉|캔|kg|g|그램|킬로|ml|L|리터)/i);
    let name = text,
      q = "1개";
    if (m) {
      q = m[1] + m[2];
      name = text.replace(m[0], "");
    }
    name = name.replace(/추가|넣어|등록/g, "").trim();
    document.getElementById("voiceFoodName").value = name;
    document.getElementById("voiceFoodQuantity").value = q;
    st.textContent = "인식 결과: " + text;
  };
  voiceRecognition.onerror = () => {
    st.textContent = "음성 인식에 실패했어요. 다시 시도해주세요.";
  };
  voiceRecognition.start();
}
function addVoiceFood() {
  const name = document.getElementById("voiceFoodName").value.trim(),
    q = document.getElementById("voiceFoodQuantity").value.trim() || "1개";
  if (!name) {
    toast("먼저 음성 인식을 하거나 이름을 입력해주세요.");
    return;
  }
  const item = addFoodByName(name, q);
  saveFoods();
  renderAll();
  closeModal("foodModal");
  toast(`'${name}'을(를) 등록했어요. 유통기한(${item.expiry.replaceAll("-", ".")})을 확인해주세요.`);
}

/* ===== 시작 ===== */
(function init() {
  const opts = categories.map((c) => `<option>${c}</option>`).join("");
  document.getElementById("categoryFilter").innerHTML = '<option value="">전체</option>' + opts;
  document.getElementById("foodCategory").innerHTML = opts;
  document.getElementById("foodCategory").addEventListener("change", (e) => {
    autoFill.category = false;
    if (!document.getElementById("foodId").value && autoFill.storage)
      document.getElementById("foodStorage").value = defaultStorage(e.target.value);
    autoFillExpiry();
  });
  document.getElementById("foodStorage").addEventListener("change", () => {
    autoFill.storage = false;
    autoFillExpiry();
  });
  document.getElementById("recipeNames").innerHTML = recipes
    .map((r) => `<option value="${esc(r.name)}">`)
    .join("");
  ["foodModal", "mealModal", "addMealModal"].forEach((id) =>
    document.getElementById(id).addEventListener("click", (e) => {
      if (e.target === e.currentTarget) closeModal(id);
    }),
  );
  const gs = document.getElementById("globalSearch");
  gs.addEventListener("input", onGlobalSearch);
  gs.addEventListener("focus", onGlobalSearch);
  gs.addEventListener("blur", () => setTimeout(hideSearch, 120));
  gs.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && gs.value.trim()) searchInFridge();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const open = document.querySelectorAll(".modal-overlay.show");
    if (open.length) {
      open.forEach((m) => m.classList.remove("show"));
      return;
    }
    if (document.getElementById("searchResults").classList.contains("show")) {
      clearSearch();
      return;
    }
    if (panelState) closePanel();
  });
  // 보조 영역이 열리고 닫히거나 창 크기가 바뀌어 본문 폭이 달라지면 식단표 구성을 다시 계산
  let t;
  new ResizeObserver(() => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (currentPage === "mealPage" && isCompact() !== lastCompact) renderMeal();
    }, 80);
  }).observe(document.getElementById("content"));
})();
function renderAll() {
  renderFoods();
  renderRecipes();
  renderHome();
  renderMeal();
  renderShop();
  updateBanner();
  updateBadges();
  renderPanel();
}
renderAll();

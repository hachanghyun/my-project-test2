// 상품 목록
const PRODUCTS = [
  { id: 'salt', name: '소금빵', price: 3200, type: 'bread', image: 'images/bread1.jpg' },
  { id: 'wheat', name: '통밀식빵', price: 6500, type: 'bread' },
  { id: 'redbean', name: '단팥빵', price: 2800, type: 'bread' },
  { id: 'americano', name: '아메리카노', price: 3500, type: 'drink' },
  { id: 'milk', name: '우유', price: 2500, type: 'drink' },
];

const STORAGE_KEY = 'dalgom-cart';
const LIKES_KEY = 'dalgom-likes';

// 장바구니: { 상품id: 수량 }
let cart = loadCart();
// 찜: [상품id, ...]
let likes = loadLikes();

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (e) {
    // 저장이 안 되는 환경이면 그냥 넘어간다
  }
}

function loadLikes() {
  try {
    const saved = JSON.parse(localStorage.getItem(LIKES_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (e) {
    return [];
  }
}

function saveLikes() {
  try {
    localStorage.setItem(LIKES_KEY, JSON.stringify(likes));
  } catch (e) {
    // 저장이 안 되는 환경이면 그냥 넘어간다
  }
}

function won(n) {
  return n.toLocaleString('ko-KR') + '원';
}

function findProduct(id) {
  return PRODUCTS.find(p => p.id === id);
}

// 사진이 없을 때 대신 보여 줄 칸
function makePhotoPlaceholder(text) {
  const div = document.createElement('div');
  div.className = 'photo-placeholder';
  div.textContent = text;
  return div;
}

// 상품 목록 그리기
function renderProducts() {
  const lists = {
    bread: document.getElementById('bread-list'),
    drink: document.getElementById('drink-list'),
  };

  PRODUCTS.forEach(p => {
    const li = document.createElement('li');
    li.className = 'product';

    if (p.image) {
      const img = document.createElement('img');
      img.src = p.image;
      img.alt = p.name;
      img.className = 'photo';
      img.onerror = () => img.replaceWith(makePhotoPlaceholder(p.name + ' 사진'));
      li.appendChild(img);
    } else {
      li.appendChild(makePhotoPlaceholder('사진 준비 중'));
    }

    const info = document.createElement('div');
    info.className = 'product-info';
    info.innerHTML = `<div class="product-name">${p.name}</div><div class="product-price">${won(p.price)}</div>`;
    li.appendChild(info);

    const likeBtn = document.createElement('button');
    likeBtn.className = 'like-btn';
    likeBtn.dataset.id = p.id;
    likeBtn.addEventListener('click', () => toggleLike(p.id));
    li.appendChild(likeBtn);

    const btn = document.createElement('button');
    btn.className = 'btn btn-primary';
    btn.textContent = '담기';
    btn.addEventListener('click', () => {
      addToCart(p.id);
      btn.textContent = '담았어요';
      btn.classList.add('added');
      setTimeout(() => {
        btn.textContent = '담기';
        btn.classList.remove('added');
      }, 900);
    });
    li.appendChild(btn);

    lists[p.type].appendChild(li);
  });
}

// 찜 누르기 / 풀기
function toggleLike(id) {
  likes = likes.includes(id) ? likes.filter(x => x !== id) : [...likes, id];
  saveLikes();
  renderLikes();
}

// 하트 모양과 '찜한 상품' 문구 그리기
function renderLikes() {
  document.querySelectorAll('.like-btn').forEach(btn => {
    const product = findProduct(btn.dataset.id);
    const liked = likes.includes(product.id);
    btn.textContent = liked ? '♥' : '♡';
    btn.classList.toggle('liked', liked);
    btn.setAttribute('aria-pressed', liked);
    btn.setAttribute('aria-label', `${product.name} 찜하기`);
  });

  const names = likes.map(findProduct).filter(Boolean).map(p => p.name);
  document.getElementById('like-summary').textContent = names.length
    ? `♥ 찜한 상품 : ${names.join(', ')}`
    : '♡ 마음에 드는 빵은 하트를 눌러 찜해 두세요.';
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  saveCart();
  renderCart();
}

function changeQty(id, diff) {
  cart[id] = (cart[id] || 0) + diff;
  if (cart[id] <= 0) delete cart[id];
  saveCart();
  renderCart();
}

function cartItems() {
  return Object.keys(cart)
    .map(id => ({ product: findProduct(id), qty: cart[id] }))
    .filter(item => item.product);
}

function cartTotal() {
  return cartItems().reduce((sum, item) => sum + item.product.price * item.qty, 0);
}

// 장바구니 그리기
function renderCart() {
  const list = document.getElementById('cart-list');
  const items = cartItems();
  list.innerHTML = '';

  items.forEach(({ product, qty }) => {
    const li = document.createElement('li');
    li.className = 'cart-item';
    li.innerHTML = `
      <span class="cart-item-name">${product.name}</span>
      <span class="qty">
        <button aria-label="${product.name} 하나 빼기">−</button>
        <span>${qty}</span>
        <button aria-label="${product.name} 하나 더하기">+</button>
      </span>
      <span class="cart-item-sum">${won(product.price * qty)}</span>
    `;
    const [minus, plus] = li.querySelectorAll('button');
    minus.addEventListener('click', () => changeQty(product.id, -1));
    plus.addEventListener('click', () => changeQty(product.id, 1));
    list.appendChild(li);
  });

  document.getElementById('cart-empty').hidden = items.length > 0;
  document.getElementById('cart-total').textContent = won(cartTotal());
  document.getElementById('checkout-btn').disabled = items.length === 0;
}

// 체험 결제: 확인 창 → 완료 창
const modal = document.getElementById('modal');
const confirmView = document.getElementById('confirm-view');
const doneView = document.getElementById('done-view');

function openConfirm() {
  const list = document.getElementById('confirm-list');
  list.innerHTML = '';
  cartItems().forEach(({ product, qty }) => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${product.name} × ${qty}</span><span>${won(product.price * qty)}</span>`;
    list.appendChild(li);
  });
  document.getElementById('confirm-total').textContent = won(cartTotal());
  confirmView.hidden = false;
  doneView.hidden = true;
  modal.hidden = false;
}

function completeOrder() {
  cart = {};
  saveCart();
  renderCart();
  confirmView.hidden = true;
  doneView.hidden = false;
}

function closeModal() {
  modal.hidden = true;
}

document.getElementById('checkout-btn').addEventListener('click', openConfirm);
document.getElementById('cancel-btn').addEventListener('click', closeModal);
document.getElementById('confirm-btn').addEventListener('click', completeOrder);
document.getElementById('close-btn').addEventListener('click', closeModal);

// 체험 데이터 지우기
document.getElementById('reset-btn').addEventListener('click', () => {
  if (!confirm('장바구니·찜 등 이 사이트에 저장된 체험 데이터를 모두 지울까요?')) return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LIKES_KEY);
  } catch (e) {}
  cart = {};
  likes = [];
  renderCart();
  renderLikes();
  alert('체험 데이터를 지웠어요.');
});

// 맨 위 큰 사진이 없으면 빈 칸으로 바꾼다
const heroImg = document.getElementById('hero-img');
function heroFallback() {
  heroImg.replaceWith(makePhotoPlaceholder('진열대 사진 자리 (images/main.jpg)'));
}
if (heroImg.complete && heroImg.naturalWidth === 0) {
  heroFallback();
} else {
  heroImg.addEventListener('error', heroFallback);
}

renderProducts();
renderLikes();
renderCart();

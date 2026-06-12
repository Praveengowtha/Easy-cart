// ===========================
// EASYCART - MAIN APPLICATION
// ===========================

// Safety guard: if products.js failed to parse, define empty fallbacks
if (typeof CATEGORIES === 'undefined') { window.CATEGORIES = []; console.error('EasyCart: CATEGORIES not loaded — check products.js for syntax errors!'); }
if (typeof PRODUCTS === 'undefined') { window.PRODUCTS = []; console.error('EasyCart: PRODUCTS not loaded — check products.js for syntax errors!'); }

// Catch all uncaught errors
window.onerror = function(msg, src, line, col, err) {
  console.error('EasyCart Error:', msg, 'at', src, 'line', line);
};

// ===== USER-SCOPED STORAGE =====
function getCurrentUserId() {
  return (state.user && state.user.email) ? state.user.email.toLowerCase() : 'guest';
}
function userKey(base) {
  return `${base}_${getCurrentUserId()}`;
}
function loadUserData() {
  state.cart = JSON.parse(localStorage.getItem(userKey('easycart_cart')) || '[]');
  state.wishlist = JSON.parse(localStorage.getItem(userKey('easycart_wishlist')) || '[]');
  state.orders = JSON.parse(localStorage.getItem(userKey('easycart_orders')) || '[]');
}
function saveCart() {
  localStorage.setItem(userKey('easycart_cart'), JSON.stringify(state.cart));
}
function saveWishlist() {
  localStorage.setItem(userKey('easycart_wishlist'), JSON.stringify(state.wishlist));
}
function saveOrders() {
  localStorage.setItem(userKey('easycart_orders'), JSON.stringify(state.orders));
}

// ===== STATE =====
const state = {
  cart: [],
  wishlist: [],
  orders: [],
  currentPage: 'home',
  currentCategory: 'all',
  currentProducts: [],
  currentView: 'grid',
  currentSortBy: 'popular',
  priceFilter: { min: 0, max: 999999 },
  ratingFilter: 0,
  discountFilter: 0,
  inStockOnly: false,
  currentPage_products: 1,
  productsPerPage: 24,
  currentOrderBill: null,
  currentSlide: 0,
  searchQuery: '',
  user: JSON.parse(localStorage.getItem('easycart_user') || sessionStorage.getItem('easycart_user') || 'null'),
};
loadUserData();

// ===== INIT =====
window.addEventListener('DOMContentLoaded', () => {
  initLoadingScreen();
});

function initLoadingScreen() {
  const ring = document.getElementById('ringProgress');
  const percentEl = document.getElementById('loadingPercent');
  const text = document.getElementById('loadingText');
  const tipEl = document.getElementById('loadingTip');

  const RADIUS = 52;
  const CIRC = 2 * Math.PI * RADIUS;
  ring.style.strokeDasharray = `${CIRC}`;
  ring.style.strokeDashoffset = `${CIRC}`;

  const messages = [
    'Loading amazing deals...',
    'Fetching products...',
    'Setting up your store...',
    'Personalizing your feed...',
    'Almost ready...',
    'Welcome to EasyCart!'
  ];

  const tips = [
    '✨ Tip: Add items to your wishlist to track price drops',
    '🚚 Tip: Free delivery on orders above ₹499',
    '🔒 Tip: All payments are 100% secure & encrypted',
    "🔥 Tip: Check Today's Deals for flash discounts",
    '↩️ Tip: Enjoy 30-day hassle-free returns',
    '🎉 Tip: Subscribe to our newsletter for exclusive offers'
  ];
  tipEl.textContent = tips[Math.floor(Math.random() * tips.length)];
  let tipIdx = 0;
  const tipInterval = setInterval(() => {
    tipIdx = (tipIdx + 1) % tips.length;
    tipEl.style.opacity = '0';
    setTimeout(() => { tipEl.textContent = tips[tipIdx]; tipEl.style.opacity = '1'; }, 300);
  }, 1800);

  let progress = 0;
  let msgIdx = 0;

  const interval = setInterval(() => {
    progress += Math.random() * 18 + 7;
    if (progress > 100) progress = 100;

    const offset = CIRC - (progress / 100) * CIRC;
    ring.style.strokeDashoffset = `${offset}`;
    percentEl.textContent = Math.floor(progress) + '%';

    if (progress >= 15 && msgIdx < 1) { text.textContent = messages[1]; msgIdx = 1; }
    if (progress >= 35 && msgIdx < 2) { text.textContent = messages[2]; msgIdx = 2; }
    if (progress >= 55 && msgIdx < 3) { text.textContent = messages[3]; msgIdx = 3; }
    if (progress >= 78 && msgIdx < 4) { text.textContent = messages[4]; msgIdx = 4; }
    if (progress >= 96 && msgIdx < 5) { text.textContent = messages[5]; msgIdx = 5; }

    if (progress >= 100) {
      clearInterval(interval);
      clearInterval(tipInterval);
      setTimeout(() => {
        const loadingScreen = document.getElementById('loadingScreen');
        loadingScreen.classList.add('fade-out');
        setTimeout(() => {
          loadingScreen.style.display = 'none';
          document.getElementById('app').classList.remove('hidden');
          initApp();
        }, 700);
      }, 350);
    }
  }, 180);
}

function initApp() {
  try { renderCategoriesGrid(); }   catch(e) { console.error('renderCategoriesGrid:', e); }
  try { renderFeaturedProducts(); } catch(e) { console.error('renderFeaturedProducts:', e); }
  try { renderTopSelling(); }       catch(e) { console.error('renderTopSelling:', e); }
  try { renderCategoryFilters(); }  catch(e) { console.error('renderCategoryFilters:', e); }
  updateBadges();
  try { initSlider(); }             catch(e) { console.error('initSlider:', e); }
  initDealTimer();
  showPage('home');
  initScrollTopBtn();
  initSearchSuggestions();
  try { showPaymentForm('card'); }  catch(e) {}
  try { renderCheckoutSummary(); }  catch(e) {}
  try { generateAuthParticles(); }  catch(e) {}
  updateLoginUI();
  console.log('✅ EasyCart ready | Products:', PRODUCTS.length, '| Categories:', CATEGORIES.length);
}

// ===== NAVIGATION =====
function showPage(pageName) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + pageName);
  if (target) {
    target.classList.add('active');
    state.currentPage = pageName;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Mobile filter button visibility
    const mfBtn = document.getElementById('mobileFilterBtn');
    if (mfBtn) mfBtn.style.display = pageName === 'products' ? 'flex' : 'none';

    // Page-specific renders
    switch (pageName) {
      case 'cart': renderCart(); break;
      case 'wishlist': renderWishlist(); break;
      case 'orders': renderOrders(); break;
      case 'account': renderAccountContent('profile'); break;
      case 'checkout': renderCheckoutSummary(); break;
    }
  }
}

function filterCategory(cat) {
  state.currentCategory = cat;
  state.currentProducts = getProductsByCategory(cat);
  state.currentSortBy = 'popular';
  state.currentPage_products = 1;
  clearFilters(true);
  renderProductsPage();
  showPage('products');
}

function showAllProducts() {
  state.currentCategory = 'all';
  state.currentProducts = [...PRODUCTS];
  state.currentSortBy = 'popular';
  state.currentPage_products = 1;
  clearFilters(true);
  renderProductsPage();
  showPage('products');
}

function showDeals() {
  state.currentCategory = 'deals';
  state.currentProducts = PRODUCTS.filter(p => p.discount >= 30).sort((a, b) => b.discount - a.discount);
  state.currentPage_products = 1;
  renderProductsPage();
  showPage('products');
}

// ===== HERO SLIDER =====
function initSlider() {
  const slides = document.querySelectorAll('.hero-slide');
  const dotsContainer = document.getElementById('sliderDots');

  // Create dots
  slides.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.className = 'slider-dot' + (i === 0 ? ' active' : '');
    dot.onclick = () => goToSlide(i);
    dotsContainer.appendChild(dot);
  });

  // Auto-play
  setInterval(() => {
    state.currentSlide = (state.currentSlide + 1) % slides.length;
    updateSlider();
  }, 5000);
}

function updateSlider() {
  const slider = document.getElementById('heroSlider');
  slider.style.transform = `translateX(-${state.currentSlide * 100}%)`;
  document.querySelectorAll('.slider-dot').forEach((d, i) => {
    d.classList.toggle('active', i === state.currentSlide);
  });
}

function nextSlide() {
  const count = document.querySelectorAll('.hero-slide').length;
  state.currentSlide = (state.currentSlide + 1) % count;
  updateSlider();
}

function prevSlide() {
  const count = document.querySelectorAll('.hero-slide').length;
  state.currentSlide = (state.currentSlide - 1 + count) % count;
  updateSlider();
}

function goToSlide(i) {
  state.currentSlide = i;
  updateSlider();
}

// ===== DEAL TIMER =====
function initDealTimer() {
  let h = 8, m = 45, s = 30;
  setInterval(() => {
    s--;
    if (s < 0) { s = 59; m--; }
    if (m < 0) { m = 59; h--; }
    if (h < 0) { h = 23; m = 59; s = 59; }
    document.getElementById('dealHours').textContent = String(h).padStart(2, '0');
    document.getElementById('dealMins').textContent = String(m).padStart(2, '0');
    document.getElementById('dealSecs').textContent = String(s).padStart(2, '0');
  }, 1000);
}

// ===== RENDER CATEGORIES =====
function renderCategoriesGrid() {
  const grid = document.getElementById('categoriesGrid');
  if (!grid) { console.warn('categoriesGrid element not found'); return; }
  if (!CATEGORIES || !CATEGORIES.length) {
    grid.innerHTML = '<p style="padding:20px;color:#9ca3af">Categories unavailable</p>';
    return;
  }
  grid.innerHTML = CATEGORIES.map(cat => `
    <div class="category-card" onclick="filterCategory('${cat.id}')">
      <div class="cat-icon">${cat.icon}</div>
      <div class="cat-name">${cat.name}</div>
      <div class="cat-count">${cat.count}+ Products</div>
    </div>
  `).join('');
}

// ===== RENDER PRODUCTS =====
function renderProductCard(product, mini = false) {
  const inWishlist = state.wishlist.includes(product.id);
  const outOfStock = !product.stock;
  const fallbackImg = `https://picsum.photos/seed/ec${product.id}/400/400`;
  return `
    <div class="product-card ${outOfStock ? 'out-of-stock' : ''}" onclick="showProductDetail(${product.id})">
      <div class="product-card-img-wrap">
        <img src="${product.image}" alt="${product.name}" loading="lazy"
             onerror="this.onerror=null;this.src='${fallbackImg}'"/>
        ${product.badge ? `<div class="product-badge badge-${product.badge}">${product.badge.toUpperCase()}</div>` : ''}
        <div class="product-card-actions">
          <button class="card-action-btn ${inWishlist ? 'active' : ''}" onclick="event.stopPropagation(); toggleWishlist(${product.id})" title="Wishlist">
            ${inWishlist ? '❤️' : '🤍'}
          </button>
          <button class="card-action-btn" onclick="event.stopPropagation(); openQuickView(${product.id})" title="Quick View">👁️</button>
          <button class="card-action-btn" onclick="event.stopPropagation(); shareProduct(${product.id})" title="Share">🔗</button>
        </div>
        ${!outOfStock ? `<div class="quick-add-overlay" onclick="event.stopPropagation(); addToCart(${product.id})">+ Quick Add to Cart</div>` : '<div class="quick-add-overlay">Out of Stock</div>'}
      </div>
      <div class="product-card-info">
        <div class="product-card-brand">${product.brand}</div>
        <div class="product-card-name">${product.name}</div>
        <div class="product-card-rating">
          <span class="stars">${generateStars(product.rating)}</span>
          <span class="rating-count">(${product.reviews.toLocaleString()})</span>
        </div>
        <div class="product-card-price">
          <span class="price-current">${formatPrice(product.price)}</span>
          ${product.originalPrice > product.price ? `<span class="price-original">${formatPrice(product.originalPrice)}</span>` : ''}
          ${product.discount > 0 ? `<span class="price-discount">${product.discount}% off</span>` : ''}
        </div>
      </div>
      <div class="product-card-footer">
        <button class="btn-add-cart" onclick="event.stopPropagation(); addToCart(${product.id})" ${outOfStock ? 'disabled' : ''}>
          ${outOfStock ? 'Out of Stock' : '🛒 Add to Cart'}
        </button>
        <button class="btn-buy-now" onclick="event.stopPropagation(); buyNow(${product.id})">⚡</button>
      </div>
    </div>
  `;
}

function renderFeaturedProducts() {
  const grid = document.getElementById('featuredProducts');
  if (!grid) return;
  const featured = getFeaturedProducts(16);
  grid.innerHTML = featured.map(p => renderProductCard(p)).join('');
}

function renderTopSelling() {
  const grid = document.getElementById('topSellingProducts');
  if (!grid) return;
  const top = getTopSellingProducts(16);
  grid.innerHTML = top.map(p => renderProductCard(p)).join('');
}

function sortProducts(sortBy, btn) {
  state.currentSortBy = sortBy;
  document.querySelectorAll('.sort-tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const grid = document.getElementById('topSellingProducts');
  if (!grid) return;
  let sorted = [...PRODUCTS];
  sorted = applySort(sorted, sortBy);
  grid.innerHTML = sorted.slice(0, 16).map(p => renderProductCard(p)).join('');
}

function applySort(products, sortBy) {
  return [...products].sort((a, b) => {
    switch (sortBy) {
      case 'price-low': return a.price - b.price;
      case 'price-high': return b.price - a.price;
      case 'rating': return b.rating - a.rating;
      case 'newest': return b.id - a.id;
      case 'discount': return b.discount - a.discount;
      case 'popular':
      default: return b.reviews - a.reviews;
    }
  });
}

// ===== PRODUCTS PAGE =====
function renderCategoryFilters() {
  const container = document.getElementById('categoryFilters');
  if (!container) return;
  container.innerHTML = CATEGORIES.map(cat => `
    <label class="filter-option">
      <input type="checkbox" value="${cat.id}" onchange="applyCategoryFilter()"/>
      ${cat.icon} ${cat.name}
    </label>
  `).join('');
}

function renderProductsPage() {
  let products = getFilteredProducts();
  products = applySort(products, state.currentSortBy);

  // Pagination
  const total = products.length;
  const start = (state.currentPage_products - 1) * state.productsPerPage;
  const paginated = products.slice(start, start + state.productsPerPage);

  const grid = document.getElementById('productsGrid');
  if (grid) {
    grid.className = `products-grid${state.currentView === 'list' ? ' list-view' : ''}`;
    if (paginated.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:#9ca3af;">
        <div style="font-size:4rem;margin-bottom:16px">🔍</div>
        <h3 style="font-size:1.3rem;color:#374151;margin-bottom:8px">No products found</h3>
        <p>Try adjusting your filters or search terms</p>
        <button onclick="clearFilters()" style="margin-top:16px;padding:10px 24px;background:#f97316;color:white;border-radius:8px;font-weight:600;">Clear Filters</button>
      </div>`;
    } else {
      grid.innerHTML = paginated.map(p => renderProductCard(p)).join('');
    }
  }

  // Count
  const count = document.getElementById('productsCount');
  if (count) count.innerHTML = `Showing <strong>${start + 1}–${Math.min(start + state.productsPerPage, total)}</strong> of <strong>${total}</strong> products`;

  renderPagination(total);
}

function getFilteredProducts() {
  let products = state.currentProducts.length > 0 ? state.currentProducts : [...PRODUCTS];

  // Category filter
  const checkedCats = Array.from(document.querySelectorAll('#categoryFilters input:checked')).map(cb => cb.value);
  if (checkedCats.length > 0) {
    products = products.filter(p => checkedCats.includes(p.category));
  }

  // Price filter
  products = products.filter(p => p.price >= state.priceFilter.min && p.price <= state.priceFilter.max);

  // Rating filter
  if (state.ratingFilter > 0) {
    products = products.filter(p => p.rating >= state.ratingFilter);
  }

  // Discount filter
  if (state.discountFilter > 0) {
    products = products.filter(p => p.discount >= state.discountFilter);
  }

  // In stock filter
  if (state.inStockOnly) {
    products = products.filter(p => p.stock);
  }

  return products;
}

function renderPagination(total) {
  const pag = document.getElementById('pagination');
  if (!pag) return;
  const totalPages = Math.ceil(total / state.productsPerPage);
  if (totalPages <= 1) { pag.innerHTML = ''; return; }

  let btns = '';
  btns += `<button class="page-btn${state.currentPage_products === 1 ? ' disabled' : ''}" onclick="goToPage(${state.currentPage_products - 1})">‹</button>`;
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= state.currentPage_products - 2 && i <= state.currentPage_products + 2)) {
      btns += `<button class="page-btn${i === state.currentPage_products ? ' active' : ''}" onclick="goToPage(${i})">${i}</button>`;
    } else if (i === state.currentPage_products - 3 || i === state.currentPage_products + 3) {
      btns += `<button class="page-btn disabled" style="pointer-events:none">...</button>`;
    }
  }
  btns += `<button class="page-btn${state.currentPage_products === totalPages ? ' disabled' : ''}" onclick="goToPage(${state.currentPage_products + 1})">›</button>`;
  pag.innerHTML = btns;
}

function goToPage(page) {
  const total = getFilteredProducts().length;
  const totalPages = Math.ceil(total / state.productsPerPage);
  if (page < 1 || page > totalPages) return;
  state.currentPage_products = page;
  renderProductsPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== FILTERS =====
function applyCategoryFilter() { state.currentPage_products = 1; renderProductsPage(); }

function applyPriceFilter() {
  const min = parseFloat(document.getElementById('priceMin').value) || 0;
  const max = parseFloat(document.getElementById('priceMax').value) || 999999;
  state.priceFilter = { min, max };
  state.currentPage_products = 1;
  renderProductsPage();
}

function syncPriceSlider(val) {
  document.getElementById('priceMax').value = val;
  state.priceFilter.max = parseFloat(val);
  state.currentPage_products = 1;
  renderProductsPage();
}

function applyRatingFilter() {
  const checked = Array.from(document.querySelectorAll('input[onchange="applyRatingFilter()"]:checked'));
  state.ratingFilter = checked.length > 0 ? Math.min(...checked.map(c => parseFloat(c.value))) : 0;
  state.currentPage_products = 1;
  renderProductsPage();
}

function applyDiscountFilter() {
  const checked = Array.from(document.querySelectorAll('input[onchange="applyDiscountFilter()"]:checked'));
  state.discountFilter = checked.length > 0 ? Math.max(...checked.map(c => parseFloat(c.value))) : 0;
  state.currentPage_products = 1;
  renderProductsPage();
}

function applyAvailabilityFilter() {
  state.inStockOnly = document.getElementById('inStockFilter').checked;
  state.currentPage_products = 1;
  renderProductsPage();
}

function applySortFromSelect() {
  state.currentSortBy = document.getElementById('sortSelect').value;
  state.currentPage_products = 1;
  renderProductsPage();
}

function clearFilters(silent = false) {
  state.priceFilter = { min: 0, max: 999999 };
  state.ratingFilter = 0;
  state.discountFilter = 0;
  state.inStockOnly = false;
  document.querySelectorAll('#categoryFilters input').forEach(cb => cb.checked = false);
  document.querySelectorAll('input[onchange="applyRatingFilter()"]').forEach(cb => cb.checked = false);
  document.querySelectorAll('input[onchange="applyDiscountFilter()"]').forEach(cb => cb.checked = false);
  const inStock = document.getElementById('inStockFilter');
  if (inStock) inStock.checked = false;
  const pMin = document.getElementById('priceMin');
  const pMax = document.getElementById('priceMax');
  if (pMin) pMin.value = '';
  if (pMax) pMax.value = '';
  if (!silent) { state.currentPage_products = 1; renderProductsPage(); }
}

function setView(view) {
  state.currentView = view;
  document.getElementById('gridViewBtn').classList.toggle('active', view === 'grid');
  document.getElementById('listViewBtn').classList.toggle('active', view === 'list');
  renderProductsPage();
}

function toggleMobileFilter() {
  const sidebar = document.getElementById('filtersSidebar');
  sidebar.classList.toggle('open');
}

// ===== SEARCH =====
function handleSearch() {
  const q = document.getElementById('searchInput').value.trim();
  const suggs = document.getElementById('searchSuggestions');
  if (!q || q.length < 2) { suggs.classList.add('hidden'); return; }

  const results = searchProducts(q).slice(0, 8);
  if (results.length === 0) { suggs.classList.add('hidden'); return; }

  suggs.innerHTML = results.map(p => `
    <div class="suggestion-item" onclick="showProductDetail(${p.id})">
      <span class="sug-icon">🔍</span>
      <span>${highlight(p.name, q)}</span>
      <span class="sug-category">${CATEGORIES.find(c => c.id === p.category)?.name || p.category}</span>
    </div>
  `).join('');
  suggs.classList.remove('hidden');
}

function highlight(text, q) {
  const regex = new RegExp(`(${q})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}

function handleSearchKeydown(e) {
  if (e.key === 'Enter') performSearch();
  if (e.key === 'Escape') document.getElementById('searchSuggestions').classList.add('hidden');
}

function performSearch() {
  const q = document.getElementById('searchInput').value.trim();
  document.getElementById('searchSuggestions').classList.add('hidden');
  if (!q) return;
  state.searchQuery = q;
  state.currentProducts = searchProducts(q);
  state.currentCategory = 'search';
  state.currentPage_products = 1;
  clearFilters(true);
  renderProductsPage();
  showPage('products');
}

function filterBySearchCategory() {
  const cat = document.getElementById('searchCategory').value;
  if (cat !== 'all') filterCategory(cat);
}

function initSearchSuggestions() {
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-search')) {
      document.getElementById('searchSuggestions').classList.add('hidden');
    }
  });
}

// ===== PRODUCT DETAIL =====
function showProductDetail(id) {
  const product = getProductById(id);
  if (!product) return;
  document.getElementById('searchSuggestions').classList.add('hidden');

  const related = getRelatedProducts(product, 6);
  const cat = CATEGORIES.find(c => c.id === product.category);
  const inWishlist = state.wishlist.includes(product.id);
  const qty = 1;

  // Multiple images (simulated with query params)
  const images = [
    product.image,
    product.image + '&q=70',
    product.image + '&q=65',
    product.image + '&q=60',
  ];

  document.getElementById('productDetailContent').innerHTML = `
    <div class="breadcrumb">
      <span class="breadcrumb-item" onclick="showPage('home')" style="cursor:pointer">Home</span>
      <span class="breadcrumb-sep">›</span>
      <span class="breadcrumb-item" onclick="filterCategory('${product.category}')" style="cursor:pointer">${cat?.name || product.category}</span>
      <span class="breadcrumb-sep">›</span>
      <span class="breadcrumb-item active">${product.name}</span>
    </div>

    <div class="product-detail-layout">
      <div class="detail-gallery">
        <img id="detailMainImg" class="detail-main-img" src="${product.image}" alt="${product.name}" onclick="zoomImg(this)"/>
        <div class="detail-thumbnails">
          ${images.map((img, i) => `<img class="detail-thumb${i===0?' active':''}" src="${img}" onclick="changeDetailImg(this, '${img}')" alt="View ${i+1}" loading="lazy" onerror="this.style.display='none'"/>`).join('')}
        </div>
      </div>

      <div class="detail-info">
        <div class="detail-brand">${product.brand}</div>
        <h1 class="detail-title">${product.name}</h1>
        <div class="detail-rating">
          <span class="stars" style="font-size:1.2rem;color:#f59e0b">${generateStars(product.rating)}</span>
          <strong>${product.rating}</strong>
          <span class="detail-reviews">(${product.reviews.toLocaleString()} ratings)</span>
        </div>
        <div class="detail-divider"></div>
        <div class="detail-price">
          <span class="detail-price-current">${formatPrice(product.price)}</span>
          ${product.originalPrice > product.price ? `<span class="detail-price-original">${formatPrice(product.originalPrice)}</span>` : ''}
          ${product.discount > 0 ? `<span class="detail-price-off">${product.discount}% OFF</span>` : ''}
        </div>
        ${product.discount > 0 ? `<p style="color:#16a34a;font-size:0.9rem;margin-bottom:10px">You save: <strong>${formatPrice(product.originalPrice - product.price)}</strong> on this item!</p>` : ''}
        <div class="detail-divider"></div>

        <div class="detail-offers">
          <h4>Available Offers</h4>
          <div class="offer-item"><span class="offer-tag">Bank Offer</span> 10% off on SBI Credit Cards, up to ₹1,500</div>
          <div class="offer-item"><span class="offer-tag">EMI</span> No-cost EMI available on select cards</div>
          <div class="offer-item"><span class="offer-tag">Exchange</span> Get up to ₹2,000 off with exchange</div>
        </div>
        <div class="detail-divider"></div>

        ${product.specs ? `
        <p style="font-size:0.9rem;color:#374151;line-height:1.6;margin-bottom:20px">${product.description || ''}</p>
        ` : ''}

        <div class="quantity-wrap">
          <label>Quantity:</label>
          <div class="quantity-control">
            <button class="qty-btn" onclick="changeQty(-1, ${product.id})">−</button>
            <span class="qty-val" id="detailQty">1</span>
            <button class="qty-btn" onclick="changeQty(1, ${product.id})">+</button>
          </div>
          <span style="font-size:0.85rem;color:${product.stock ? '#16a34a' : '#ef4444'};font-weight:600">
            ${product.stock ? '✓ In Stock' : '✗ Out of Stock'}
          </span>
        </div>

        <div class="detail-btns">
          <button class="btn-detail-cart" onclick="addToCart(${product.id}, parseInt(document.getElementById('detailQty').textContent))" ${!product.stock ? 'disabled' : ''}>
            🛒 Add to Cart
          </button>
          <button class="btn-detail-buy" onclick="buyNow(${product.id})" ${!product.stock ? 'disabled' : ''}>
            ⚡ Buy Now
          </button>
          <button class="btn-detail-wish${inWishlist ? ' active' : ''}" onclick="toggleWishlist(${product.id}); this.classList.toggle('active')" id="detailWishBtn">
            ${inWishlist ? '❤️' : '🤍'}
          </button>
        </div>

        <div class="detail-divider"></div>
        <div style="display:flex;gap:24px;font-size:0.85rem;color:#6b7280;flex-wrap:wrap">
          <span>🚀 Fast Delivery</span>
          <span>↩️ 30-Day Returns</span>
          <span>🔒 Secure Payment</span>
          <span>🎁 Gift Wrapping Available</span>
        </div>
      </div>
    </div>

    ${product.specs ? `
    <div class="detail-specs">
      <h3>Specifications</h3>
      <table class="specs-table">
        ${Object.entries(product.specs).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}
      </table>
    </div>
    ` : ''}

    <div class="detail-reviews-section">
      <h3>Customer Reviews (${product.reviews.toLocaleString()})</h3>
      <div style="display:flex;align-items:center;gap:24px;margin-bottom:24px;background:#f9fafb;padding:16px;border-radius:12px;flex-wrap:wrap">
        <div style="text-align:center">
          <div style="font-size:3rem;font-weight:800;color:#1a1a2e">${product.rating}</div>
          <div style="color:#f59e0b;font-size:1.3rem">${generateStars(product.rating)}</div>
          <div style="font-size:0.8rem;color:#9ca3af">out of 5</div>
        </div>
        <div style="flex:1;min-width:200px">
          ${[5,4,3,2,1].map(star => {
            const pct = star === 5 ? 60 : star === 4 ? 25 : star === 3 ? 10 : star === 2 ? 3 : 2;
            return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;font-size:0.85rem">
              <span style="width:20px">${star}★</span>
              <div style="flex:1;height:8px;background:#e5e7eb;border-radius:4px;overflow:hidden">
                <div style="width:${pct}%;height:100%;background:#f59e0b;border-radius:4px"></div>
              </div>
              <span style="color:#9ca3af;width:30px">${pct}%</span>
            </div>`;
          }).join('')}
        </div>
      </div>

      ${generateFakeReviews(product).map(r => `
        <div class="review-card">
          <div class="review-header">
            <div class="reviewer-avatar">${r.name[0]}</div>
            <div>
              <div class="reviewer-name">${r.name}</div>
              <div style="color:#f59e0b;font-size:0.9rem">${'★'.repeat(r.rating)}</div>
            </div>
            <div class="review-date">${r.date}</div>
          </div>
          <div class="review-text">${r.text}</div>
        </div>
      `).join('')}
    </div>

    <div class="related-section">
      <div class="section-header">
        <h2 class="section-title">Related Products</h2>
      </div>
      <div class="products-grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">
        ${related.map(p => renderProductCard(p)).join('')}
      </div>
    </div>
  `;

  showPage('product-detail');
}

function generateFakeReviews(product) {
  const reviewers = [
    { name: 'Rahul Kumar', rating: 5, text: `Absolutely love this ${product.name}! Great value for money. Packaging was excellent and delivery was super fast. Highly recommended!`, date: '12 May 2025' },
    { name: 'Priya Sharma', rating: 4, text: `Good product overall. Works as described. Quality is decent for the price. Minor improvements could make it perfect.`, date: '3 Apr 2025' },
    { name: 'Arjun Mehta', rating: 5, text: `Exceeded my expectations! The build quality is superb. Very happy with this purchase. Will definitely buy again from EasyCart.`, date: '18 Mar 2025' },
    { name: 'Sunita Patel', rating: 4, text: `Nice product. Exactly as shown in the pictures. Fast delivery. Would have given 5 stars but the packaging could be better.`, date: '2 Feb 2025' },
    { name: 'Vikram Singh', rating: 3, text: `Average product. Works fine but nothing exceptional. For the price point, it's acceptable. Customer service was responsive.`, date: '15 Jan 2025' },
  ];
  return reviewers.slice(0, 4);
}

function changeDetailImg(thumb, src) {
  document.getElementById('detailMainImg').src = src;
  document.querySelectorAll('.detail-thumb').forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
}

function zoomImg(img) {
  // Simple zoom effect
  img.style.transform = img.style.transform === 'scale(1.5)' ? 'scale(1)' : 'scale(1.5)';
}

function changeQty(delta, productId) {
  const el = document.getElementById('detailQty');
  let val = parseInt(el.textContent) + delta;
  if (val < 1) val = 1;
  if (val > 10) val = 10;
  el.textContent = val;
}

// ===== QUICK VIEW =====
function openQuickView(id) {
  const product = getProductById(id);
  if (!product) return;
  const inWishlist = state.wishlist.includes(product.id);

  document.getElementById('quickViewContent').innerHTML = `
    <div class="quick-view-layout">
      <div class="qv-img-wrap">
        <img class="qv-img" src="${product.image}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/300'"/>
      </div>
      <div class="qv-info">
        <div class="qv-brand">${product.brand}</div>
        <h2 class="qv-title">${product.name}</h2>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
          <span style="color:#f59e0b">${generateStars(product.rating)}</span>
          <span style="color:#9ca3af;font-size:0.85rem">(${product.reviews.toLocaleString()} reviews)</span>
        </div>
        <div class="qv-price">
          <span class="qv-price-curr">${formatPrice(product.price)}</span>
          ${product.originalPrice > product.price ? `<span class="qv-price-orig">${formatPrice(product.originalPrice)}</span>` : ''}
          ${product.discount > 0 ? `<span class="qv-price-off">${product.discount}% OFF</span>` : ''}
        </div>
        <p style="font-size:0.9rem;color:#6b7280;line-height:1.5;margin-bottom:16px">${product.description || ''}</p>
        <div style="font-size:0.85rem;color:${product.stock ? '#16a34a' : '#ef4444'};font-weight:600;margin-bottom:16px">
          ${product.stock ? '✓ In Stock — Ready to ship' : '✗ Currently Out of Stock'}
        </div>
        <div class="qv-btns">
          <button class="qv-btn-cart" onclick="addToCart(${product.id}); closeModal('quickViewModal')" ${!product.stock ? 'disabled style="opacity:0.5;cursor:not-allowed"' : ''}>
            🛒 Add to Cart
          </button>
          <button class="qv-btn-detail" onclick="closeModal('quickViewModal'); showProductDetail(${product.id})">
            View Full Details
          </button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('quickViewModal').classList.remove('hidden');
}

// ===== CART =====
function addToCart(productId, qty = 1) {
  const product = getProductById(productId);
  if (!product || !product.stock) { showToast('❌ Product out of stock', 'error'); return; }

  const existingIdx = state.cart.findIndex(i => i.id === productId);
  if (existingIdx >= 0) {
    state.cart[existingIdx].qty = Math.min(state.cart[existingIdx].qty + qty, 10);
  } else {
    state.cart.push({ id: productId, qty });
  }
  saveCart();
  updateBadges();
  showToast(`✅ "${product.name}" added to cart!`, 'success');
  animateCartBadge();
}

function addToCartById(id) { addToCart(id); }

function removeFromCart(productId) {
  state.cart = state.cart.filter(i => i.id !== productId);
  saveCart();
  updateBadges();
  renderCart();
  showToast('🗑️ Item removed from cart', 'warning');
}

function updateCartQty(productId, delta) {
  const item = state.cart.find(i => i.id === productId);
  if (!item) return;
  item.qty = Math.max(1, Math.min(item.qty + delta, 10));
  saveCart();
  renderCart();
}

function getCartTotals() {
  let subtotal = 0, savings = 0;
  state.cart.forEach(item => {
    const p = getProductById(item.id);
    if (p) {
      subtotal += p.price * item.qty;
      savings += (p.originalPrice - p.price) * item.qty;
    }
  });
  const shipping = subtotal >= 499 ? 0 : 49;
  const tax = Math.round(subtotal * 0.18);
  return { subtotal, savings, shipping, tax, total: subtotal + shipping };
}

function renderCart() {
  const container = document.getElementById('cartItems');
  const summaryEl = document.getElementById('cartSummary');
  if (!container) return;

  if (state.cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <h2>Your cart is empty!</h2>
        <p>Looks like you haven't added anything yet. Let's change that!</p>
        <button class="cart-empty-btn" onclick="showPage('home')">Start Shopping</button>
      </div>`;
    if (summaryEl) summaryEl.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <div class="cart-header">
      <span>Cart (${state.cart.reduce((acc, i) => acc + i.qty, 0)} items)</span>
      <button onclick="clearCart()" style="color:#ef4444;font-size:0.85rem;font-weight:600;background:none">Clear All</button>
    </div>
    ${state.cart.map(item => {
      const p = getProductById(item.id);
      if (!p) return '';
      return `
        <div class="cart-item" id="cartItem-${p.id}">
          <img class="cart-item-img" src="${p.image}" alt="${p.name}" onclick="showProductDetail(${p.id})" onerror="this.src='https://via.placeholder.com/90'" loading="lazy"/>
          <div class="cart-item-details">
            <div class="cart-item-name" onclick="showProductDetail(${p.id})">${p.name}</div>
            <div class="cart-item-brand">${p.brand} • ${CATEGORIES.find(c=>c.id===p.category)?.name}</div>
            <div>
              <span class="cart-item-price">${formatPrice(p.price)}</span>
              <span class="cart-item-orig">${formatPrice(p.originalPrice)}</span>
              <span style="color:#16a34a;font-size:0.8rem;font-weight:700"> ${p.discount}% off</span>
            </div>
            <div class="cart-item-controls">
              <div class="cart-qty">
                <button class="cqty-btn" onclick="updateCartQty(${p.id}, -1)">−</button>
                <span class="cqty-val">${item.qty}</span>
                <button class="cqty-btn" onclick="updateCartQty(${p.id}, 1)">+</button>
              </div>
              <div class="cart-item-actions">
                <button class="cart-action-btn" onclick="moveToWishlist(${p.id})">Save for later</button>
                <button class="cart-action-btn" onclick="removeFromCart(${p.id})">Remove</button>
              </div>
            </div>
          </div>
          <button class="cart-item-remove" onclick="removeFromCart(${p.id})">✕</button>
        </div>
      `;
    }).join('')}
  `;

  renderCartSummary();
}

function renderCartSummary() {
  const summaryEl = document.getElementById('cartSummary');
  if (!summaryEl || state.cart.length === 0) { if (summaryEl) summaryEl.innerHTML = ''; return; }

  const { subtotal, savings, shipping, tax, total } = getCartTotals();
  summaryEl.innerHTML = `
    <h3>Price Details</h3>
    <div class="summary-row"><span>Price (${state.cart.reduce((acc, i) => acc + i.qty, 0)} items)</span><span>${formatPrice(subtotal)}</span></div>
    ${savings > 0 ? `<div class="summary-row savings"><span>Discount</span><span>−${formatPrice(savings)}</span></div>` : ''}
    <div class="summary-row"><span>Delivery Charges</span><span>${shipping === 0 ? '<span style="color:#16a34a">FREE</span>' : formatPrice(shipping)}</span></div>
    <div class="summary-row total"><span>Total Amount</span><span>${formatPrice(total)}</span></div>
    ${savings > 0 ? `<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:10px;font-size:0.85rem;color:#16a34a;font-weight:600;text-align:center;margin:8px 0">🎉 You will save ${formatPrice(savings)} on this order!</div>` : ''}

    <div class="coupon-section">
      <label style="font-size:0.85rem;font-weight:600">Have a Coupon?</label>
      <div class="coupon-input-wrap">
        <input type="text" class="coupon-input" id="couponInput" placeholder="Enter coupon code"/>
        <button class="coupon-apply-btn" onclick="applyCoupon()">Apply</button>
      </div>
    </div>

    <button class="checkout-btn" onclick="proceedToCheckout()">Proceed to Checkout →</button>
    <div class="secure-badges">
      <span class="sec-badge">🔒 Secure Payment</span>
      <span class="sec-badge">📦 Free Delivery above ₹499</span>
      <span class="sec-badge">↩️ 30-Day Returns</span>
    </div>
  `;
}

function clearCart() {
  if (!confirm('Are you sure you want to clear your cart?')) return;
  state.cart = [];
  saveCart();
  updateBadges();
  renderCart();
  showToast('🗑️ Cart cleared', 'warning');
}

function moveToWishlist(productId) {
  if (!state.wishlist.includes(productId)) {
    state.wishlist.push(productId);
    saveWishlist();
    updateBadges();
  }
  removeFromCart(productId);
  showToast('❤️ Moved to wishlist', 'success');
}

function proceedToCheckout() {
  if (state.cart.length === 0) { showToast('❌ Cart is empty!', 'error'); return; }
  goToCheckoutStep(1);
  showPage('checkout');
}

function applyCoupon() {
  const code = document.getElementById('couponInput').value.trim().toUpperCase();
  const validCoupons = { 'SAVE10': 10, 'EASYCART20': 20, 'WELCOME15': 15, 'FIRST50': 50 };
  if (validCoupons[code]) {
    showToast(`✅ Coupon "${code}" applied! ${validCoupons[code]}% off`, 'success');
  } else {
    showToast('❌ Invalid coupon code', 'error');
  }
}

// ===== WISHLIST =====
function toggleWishlist(productId) {
  const idx = state.wishlist.indexOf(productId);
  if (idx >= 0) {
    state.wishlist.splice(idx, 1);
    showToast('💔 Removed from wishlist', 'warning');
  } else {
    state.wishlist.push(productId);
    showToast('❤️ Added to wishlist!', 'success');
  }
  saveWishlist();
  updateBadges();
}

function renderWishlist() {
  const grid = document.getElementById('wishlistGrid');
  if (!grid) return;
  if (state.wishlist.length === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:80px 20px;background:white;border-radius:16px;box-shadow:0 2px 12px rgba(0,0,0,0.06)">
        <div style="font-size:5rem;margin-bottom:16px">🤍</div>
        <h2 style="font-size:1.5rem;font-weight:700;color:#1a1a2e;margin-bottom:8px">Your wishlist is empty</h2>
        <p style="color:#9ca3af;margin-bottom:24px">Save items you love and come back to them anytime</p>
        <button onclick="showPage('home')" style="padding:12px 32px;border-radius:8px;background:linear-gradient(135deg,#f97316,#ea580c);color:white;font-weight:600">Start Exploring</button>
      </div>`;
    return;
  }
  const products = state.wishlist.map(id => getProductById(id)).filter(Boolean);
  grid.innerHTML = products.map(p => renderProductCard(p)).join('');
}

// ===== BUY NOW =====
function buyNow(productId) {
  const product = getProductById(productId);
  if (!product || !product.stock) { showToast('❌ Product out of stock', 'error'); return; }
  addToCart(productId);
  proceedToCheckout();
}

// ===== CHECKOUT =====
function goToCheckoutStep(step) {
  [1, 2, 3].forEach(n => {
    document.getElementById(`checkoutStep${n}`).classList.toggle('hidden', n !== step);
    const indicator = document.getElementById(`step${n}-indicator`);
    if (indicator) {
      indicator.classList.toggle('active', n === step);
      indicator.classList.toggle('completed', n < step);
    }
  });

  if (step === 3) {
    renderOrderReview();
  }
  renderCheckoutSummary();
}

function renderCheckoutSummary() {
  const el = document.getElementById('checkoutSummary');
  if (!el) return;
  const { subtotal, savings, shipping, total } = getCartTotals();

  el.innerHTML = `
    <h3>Order Summary (${state.cart.reduce((a, i) => a + i.qty, 0)} items)</h3>
    ${state.cart.slice(0, 5).map(item => {
      const p = getProductById(item.id);
      if (!p) return '';
      return `
        <div class="checkout-item-row">
          <img class="checkout-item-img" src="${p.image}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/50'" loading="lazy"/>
          <div class="checkout-item-info">
            <div class="checkout-item-name">${p.name.substring(0, 30)}${p.name.length > 30 ? '...' : ''}</div>
            <div class="checkout-item-qty">Qty: ${item.qty}</div>
          </div>
          <div class="checkout-item-price">${formatPrice(p.price * item.qty)}</div>
        </div>`;
    }).join('')}
    ${state.cart.length > 5 ? `<p style="font-size:0.8rem;color:#9ca3af;text-align:center">+${state.cart.length - 5} more items</p>` : ''}
    <div class="detail-divider" style="margin:12px 0"></div>
    <div class="summary-row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
    ${savings > 0 ? `<div class="summary-row" style="color:#16a34a"><span>Savings</span><span>−${formatPrice(savings)}</span></div>` : ''}
    <div class="summary-row"><span>Delivery</span><span>${shipping === 0 ? 'FREE' : formatPrice(shipping)}</span></div>
    <div class="summary-row total"><span><strong>Total</strong></span><span><strong>${formatPrice(total)}</strong></span></div>
  `;
}

function showPaymentForm(method) {
  const area = document.getElementById('paymentFormArea');
  if (!area) return;
  const forms = {
    card: `<div class="card-form">
      <input type="text" placeholder="Card Number (1234 5678 9012 3456)" maxlength="19" oninput="formatCardNumber(this)"/>
      <input type="text" placeholder="Cardholder Name"/>
      <div class="card-form-row">
        <input type="text" placeholder="MM/YY" maxlength="5"/>
        <input type="password" placeholder="CVV" maxlength="3"/>
      </div>
    </div>`,
    upi: `<div class="card-form">
      <input type="text" placeholder="Enter UPI ID (e.g., yourname@upi)"/>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
        <button onclick="fillUPI('GPAY')" style="padding:8px 16px;border:1px solid #e5e7eb;border-radius:8px;background:white;cursor:pointer">GPay</button>
        <button onclick="fillUPI('PHONEPE')" style="padding:8px 16px;border:1px solid #e5e7eb;border-radius:8px;background:white;cursor:pointer">PhonePe</button>
        <button onclick="fillUPI('PAYTM')" style="padding:8px 16px;border:1px solid #e5e7eb;border-radius:8px;background:white;cursor:pointer">Paytm</button>
        <button onclick="fillUPI('BHIM')" style="padding:8px 16px;border:1px solid #e5e7eb;border-radius:8px;background:white;cursor:pointer">BHIM</button>
      </div>
    </div>`,
    netbanking: `<div class="card-form">
      <select style="padding:12px 14px;border:1px solid #e5e7eb;border-radius:8px;font-size:0.95rem;background:white;width:100%">
        <option value="">Select Bank</option>
        <option>SBI – State Bank of India</option>
        <option>HDFC Bank</option>
        <option>ICICI Bank</option>
        <option>Axis Bank</option>
        <option>Kotak Mahindra Bank</option>
        <option>Yes Bank</option>
        <option>Bank of Baroda</option>
        <option>Punjab National Bank</option>
      </select>
    </div>`,
    cod: `<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px;text-align:center;">
      <div style="font-size:2rem;margin-bottom:8px">💵</div>
      <strong>Cash on Delivery Selected</strong>
      <p style="font-size:0.9rem;color:#6b7280;margin-top:8px">Pay when your order is delivered to your doorstep. ₹49 COD fee applies.</p>
    </div>`,
  };
  area.innerHTML = forms[method] || '';
}

function formatCardNumber(input) {
  input.value = input.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
}

function fillUPI(app) {
  const input = document.querySelector('#paymentFormArea input[type="text"]');
  if (input) input.value = `yourname@${app.toLowerCase()}`;
}

function renderOrderReview() {
  const el = document.getElementById('orderReview');
  if (!el) return;

  const fname = document.getElementById('firstName')?.value || 'John';
  const lname = document.getElementById('lastName')?.value || 'Doe';
  const addr1 = document.getElementById('address1')?.value || '123 Main Street';
  const addr2 = document.getElementById('address2')?.value || '';
  const city = document.getElementById('city')?.value || 'Mumbai';
  const st = document.getElementById('state')?.value || 'Maharashtra';
  const pin = document.getElementById('pincode')?.value || '400001';
  const payMethod = document.querySelector('input[name="payment"]:checked')?.value || 'card';

  const { subtotal, savings, shipping, total } = getCartTotals();

  el.innerHTML = `
    <div class="order-review-section">
      <h3>📍 Delivery Address</h3>
      <div class="review-address-card">
        <strong>${fname} ${lname}</strong><br>
        ${addr1}${addr2 ? ', ' + addr2 : ''}<br>
        ${city}, ${st} – ${pin}
      </div>
    </div>
    <div class="order-review-section">
      <h3>💳 Payment Method</h3>
      <div class="review-payment-card">
        ${{ card: '💳 Credit/Debit Card', upi: '📱 UPI Payment', netbanking: '🏦 Net Banking', cod: '💵 Cash on Delivery' }[payMethod]}
      </div>
    </div>
    <div class="order-review-section">
      <h3>🛒 Items (${state.cart.reduce((a, i) => a + i.qty, 0)})</h3>
      ${state.cart.map(item => {
        const p = getProductById(item.id);
        if (!p) return '';
        return `<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
          <img src="${p.image}" style="width:50px;height:50px;border-radius:8px;object-fit:cover" loading="lazy"/>
          <div style="flex:1"><div style="font-size:0.9rem;font-weight:600">${p.name}</div><div style="font-size:0.8rem;color:#9ca3af">Qty: ${item.qty}</div></div>
          <strong>${formatPrice(p.price * item.qty)}</strong>
        </div>`;
      }).join('')}
    </div>
    <div style="background:#f9fafb;border-radius:10px;padding:16px">
      <div class="summary-row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
      ${savings > 0 ? `<div class="summary-row" style="color:#16a34a"><span>Savings</span><span>−${formatPrice(savings)}</span></div>` : ''}
      <div class="summary-row"><span>Delivery</span><span>${shipping === 0 ? 'FREE' : formatPrice(shipping)}</span></div>
      <div class="summary-row total"><span>Total to Pay</span><span>${formatPrice(total)}</span></div>
    </div>
  `;
}

// ===== PLACE ORDER =====
function placeOrder() {
  const fname = document.getElementById('firstName')?.value;
  const email = document.getElementById('checkoutEmail')?.value;
  if (!fname || !email) {
    showToast('⚠️ Please complete all required fields', 'warning');
    goToCheckoutStep(1);
    return;
  }

  // Build order object
  const { subtotal, savings, shipping, total } = getCartTotals();
  const orderId = 'EC' + Date.now().toString().slice(-8).toUpperCase();
  const payMethod = document.querySelector('input[name="payment"]:checked')?.value || 'card';
  const lname = document.getElementById('lastName')?.value || '';
  const addr1 = document.getElementById('address1')?.value || '';
  const addr2 = document.getElementById('address2')?.value || '';
  const city = document.getElementById('city')?.value || '';
  const st = document.getElementById('state')?.value || '';
  const pin = document.getElementById('pincode')?.value || '';

  const order = {
    id: orderId,
    date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    timestamp: Date.now(),
    items: state.cart.map(i => ({ ...i, product: getProductById(i.id) })),
    subtotal, savings, shipping, total,
    payMethod,
    address: { name: `${fname} ${lname}`, addr1, addr2, city, state: st, pin },
    email,
    status: 'Processing',
  };

  state.orders.unshift(order);
  saveOrders();
  state.currentOrderBill = order;

  // Clear cart
  state.cart = [];
  saveCart();
  updateBadges();

  // Show success
  renderOrderSuccess(order);
  showPage('order-success');
}

function renderOrderSuccess(order) {
  const el = document.getElementById('orderSuccessContent');
  if (!el) return;
  const deliveryDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

  el.innerHTML = `
    <div class="success-animation">🎉</div>
    <h1 class="success-title">Order Placed Successfully!</h1>
    <p class="success-subtitle">Thank you for shopping with EasyCart. Your order has been confirmed.</p>
    <div class="order-id-badge">Order ID: ${order.id}</div>
    <div style="background:white;border-radius:12px;padding:16px;margin-bottom:24px;box-shadow:0 2px 12px rgba(0,0,0,0.06)">
      <p style="font-size:0.9rem;color:#6b7280">📅 Estimated Delivery: <strong style="color:#1a1a2e">${deliveryDate}</strong></p>
      <p style="font-size:0.9rem;color:#6b7280;margin-top:4px">💰 Total Paid: <strong style="color:#1a1a2e">${formatPrice(order.total)}</strong></p>
      <p style="font-size:0.9rem;color:#6b7280;margin-top:4px">📧 Confirmation sent to: <strong style="color:#1a1a2e">${order.email}</strong></p>
    </div>
    <div class="success-btns">
      <button class="success-btn primary" onclick="showPage('home')">Continue Shopping</button>
      <button class="success-btn secondary" onclick="showPage('orders')">View Orders</button>
      <button class="success-btn bill-view" onclick="showBillModal()">🧾 View Receipt</button>
    </div>
    <div class="order-items-preview" style="justify-content:center;flex-wrap:wrap;gap:10px">
      ${order.items.slice(0, 5).map(item => item.product ? `
        <div style="text-align:center">
          <img src="${item.product.image}" style="width:70px;height:70px;border-radius:8px;object-fit:cover" loading="lazy" onerror="this.src='https://via.placeholder.com/70'"/>
          <div style="font-size:0.7rem;color:#9ca3af;margin-top:4px">×${item.qty}</div>
        </div>
      ` : '').join('')}
    </div>
  `;
}

// ===== ORDERS PAGE =====
function renderOrders() {
  const el = document.getElementById('ordersList');
  if (!el) return;
  if (state.orders.length === 0) {
    el.innerHTML = `<div class="orders-empty" style="text-align:center;padding:80px 20px;background:white;border-radius:16px;box-shadow:0 2px 12px rgba(0,0,0,0.06)">
      <div style="font-size:5rem;margin-bottom:16px">📦</div>
      <h2 style="font-size:1.5rem;font-weight:700;color:#1a1a2e;margin-bottom:8px">No orders yet</h2>
      <p style="color:#9ca3af;margin-bottom:24px">When you place an order, it will appear here</p>
      <button onclick="showPage('home')" style="padding:12px 32px;border-radius:8px;background:linear-gradient(135deg,#f97316,#ea580c);color:white;font-weight:600">Start Shopping</button>
    </div>`;
    return;
  }

  el.innerHTML = state.orders.map(order => {
    const statusClass = { Processing: 'status-processing', Shipped: 'status-shipped', Delivered: 'status-delivered', Cancelled: 'status-cancelled' }[order.status] || 'status-processing';
    return `
      <div class="order-card">
        <div class="order-header">
          <div>
            <div class="order-id">Order #${order.id}</div>
            <div class="order-date">Placed on ${order.date}</div>
          </div>
          <div class="order-status ${statusClass}">${order.status}</div>
        </div>
        <div class="order-items-preview">
          ${order.items.slice(0, 5).map(item => item.product ? `<img class="order-item-thumb" src="${item.product.image}" alt="${item.product.name}" onerror="this.src='https://via.placeholder.com/70'" loading="lazy"/>` : '').join('')}
          ${order.items.length > 5 ? `<div style="width:70px;height:70px;border-radius:8px;background:#f0f2f5;display:flex;align-items:center;justify-content:center;font-size:0.85rem;color:#9ca3af">+${order.items.length - 5}</div>` : ''}
        </div>
        <div class="order-footer">
          <div class="order-total">${formatPrice(order.total)}</div>
          <div class="order-actions">
            <button class="order-action-btn view" onclick="showProductDetail(${order.items[0]?.id})">View Item</button>
            <button class="order-action-btn bill" onclick="showOrderBill('${order.id}')">🧾 Receipt</button>
            <button class="order-action-btn track" onclick="trackOrder('${order.id}')">📍 Track</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function trackOrder(orderId) {
  showToast(`📍 Tracking order #${orderId}...`, 'success');
}

// ===== BILL / RECEIPT =====
function showBillModal() {
  if (!state.currentOrderBill) { showToast('❌ No order data found', 'error'); return; }
  renderBillContent(state.currentOrderBill);
  document.getElementById('billModal').classList.remove('hidden');
}

function showOrderBill(orderId) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order) { showToast('❌ Order not found', 'error'); return; }
  state.currentOrderBill = order;
  renderBillContent(order);
  document.getElementById('billModal').classList.remove('hidden');
}

function renderBillContent(order) {
  const el = document.getElementById('billContent');
  if (!el) return;

  const barcodeLines = Array.from({ length: 40 }, (_, i) =>
    `<div class="barcode-line" style="height:${20 + Math.random() * 20}px;opacity:${0.4 + Math.random() * 0.6}"></div>`
  ).join('');

  el.innerHTML = `
    <div class="receipt-wrapper" id="receiptContent">
      <div class="receipt-header">
        <div class="receipt-logo">Easy<span class="rc">Cart</span></div>
        <div class="receipt-tagline">Shop Smart, Shop Easy</div>
        <div class="receipt-order-id">TAX INVOICE • Order #${order.id}</div>
        <div style="font-size:0.8rem;color:rgba(255,255,255,0.7);margin-top:4px">${order.date} | GSTIN: 27AABCU9603R1ZX</div>
      </div>

      <div class="receipt-body">
        <div class="receipt-section">
          <div class="receipt-section-title">Billed To</div>
          <div class="receipt-row bold"><span>${order.address?.name || 'Customer'}</span></div>
          <div class="receipt-row"><span>${order.address?.addr1 || ''}</span></div>
          ${order.address?.addr2 ? `<div class="receipt-row"><span>${order.address.addr2}</span></div>` : ''}
          <div class="receipt-row"><span>${order.address?.city || ''}, ${order.address?.state || ''} – ${order.address?.pin || ''}</span></div>
          <div class="receipt-row"><span>Email: ${order.email || ''}</span></div>
        </div>

        <div class="receipt-section">
          <div class="receipt-section-title">Order Details</div>
          <div class="receipt-row"><span>Order ID</span><span>#${order.id}</span></div>
          <div class="receipt-row"><span>Order Date</span><span>${order.date}</span></div>
          <div class="receipt-row"><span>Payment Method</span><span>${{ card: 'Credit/Debit Card', upi: 'UPI', netbanking: 'Net Banking', cod: 'Cash on Delivery' }[order.payMethod] || order.payMethod}</span></div>
          <div class="receipt-row"><span>Status</span><span style="color:#16a34a;font-weight:700">${order.status}</span></div>
        </div>

        <div class="receipt-section">
          <div class="receipt-section-title">Items Ordered</div>
          <div style="display:grid;grid-template-columns:1fr auto auto;font-size:0.75rem;color:#9ca3af;padding-bottom:6px;border-bottom:1px solid #e5e7eb;margin-bottom:6px;font-weight:700">
            <span>Item</span><span style="text-align:center">Qty</span><span style="text-align:right">Price</span>
          </div>
          ${order.items.map(item => {
            const p = item.product || getProductById(item.id);
            if (!p) return '';
            return `<div style="display:grid;grid-template-columns:1fr auto auto;padding:6px 0;border-bottom:1px dotted #f0f2f5;font-size:0.85rem">
              <div>
                <div style="font-weight:600;color:#1a1a2e">${p.name.substring(0, 35)}${p.name.length > 35 ? '...' : ''}</div>
                <div style="font-size:0.75rem;color:#9ca3af">${p.brand} • ${formatPrice(p.price)} each</div>
              </div>
              <div style="text-align:center;font-size:0.85rem;color:#6b7280;padding:0 12px">×${item.qty}</div>
              <div style="text-align:right;font-weight:700">${formatPrice(p.price * item.qty)}</div>
            </div>`;
          }).join('')}
        </div>

        <div class="receipt-section">
          <div class="receipt-section-title">Payment Summary</div>
          <div class="receipt-row"><span>Subtotal</span><span>${formatPrice(order.subtotal)}</span></div>
          ${order.savings > 0 ? `<div class="receipt-row green"><span>Discount Applied</span><span>−${formatPrice(order.savings)}</span></div>` : ''}
          <div class="receipt-row"><span>Delivery Charges</span><span>${order.shipping === 0 ? 'FREE' : formatPrice(order.shipping)}</span></div>
          <div class="receipt-row"><span>IGST @ 18%</span><span>Included</span></div>
          <div class="receipt-row total-row"><span>TOTAL AMOUNT PAID</span><span>${formatPrice(order.total)}</span></div>
        </div>
      </div>

      <div class="receipt-footer">
        <p style="font-weight:700;color:#1a1a2e;margin-bottom:4px">Thank you for shopping with EasyCart! 🎉</p>
        <p>For any queries: support@easycart.com | 1800-123-4567</p>
        <p>This is a computer-generated invoice and does not require a signature.</p>
        <div class="receipt-barcode">${barcodeLines}</div>
        <p style="margin-top:8px;font-size:0.7rem">${order.id} | www.easycart.com</p>
      </div>
    </div>
  `;
}

function downloadReceipt() {
  if (!state.currentOrderBill) { showToast('❌ No receipt data', 'error'); return; }
  const order = state.currentOrderBill;
  generateAndDownloadReceipt(order);
}

function generateAndDownloadReceipt(order) {
  if (typeof window.jspdf === 'undefined') {
    showToast('❌ PDF library failed to load. Check your connection.', 'error');
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const payLabel = { card: 'Credit/Debit Card', upi: 'UPI Payment', netbanking: 'Net Banking', cod: 'Cash on Delivery' }[order.payMethod] || order.payMethod;
  const deliveryDate = new Date(order.timestamp + 3 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

  // ---- Header band ----
  doc.setFillColor(15, 12, 41); // #0f0c29
  doc.rect(0, 0, pageWidth, 100, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.text('Easy', margin, 40);
  const easyWidth = doc.getTextWidth('Easy');
  doc.setTextColor(249, 115, 22); // #f97316
  doc.text('Cart', margin + easyWidth, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(220, 220, 230);
  doc.text('SHOP SMART · SHOP EASY', margin, 56);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(`TAX INVOICE  •  Order #${order.id}`, pageWidth - margin, 40, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(200, 200, 210);
  doc.text(`GSTIN: 27AABCU9603R1ZX`, pageWidth - margin, 56, { align: 'right' });
  doc.text(`${order.date}`, pageWidth - margin, 70, { align: 'right' });

  // ---- Status bar ----
  doc.setFillColor(34, 197, 94); // #22c55e
  doc.rect(0, 100, pageWidth, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(`PAYMENT CONFIRMED   |   STATUS: ${order.status.toUpperCase()}`, pageWidth / 2, 116, { align: 'center' });

  y = 150;

  // ---- Bill to / Order info two-column boxes ----
  const colWidth = (contentWidth - 16) / 2;
  const boxHeight = 90;

  doc.setFillColor(249, 250, 251); // #f9fafb
  doc.roundedRect(margin, y, colWidth, boxHeight, 6, 6, 'F');
  doc.roundedRect(margin + colWidth + 16, y, colWidth, boxHeight, 6, 6, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(156, 163, 175);
  doc.text('BILL TO', margin + 14, y + 20);
  doc.text('ORDER INFO', margin + colWidth + 30, y + 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(26, 26, 46);
  doc.text(order.address?.name || 'Customer', margin + 14, y + 38);
  doc.text(`#${order.id}`, margin + colWidth + 30, y + 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 65, 81);
  const addrLines = [
    order.address?.addr1 || '',
    order.address?.addr2 || '',
    `${order.address?.city || ''}, ${order.address?.state || ''} - ${order.address?.pin || ''}`,
    order.email || ''
  ].filter(Boolean);
  let ay = y + 52;
  addrLines.forEach(line => {
    doc.text(doc.splitTextToSize(line, colWidth - 28), margin + 14, ay);
    ay += 13;
  });

  const orderLines = [
    `Date: ${order.date}`,
    `Payment: ${payLabel}`,
    `Delivery: ${deliveryDate}`
  ];
  let oy = y + 52;
  orderLines.forEach(line => {
    doc.text(line, margin + colWidth + 30, oy);
    oy += 13;
  });

  y += boxHeight + 30;

  // ---- Items table ----
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(156, 163, 175);
  doc.text('ITEMS ORDERED', margin, y);
  y += 12;

  // table header
  doc.setFillColor(249, 250, 251);
  doc.rect(margin, y, contentWidth, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  doc.text('PRODUCT', margin + 8, y + 14);
  doc.text('QTY', margin + contentWidth - 130, y + 14, { align: 'center' });
  doc.text('AMOUNT', margin + contentWidth - 8, y + 14, { align: 'right' });
  y += 22;

  order.items.forEach(item => {
    const p = item.product || getProductById(item.id);
    if (!p) return;

    const nameLines = doc.splitTextToSize(p.name, contentWidth - 180);
    const rowHeight = Math.max(28, 14 + nameLines.length * 11);

    // page break check
    if (y + rowHeight > 760) {
      doc.addPage();
      y = 40;
    }

    doc.setDrawColor(240, 242, 245);
    doc.line(margin, y + rowHeight, margin + contentWidth, y + rowHeight);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(26, 26, 46);
    doc.text(nameLines, margin + 8, y + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(156, 163, 175);
    doc.text(`${p.brand} | Unit: ${formatPriceForPdf(p.price)}`, margin + 8, y + 13 + nameLines.length * 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(107, 114, 128);
    doc.text(String(item.qty), margin + contentWidth - 130, y + 13, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(26, 26, 46);
    doc.text(formatPriceForPdf(p.price * item.qty), margin + contentWidth - 8, y + 13, { align: 'right' });

    y += rowHeight + 6;
  });

  y += 10;
  if (y > 700) { doc.addPage(); y = 40; }

  // ---- Totals box ----
  const totalsLines = [];
  totalsLines.push({ label: `Subtotal (${order.items.reduce((a,i)=>a+i.qty,0)} items)`, value: formatPriceForPdf(order.subtotal), color: [55,65,81], bold: false });
  if (order.savings > 0) totalsLines.push({ label: 'Discount Savings', value: `- ${formatPriceForPdf(order.savings)}`, color: [22,163,74], bold: true });
  totalsLines.push({ label: 'Delivery Charges', value: order.shipping === 0 ? 'FREE' : formatPriceForPdf(order.shipping), color: [55,65,81], bold: false });
  totalsLines.push({ label: 'IGST (18%)', value: 'Included', color: [55,65,81], bold: false });

  const totalsBoxHeight = totalsLines.length * 20 + 40;
  doc.setFillColor(249, 250, 251);
  doc.roundedRect(margin, y, contentWidth, totalsBoxHeight, 6, 6, 'F');

  let ty = y + 22;
  totalsLines.forEach(line => {
    doc.setFont('helvetica', line.bold ? 'bold' : 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...line.color);
    doc.text(line.label, margin + 14, ty);
    doc.text(line.value, margin + contentWidth - 14, ty, { align: 'right' });
    ty += 20;
  });

  doc.setDrawColor(26, 26, 46);
  doc.setLineWidth(1.2);
  doc.line(margin + 14, ty - 4, margin + contentWidth - 14, ty - 4);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(26, 26, 46);
  doc.text('TOTAL AMOUNT PAID', margin + 14, ty + 14);
  doc.text(formatPriceForPdf(order.total), margin + contentWidth - 14, ty + 14, { align: 'right' });

  y += totalsBoxHeight + 24;
  if (y > 720) { doc.addPage(); y = 40; }

  // ---- Delivery info box ----
  doc.setFillColor(239, 246, 255); // #eff6ff
  doc.setDrawColor(191, 219, 254); // #bfdbfe
  doc.roundedRect(margin, y, contentWidth, 44, 6, 6, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 64, 175);
  doc.text(`Estimated Delivery: ${deliveryDate}`, margin + 14, y + 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Your order is being processed and will be shipped soon.', margin + 14, y + 32);

  // ---- Footer ----
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFillColor(15, 12, 41);
    doc.rect(0, pageHeight - 70, pageWidth, 70, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text('Thank you for shopping with EasyCart!', pageWidth / 2, pageHeight - 46, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(200, 200, 210);
    doc.text('support@easycart.com  |  1800-123-4567  |  www.easycart.com', pageWidth / 2, pageHeight - 30, { align: 'center' });
    doc.text('This is a computer-generated invoice and does not require a physical signature.', pageWidth / 2, pageHeight - 16, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 160);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 16, { align: 'right' });
  }

  doc.save(`EasyCart_Receipt_${order.id}.pdf`);
  showToast('📥 Receipt downloaded as PDF!', 'success');
}

function printReceipt() {
  const content = document.getElementById('receiptContent');
  if (!content) return;
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <!DOCTYPE html><html>
    <head><title>Receipt - EasyCart</title>
    <style>
      body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
      ${document.querySelector('style') ? document.querySelector('style').textContent : ''}
    </style>
    </head>
    <body>${content.outerHTML}</body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
}

// ===== ACCOUNT =====
function showAccountTab(tab, el) {
  document.querySelectorAll('.acc-menu-item').forEach(i => i.classList.remove('active'));
  if (el) el.classList.add('active');
  if (tab !== 'profile') profileEditMode = false;
  renderAccountContent(tab);
}

// ===== PROFILE TAB (View / Edit) =====
let profileEditMode = false;

function getProfileExtras() {
  if (!state.user) return { firstName: 'Guest', lastName: 'User', phone: '', dob: '', gender: 'Other' };
  const key = `easycart_profile_extra_${state.user.email.toLowerCase()}`;
  const saved = JSON.parse(localStorage.getItem(key) || 'null');
  if (saved) return saved;
  const parts = state.user.name.split(' ');
  return { firstName: parts[0] || '', lastName: parts.slice(1).join(' ') || '', phone: '', dob: '', gender: 'Other' };
}

function saveProfileExtras(extra) {
  if (!state.user) return;
  const key = `easycart_profile_extra_${state.user.email.toLowerCase()}`;
  localStorage.setItem(key, JSON.stringify(extra));
}

function toggleProfileEdit(editing) {
  profileEditMode = editing;
  renderAccountContent('profile');
}

function saveProfileDetails() {
  if (!state.user) { showToast('🔐 Please login first', 'error'); return; }

  const firstName = document.getElementById('profFirstName').value.trim();
  const lastName = document.getElementById('profLastName').value.trim();
  const phone = document.getElementById('profPhone').value.trim();
  const dob = document.getElementById('profDob').value;
  const gender = document.getElementById('profGender').value;

  if (!firstName || !lastName) { showToast('❌ First and last name are required', 'error'); return; }

  saveProfileExtras({ firstName, lastName, phone, dob, gender });

  // Update display name across the app
  state.user.name = `${firstName} ${lastName}`;
  localStorage.setItem(`easycart_profile_${state.user.email.toLowerCase()}`, JSON.stringify(state.user));
  if (localStorage.getItem('easycart_user')) localStorage.setItem('easycart_user', JSON.stringify(state.user));
  if (sessionStorage.getItem('easycart_user')) sessionStorage.setItem('easycart_user', JSON.stringify(state.user));

  updateLoginUI();
  profileEditMode = false;
  showToast('✅ Profile updated!', 'success');
  renderAccountContent('profile');
}

function renderProfileTab() {
  if (!state.user) {
    return `
      <h2 style="font-family:'Outfit',sans-serif;font-size:1.3rem;font-weight:700;margin-bottom:16px">My Profile</h2>
      <div style="text-align:center;padding:40px 20px;color:#6b7280">
        <div style="font-size:2.5rem;margin-bottom:12px">🔐</div>
        <p style="margin-bottom:16px">Please sign in to view and edit your profile.</p>
        <button style="padding:12px 28px;border-radius:8px;background:linear-gradient(135deg,#f97316,#ea580c);color:white;font-weight:700" onclick="showPage('login')">Sign In</button>
      </div>
    `;
  }

  const extras = getProfileExtras();

  if (!profileEditMode) {
    // VIEW MODE
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
        <h2 style="font-family:'Outfit',sans-serif;font-size:1.3rem;font-weight:700">My Profile</h2>
        <button style="padding:10px 20px;border-radius:8px;background:linear-gradient(135deg,#f97316,#ea580c);color:white;font-weight:700;display:flex;align-items:center;gap:6px" onclick="toggleProfileEdit(true)">✏️ Edit Profile</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="profile-view-row"><span class="profile-view-label">First Name</span><span class="profile-view-value">${extras.firstName || '—'}</span></div>
        <div class="profile-view-row"><span class="profile-view-label">Last Name</span><span class="profile-view-value">${extras.lastName || '—'}</span></div>
        <div class="profile-view-row"><span class="profile-view-label">Email</span><span class="profile-view-value">${state.user.email}</span></div>
        <div class="profile-view-row"><span class="profile-view-label">Phone</span><span class="profile-view-value">${extras.phone || '—'}</span></div>
        <div class="profile-view-row"><span class="profile-view-label">Date of Birth</span><span class="profile-view-value">${extras.dob || '—'}</span></div>
        <div class="profile-view-row"><span class="profile-view-label">Gender</span><span class="profile-view-value">${extras.gender || '—'}</span></div>
        <div class="profile-view-row"><span class="profile-view-label">Profile Photo</span>
          <span class="profile-view-value">
            <button style="padding:6px 14px;border:1px solid #e5e7eb;border-radius:6px;font-size:0.85rem;cursor:pointer" onclick="openAvatarPicker()">Change Photo</button>
          </span>
        </div>
      </div>
    `;
  }

  // EDIT MODE
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
      <h2 style="font-family:'Outfit',sans-serif;font-size:1.3rem;font-weight:700">Edit Profile</h2>
      <button style="padding:10px 20px;border-radius:8px;border:1px solid #e5e7eb;color:#6b7280;font-weight:600" onclick="toggleProfileEdit(false)">Cancel</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:16px">
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:8px">
        <div class="avatar-circle" style="width:64px;height:64px;font-size:1.8rem">${state.user.avatar ? `<img src="${state.user.avatar}" class="avatar-img" alt="Profile"/>` : '👤'}</div>
        <button style="padding:8px 16px;border:1px solid #e5e7eb;border-radius:8px;font-size:0.85rem;cursor:pointer" onclick="openAvatarPicker()">Change Photo</button>
      </div>
      <div class="form-row">
        <div class="form-group"><label>First Name</label><input type="text" id="profFirstName" value="${extras.firstName || ''}" placeholder="First Name"/></div>
        <div class="form-group"><label>Last Name</label><input type="text" id="profLastName" value="${extras.lastName || ''}" placeholder="Last Name"/></div>
      </div>
      <div class="form-group"><label>Email</label><input type="email" value="${state.user.email}" disabled style="background:#f3f4f6;color:#9ca3af;cursor:not-allowed"/></div>
      <div class="form-group"><label>Phone</label><input type="tel" id="profPhone" value="${extras.phone || ''}" placeholder="+91 00000 00000"/></div>
      <div class="form-group"><label>Date of Birth</label><input type="date" id="profDob" value="${extras.dob || ''}"/></div>
      <div class="form-group"><label>Gender</label>
        <select id="profGender">
          <option ${extras.gender === 'Male' ? 'selected' : ''}>Male</option>
          <option ${extras.gender === 'Female' ? 'selected' : ''}>Female</option>
          <option ${extras.gender === 'Other' ? 'selected' : ''}>Other</option>
        </select>
      </div>
      <button style="padding:12px 24px;border-radius:8px;background:linear-gradient(135deg,#f97316,#ea580c);color:white;font-weight:700;width:fit-content" onclick="saveProfileDetails()">Save Changes</button>
    </div>
  `;
}

function renderAccountContent(tab) {
  const el = document.getElementById('accountContent');
  if (!el) return;

  const tabs = {
    profile: renderProfileTab(),
    addresses: `
      <h2 style="font-family:'Outfit',sans-serif;font-size:1.3rem;font-weight:700;margin-bottom:24px">My Addresses</h2>
      <div style="border:2px solid #f97316;border-radius:12px;padding:16px;margin-bottom:16px;position:relative">
        <div style="position:absolute;top:-10px;left:14px;background:#f97316;color:white;font-size:0.7rem;font-weight:700;padding:2px 10px;border-radius:10px">DEFAULT</div>
        <div style="font-weight:700">Praveen Kumar</div>
        <div style="color:#6b7280;font-size:0.9rem;margin-top:4px">42, Park Street, Banjara Hills, Hyderabad, Telangana – 500034</div>
        <div style="color:#6b7280;font-size:0.9rem">Phone: +91 98765 43210</div>
        <div style="display:flex;gap:10px;margin-top:10px">
          <button style="padding:6px 14px;border:1px solid #e5e7eb;border-radius:6px;font-size:0.85rem;cursor:pointer">Edit</button>
          <button style="padding:6px 14px;border:1px solid #e5e7eb;border-radius:6px;font-size:0.85rem;cursor:pointer;color:#ef4444">Remove</button>
        </div>
      </div>
      <button style="padding:12px 24px;border-radius:8px;border:2px dashed #e5e7eb;color:#6b7280;font-weight:600;width:100%;cursor:pointer" onclick="showToast('Add address feature coming soon!','success')">+ Add New Address</button>
    `,
    payments: `
      <h2 style="font-family:'Outfit',sans-serif;font-size:1.3rem;font-weight:700;margin-bottom:24px">Saved Payments</h2>
      <div style="border:1px solid #e5e7eb;border-radius:12px;padding:16px;display:flex;align-items:center;gap:12px;margin-bottom:12px">
        <span style="font-size:2rem">💳</span>
        <div><div style="font-weight:700">HDFC Bank Credit Card</div><div style="color:#9ca3af;font-size:0.85rem">**** **** **** 4321 | Expires 08/27</div></div>
      </div>
      <div style="border:1px solid #e5e7eb;border-radius:12px;padding:16px;display:flex;align-items:center;gap:12px;margin-bottom:12px">
        <span style="font-size:2rem">📱</span>
        <div><div style="font-weight:700">UPI - praveen@sbi</div><div style="color:#9ca3af;font-size:0.85rem">SBI UPI</div></div>
      </div>
      <button style="padding:12px 24px;border-radius:8px;border:2px dashed #e5e7eb;color:#6b7280;font-weight:600;cursor:pointer">+ Add Payment Method</button>
    `,
    notifications: `
      <h2 style="font-family:'Outfit',sans-serif;font-size:1.3rem;font-weight:700;margin-bottom:24px">Notification Settings</h2>
      ${['Order updates & shipping', 'Deals & Offers', 'Product recommendations', 'Newsletter', 'Account security alerts'].map((item, i) => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-bottom:1px solid #f0f2f5">
          <span style="font-size:0.95rem">${item}</span>
          <label style="cursor:pointer;position:relative;display:inline-block;width:44px;height:24px">
            <input type="checkbox" ${i < 3 ? 'checked' : ''} style="opacity:0;width:0;height:0"/>
            <span style="position:absolute;inset:0;background:${i < 3 ? '#f97316' : '#e5e7eb'};border-radius:12px;transition:0.3s"></span>
          </label>
        </div>
      `).join('')}
    `,
  };
  el.innerHTML = tabs[tab] || '';
}

// ===== AUTH / LOGIN PAGE =====
function generateAuthParticles() {
  const container = document.getElementById('authParticles');
  if (!container) return;
  let html = '';
  for (let i = 0; i < 30; i++) {
    const size = (Math.random() * 6 + 2).toFixed(1);
    const left = (Math.random() * 100).toFixed(1);
    const delay = (Math.random() * 10).toFixed(1);
    const duration = (Math.random() * 12 + 10).toFixed(1);
    html += `<span class="auth-particle" style="width:${size}px;height:${size}px;left:${left}%;animation-delay:${delay}s;animation-duration:${duration}s"></span>`;
  }
  container.innerHTML = html;
}

function switchAuthTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const tabLogin = document.getElementById('authTabLogin');
  const tabSignup = document.getElementById('authTabSignup');
  const slider = document.getElementById('authTabSlider');

  if (tab === 'login') {
    loginForm.classList.add('active');
    signupForm.classList.remove('active');
    tabLogin.classList.add('active');
    tabSignup.classList.remove('active');
    slider.classList.remove('right');
  } else {
    signupForm.classList.add('active');
    loginForm.classList.remove('active');
    tabSignup.classList.add('active');
    tabLogin.classList.remove('active');
    slider.classList.add('right');
  }
}

function togglePassword(inputId, el) {
  const input = document.getElementById(inputId);
  if (input.type === 'password') {
    input.type = 'text';
    el.textContent = '🙈';
  } else {
    input.type = 'password';
    el.textContent = '👁️';
  }
}

function checkPasswordStrength(value) {
  const bar = document.getElementById('passStrengthBar');
  const label = document.getElementById('passStrengthLabel');
  if (!value) { bar.style.width = '0%'; bar.className = 'pass-strength-bar'; label.textContent = ''; return; }

  let score = 0;
  if (value.length >= 6) score++;
  if (value.length >= 10) score++;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;

  const levels = [
    { width: '20%',  cls: 'weak',   text: 'Weak' },
    { width: '40%',  cls: 'weak',   text: 'Weak' },
    { width: '60%',  cls: 'fair',   text: 'Fair' },
    { width: '80%',  cls: 'good',   text: 'Good' },
    { width: '100%', cls: 'strong', text: 'Strong' },
  ];
  const lvl = levels[Math.min(score, levels.length - 1)];
  bar.style.width = lvl.width;
  bar.className = 'pass-strength-bar ' + lvl.cls;
  label.textContent = lvl.text + ' password';
  label.className = 'pass-strength-label ' + lvl.cls;
}

function handleLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const remember = document.getElementById('rememberMe').checked;

  if (!email || !email.includes('@')) { showToast('❌ Enter a valid email address', 'error'); return; }
  if (!password || password.length < 4) { showToast('❌ Password must be at least 4 characters', 'error'); return; }

  // If this user already exists (signed up before), reuse their saved profile (name, avatar)
  const existing = JSON.parse(localStorage.getItem(`easycart_profile_${email.toLowerCase()}`) || 'null');

  let displayName;
  if (existing && existing.name) {
    displayName = existing.name;
  } else {
    const name = email.split('@')[0].replace(/[^a-zA-Z]/g, ' ').trim() || 'User';
    displayName = name.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || 'User';
  }

  loginUser({ name: displayName, email, avatar: existing?.avatar || null }, remember);
  showToast(`👋 Welcome back, ${displayName}!`, 'success');
  showPage('home');
}

function handleSignup() {
  const firstName = document.getElementById('signupFirstName').value.trim();
  const lastName = document.getElementById('signupLastName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value;
  const agree = document.getElementById('agreeTerms').checked;

  if (!firstName || !lastName) { showToast('❌ Please enter your full name', 'error'); return; }
  if (!email || !email.includes('@')) { showToast('❌ Enter a valid email address', 'error'); return; }
  if (!password || password.length < 6) { showToast('❌ Password must be at least 6 characters', 'error'); return; }
  if (!agree) { showToast('❌ Please agree to the Terms & Privacy Policy', 'error'); return; }

  const displayName = `${firstName} ${lastName}`;
  loginUser({ name: displayName, email, avatar: null }, true);
  showToast(`🎉 Account created! Welcome, ${firstName}!`, 'success');
  showPage('home');
}

function socialLogin(provider) {
  const email = `user@${provider.toLowerCase()}.com`;
  const existing = JSON.parse(localStorage.getItem(`easycart_profile_${email.toLowerCase()}`) || 'null');
  loginUser({ name: existing?.name || `${provider} User`, email, avatar: existing?.avatar || null }, true);
  showToast(`✅ Signed in with ${provider}`, 'success');
  showPage('home');
}

function loginUser(user, remember = true) {
  state.user = user;

  // Save this user's profile (name/avatar) for next time, independent of session storage choice
  localStorage.setItem(`easycart_profile_${user.email.toLowerCase()}`, JSON.stringify(user));

  // Persist the active session either long-term (localStorage) or per-browser-session (sessionStorage)
  if (remember) {
    localStorage.setItem('easycart_user', JSON.stringify(user));
    sessionStorage.removeItem('easycart_user');
  } else {
    sessionStorage.setItem('easycart_user', JSON.stringify(user));
    localStorage.removeItem('easycart_user');
  }

  // Switch to this user's own cart/wishlist/orders
  loadUserData();
  updateBadges();
  try { renderCart(); } catch(e) {}
  try { renderWishlist(); } catch(e) {}
  try { renderOrders(); } catch(e) {}
  updateLoginUI();
}

function logoutUser() {
  state.user = null;
  localStorage.removeItem('easycart_user');
  sessionStorage.removeItem('easycart_user');

  // Switch back to guest cart/wishlist/orders
  loadUserData();
  updateBadges();
  try { renderCart(); } catch(e) {}
  try { renderWishlist(); } catch(e) {}
  try { renderOrders(); } catch(e) {}
  updateLoginUI();
  showToast('👋 You have been logged out', 'success');
  showPage('home');
}

function updateLoginUI() {
  const label = document.getElementById('loginActionLabel');
  const accName = document.getElementById('accountName');
  const accEmail = document.getElementById('accountEmail');
  const avatarEl = document.getElementById('accountAvatar');

  if (state.user) {
    if (label) label.textContent = 'Logout';
    if (accName) accName.textContent = state.user.name;
    if (accEmail) accEmail.textContent = state.user.email;
    if (avatarEl) {
      avatarEl.innerHTML = state.user.avatar
        ? `<img src="${state.user.avatar}" alt="Profile" class="avatar-img"/>`
        : '👤';
    }
  } else {
    if (label) label.textContent = 'Login';
    if (accName) accName.textContent = 'Guest User';
    if (accEmail) accEmail.textContent = 'guest@easycart.com';
    if (avatarEl) avatarEl.innerHTML = '👤';
  }
}

function handleLoginActionClick() {
  if (state.user) {
    logoutUser();
  } else {
    showPage('login');
    switchAuthTab('login');
  }
}

// ===== PROFILE AVATAR =====
const AVATAR_GALLERY = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Aria',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Luna',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Milo',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Nova',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Zoe',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Kai',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Priya',
];

let pendingAvatar = null;

function openAvatarPicker() {
  if (!state.user) { showToast('🔐 Please login to set a profile photo', 'error'); showPage('login'); return; }
  pendingAvatar = state.user.avatar || null;
  renderAvatarPreview();
  document.getElementById('avatarGallery').classList.add('hidden');
  document.getElementById('avatarModal').classList.remove('hidden');
}

function renderAvatarPreview() {
  const preview = document.getElementById('avatarPreview');
  preview.innerHTML = pendingAvatar ? `<img src="${pendingAvatar}" alt="Preview" class="avatar-img"/>` : '👤';
}

function handleAvatarFileSelect(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { showToast('❌ Please select an image file', 'error'); return; }
  if (file.size > 3 * 1024 * 1024) { showToast('❌ Image too large (max 3MB)', 'error'); return; }

  const reader = new FileReader();
  reader.onload = (e) => {
    pendingAvatar = e.target.result;
    renderAvatarPreview();
    document.getElementById('avatarGallery').classList.add('hidden');
  };
  reader.readAsDataURL(file);
}

function toggleAvatarGallery() {
  const gallery = document.getElementById('avatarGallery');
  if (!gallery.classList.contains('hidden')) {
    gallery.classList.add('hidden');
    return;
  }
  gallery.innerHTML = AVATAR_GALLERY.map(url => `
    <div class="avatar-gallery-item ${pendingAvatar === url ? 'selected' : ''}" onclick="selectGalleryAvatar('${url}')">
      <img src="${url}" alt="Avatar option"/>
    </div>
  `).join('');
  gallery.classList.remove('hidden');
}

function selectGalleryAvatar(url) {
  pendingAvatar = url;
  renderAvatarPreview();
  document.querySelectorAll('.avatar-gallery-item').forEach(el => el.classList.remove('selected'));
  const items = document.querySelectorAll('.avatar-gallery-item img');
  items.forEach(img => { if (img.src === url) img.parentElement.classList.add('selected'); });
}

function removeAvatar() {
  pendingAvatar = null;
  renderAvatarPreview();
}

function saveAvatar() {
  if (!state.user) return;
  state.user.avatar = pendingAvatar;
  localStorage.setItem(`easycart_profile_${state.user.email.toLowerCase()}`, JSON.stringify(state.user));

  // Update whichever session storage currently holds the active user
  if (localStorage.getItem('easycart_user')) localStorage.setItem('easycart_user', JSON.stringify(state.user));
  if (sessionStorage.getItem('easycart_user')) sessionStorage.setItem('easycart_user', JSON.stringify(state.user));

  updateLoginUI();
  closeModal('avatarModal');
  showToast('✅ Profile photo updated!', 'success');
  renderAccountContent('profile');
}

// ===== UTILITIES =====
function updateBadges() {
  const cartCount = state.cart.reduce((acc, i) => acc + i.qty, 0);
  const wishCount = state.wishlist.length;
  document.getElementById('cartBadge').textContent = cartCount;
  document.getElementById('wishlistBadge').textContent = wishCount;
}

function animateCartBadge() {
  const badge = document.getElementById('cartBadge');
  badge.style.animation = 'none';
  requestAnimationFrame(() => {
    badge.style.animation = 'badgePop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
  });
}

function showToast(msg, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => toast.classList.remove('show'), 3000);
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function initScrollTopBtn() {
  const btn = document.getElementById('scrollTopBtn');
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  });
}

function shareProduct(id) {
  const p = getProductById(id);
  if (!p) return;
  if (navigator.share) {
    navigator.share({ title: p.name, text: `Check out ${p.name} on EasyCart!`, url: window.location.href });
  } else {
    navigator.clipboard?.writeText(window.location.href);
    showToast('🔗 Link copied to clipboard!', 'success');
  }
}

function subscribeNewsletter() {
  const email = document.getElementById('newsletterEmail').value;
  if (!email || !email.includes('@')) { showToast('❌ Enter a valid email', 'error'); return; }
  showToast('✅ Subscribed! Watch your inbox for exclusive deals.', 'success');
  document.getElementById('newsletterEmail').value = '';
}

// ===== Close modals on overlay click =====
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.classList.add('hidden');
  });
});

// ===== Keyboard shortcuts =====
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden'));
    document.getElementById('searchSuggestions').classList.add('hidden');
    const sidebar = document.getElementById('filtersSidebar');
    if (sidebar.classList.contains('open')) sidebar.classList.remove('open');
  }
});

console.log('🛒 EasyCart App Loaded Successfully!');
console.log(`📦 Total Products: ${PRODUCTS.length}`);
console.log(`📂 Categories: ${CATEGORIES.length}`);

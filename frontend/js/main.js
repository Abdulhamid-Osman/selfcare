import auth from './auth.js';
import { productsAPI } from './api.js';

class MainApp {
  constructor() {
    this.init();
  }

  init() {
    this.setupNavigation();
    this.loadFeaturedProducts();
    this.setupSearch();
  }

  setupNavigation() {
    // Mobile menu toggle
    const navbarToggler = document.querySelector('.navbar-toggler');
    if (navbarToggler) {
      navbarToggler.addEventListener('click', () => {
        const navbarCollapse = document.querySelector('.navbar-collapse');
        navbarCollapse.classList.toggle('show');
      });
    }
  }

  async loadFeaturedProducts() {
    const featuredContainer = document.getElementById('featuredProducts');
    if (!featuredContainer) return;

    try {
      const products = await productsAPI.getAll({ category: 'skincare' });
      const featuredProducts = products.slice(0, 4); // Get first 4 products

      featuredContainer.innerHTML = featuredProducts.map(product => `
        <div class="col-md-3 mb-4">
          <div class="card h-100 product-card">
            <img src="${product.image || '/images/default-product.jpg'}" 
                 class="card-img-top" 
                 alt="${product.name}"
                 style="height: 200px; object-fit: cover;">
            <div class="card-body d-flex flex-column">
              <h5 class="card-title">${product.name}</h5>
              <p class="card-text flex-grow-1">${product.description.substring(0, 100)}...</p>
              <div class="mt-auto">
                <p class="h5 text-primary">ksh${product.price}</p>
                <button class="btn btn-primary btn-sm add-to-cart" 
                        data-product-id="${product._id}"
                        data-product-name="${product.name}"
                        data-product-price="${product.price}">
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      `).join('');

      this.setupAddToCartButtons();
    } catch (error) {
      console.error('Error loading featured products:', error);
    }
  }

  setupAddToCartButtons() {
    const addToCartButtons = document.querySelectorAll('.add-to-cart');
    addToCartButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        if (!auth.currentUser) {
          auth.showAlert('Please login to add items to cart', 'warning');
          return;
        }

        const productId = e.target.dataset.productId;
        const productName = e.target.dataset.productName;
        const productPrice = parseFloat(e.target.dataset.productPrice);

        this.addToCart({
          _id: productId,
          name: productName,
          price: productPrice,
          quantity: 1
        });

        auth.showAlert(`${productName} added to cart!`, 'success');
      });
    });
  }

  addToCart(product) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    const existingItem = cart.find(item => item._id === product._id);
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      cart.push(product);
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    this.updateCartCount();
  }

  updateCartCount() {
    const cartCount = document.getElementById('cartCount');
    if (cartCount) {
      const cart = JSON.parse(localStorage.getItem('cart')) || [];
      const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
      cartCount.textContent = totalItems;
      cartCount.style.display = totalItems > 0 ? 'inline' : 'none';
    }
  }

  setupSearch() {
    const searchForm = document.getElementById('searchForm');
    if (searchForm) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
          window.location.href = `products.html?search=${encodeURIComponent(searchInput.value)}`;
        }
      });
    }
  }
}

// Initialize main app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new MainApp();
});
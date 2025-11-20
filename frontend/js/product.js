import auth from './auth.js';
import { productsAPI } from './api.js';

class ProductManager {
    constructor() {
        this.currentFilters = {
            category: '',
            search: ''
        };
        this.init();
    }

    init() {
        this.loadProducts();
        this.setupEventListeners();
        this.setupFilters();
    }

    setupEventListeners() {
        // Search functionality
        const searchForm = document.getElementById('searchForm');
        if (searchForm) {
            searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const searchInput = document.getElementById('searchInput');
                this.currentFilters.search = searchInput.value;
                this.loadProducts();
            });
        }

        // Category filter
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.addEventListener('change', (e) => {
                this.currentFilters.category = e.target.value;
                this.loadProducts();
            });
        }

        // Clear filters
        const clearFilters = document.getElementById('clearFilters');
        if (clearFilters) {
            clearFilters.addEventListener('click', () => {
                this.currentFilters = { category: '', search: '' };
                document.getElementById('categoryFilter').value = '';
                document.getElementById('searchInput').value = '';
                this.loadProducts();
            });
        }
    }

    setupFilters() {
        const urlParams = new URLSearchParams(window.location.search);
        const search = urlParams.get('search');
        const category = urlParams.get('category');

        if (search) {
            this.currentFilters.search = search;
            document.getElementById('searchInput').value = search;
        }
        if (category) {
            this.currentFilters.category = category;
            document.getElementById('categoryFilter').value = category;
        }
    }

    async loadProducts() {
        const productsContainer = document.getElementById('productsContainer');
        const loadingElement = document.getElementById('loadingProducts');
        
        if (loadingElement) loadingElement.style.display = 'block';
        if (productsContainer) productsContainer.innerHTML = '';

        try {
            const products = await productsAPI.getAll(this.currentFilters);
            
            if (loadingElement) loadingElement.style.display = 'none';
            
            if (products.length === 0) {
                productsContainer.innerHTML = `
                    <div class="col-12 text-center py-5">
                        <i class="fas fa-search fa-3x text-muted mb-3"></i>
                        <h4>No products found</h4>
                        <p class="text-muted">Try adjusting your search or filters</p>
                    </div>
                `;
                return;
            }

            productsContainer.innerHTML = products.map(product => `
                <div class="col-md-6 col-lg-4 col-xl-3 mb-4">
                    <div class="card h-100 product-card">
                        <img src="${product.image || '/images/default-product.jpg'}" 
                             class="card-img-top" 
                             alt="${product.name}"
                             style="height: 200px; object-fit: cover;"
                             onerror="this.src='/images/default-product.jpg'">
                        <div class="card-body d-flex flex-column">
                            <h5 class="card-title">${product.name}</h5>
                            <p class="card-text text-muted small">${product.category}</p>
                            <p class="card-text flex-grow-1">${product.description.substring(0, 100)}...</p>
                            <div class="mt-auto">
                                <p class="h5 text-primary mb-2">ksh${product.price}</p>
                                <div class="d-flex justify-content-between align-items-center">
                                    <span class="badge ${product.stock > 0 ? 'bg-success' : 'bg-danger'}">
                                        ${product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                                    </span>
                                    <button class="btn btn-primary btn-sm add-to-cart" 
                                            data-product-id="${product._id}"
                                            data-product-name="${product.name}"
                                            data-product-price="${product.price}"
                                            ${product.stock === 0 ? 'disabled' : ''}>
                                        <i class="fas fa-cart-plus"></i> Add to Cart
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `).join('');

            this.setupAddToCartButtons();
        } catch (error) {
            console.error('Error loading products:', error);
            if (productsContainer) {
                productsContainer.innerHTML = `
                    <div class="col-12 text-center py-5">
                        <i class="fas fa-exclamation-triangle fa-3x text-danger mb-3"></i>
                        <h4>Error loading products</h4>
                        <p class="text-muted">Please try again later</p>
                    </div>
                `;
            }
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

                const productId = e.target.closest('button').dataset.productId;
                const productName = e.target.closest('button').dataset.productName;
                const productPrice = parseFloat(e.target.closest('button').dataset.productPrice);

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
}

// Initialize product manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ProductManager();
});
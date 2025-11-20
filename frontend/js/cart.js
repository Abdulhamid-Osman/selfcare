import auth from './auth.js';

class CartManager {
    constructor() {
        this.cart = [];
        this.init();
    }

    init() {
        this.loadCart();
        this.setupEventListeners();
        this.updateCartDisplay();
    }

    loadCart() {
        this.cart = JSON.parse(localStorage.getItem('cart')) || [];
    }

    saveCart() {
        localStorage.setItem('cart', JSON.stringify(this.cart));
        this.updateCartCount();
    }

    setupEventListeners() {
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('increase-quantity')) {
                this.updateQuantity(e.target.dataset.productId, 1);
            } else if (e.target.classList.contains('decrease-quantity')) {
                this.updateQuantity(e.target.dataset.productId, -1);
            } else if (e.target.classList.contains('remove-item')) {
                this.removeItem(e.target.dataset.productId);
            }
        });

        const clearCartBtn = document.getElementById('clearCart');
        if (clearCartBtn) {
            clearCartBtn.addEventListener('click', () => this.clearCart());
        }

        const checkoutBtn = document.getElementById('proceedToCheckout');
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => this.proceedToCheckout());
        }
    }

    updateQuantity(productId, change) {
        const item = this.cart.find(item => item._id === productId);
        if (item) {
            item.quantity += change;
            if (item.quantity <= 0) {
                this.removeItem(productId);
            } else {
                this.saveCart();
                this.updateCartDisplay();
            }
        }
    }

    removeItem(productId) {
        this.cart = this.cart.filter(item => item._id !== productId);
        this.saveCart();
        this.updateCartDisplay();
        auth.showAlert('Item removed from cart', 'info');
    }

    clearCart() {
        if (this.cart.length === 0) return;

        if (confirm('Are you sure you want to clear your cart?')) {
            this.cart = [];
            this.saveCart();
            this.updateCartDisplay();
            auth.showAlert('Cart cleared', 'info');
        }
    }

    updateCartDisplay() {
        const cartSection = document.getElementById('cartSection');
        const cartContainer = document.getElementById('cartItems');
        const emptyCart = document.getElementById('emptyCart');
        const cartSummary = document.getElementById('cartSummary');
        const totalItems = document.getElementById('totalItems');
        const subtotal = document.getElementById('subtotal');

        if (this.cart.length === 0) {
            if (cartSection) cartSection.style.display = 'none';
            if (emptyCart) emptyCart.style.display = 'block';
            if (cartSummary) cartSummary.style.display = 'none';
            return;
        }

        if (emptyCart) emptyCart.style.display = 'none';
        if (cartSection) cartSection.style.display = 'block';
        if (cartSummary) cartSummary.style.display = 'block';

        if (cartContainer) {
            cartContainer.innerHTML = this.cart.map(item => `
                <div class="card mb-3">
                    <div class="card-body">
                        <div class="row align-items-center">
                            <div class="col-md-2">
                                <img src="/images/default-product.jpg" 
                                     class="img-fluid rounded" 
                                     alt="${item.name}"
                                     style="height: 80px; object-fit: cover;">
                            </div>
                            <div class="col-md-4">
                                <h5 class="card-title">${item.name}</h5>
                                <p class="text-muted mb-0">ksh${item.price}</p>
                            </div>
                            <div class="col-md-3">
                                <div class="d-flex align-items-center">
                                    <button class="btn btn-outline-secondary btn-sm decrease-quantity" 
                                            data-product-id="${item._id}">
                                        <i class="fas fa-minus"></i>
                                    </button>
                                    <span class="mx-3">${item.quantity}</span>
                                    <button class="btn btn-outline-secondary btn-sm increase-quantity" 
                                            data-product-id="${item._id}">
                                        <i class="fas fa-plus"></i>
                                    </button>
                                </div>
                            </div>
                            <div class="col-md-2">
                                <h5 class="text-primary">ksh${(item.price * item.quantity).toFixed(2)}</h5>
                            </div>
                            <div class="col-md-1">
                                <button class="btn btn-danger btn-sm remove-item" 
                                        data-product-id="${item._id}">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `).join('');
        }

        const total = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const itemsCount = this.cart.reduce((sum, item) => sum + item.quantity, 0);

        if (totalItems) totalItems.textContent = itemsCount;
        if (subtotal) subtotal.textContent = total.toFixed(2);
    }

    updateCartCount() {
        const cartCount = document.getElementById('cartCount');
        if (cartCount) {
            const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
            cartCount.textContent = totalItems;
            cartCount.style.display = totalItems > 0 ? 'inline' : 'none';
        }
    }

    proceedToCheckout() {
        if (!auth.currentUser) {
            auth.showAlert('Please login to proceed to checkout', 'warning');
            window.location.href = 'login.html';
            return;
        }

        if (this.cart.length === 0) {
            auth.showAlert('Your cart is empty', 'warning');
            return;
        }

        window.location.href = 'checkout.html';
    }

    getCartTotal() {
        return this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }

    getCartItems() {
        return this.cart;
    }
}

const cartManager = new CartManager();
export default cartManager;

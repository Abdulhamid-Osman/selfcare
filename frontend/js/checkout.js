import auth from '/js/auth.js';
import cartManager from '/js/cart.js';
import { ordersAPI } from '/js/api.js';

class CheckoutManager {
    constructor() {
        this.cart = [];
        this.init();
    }

    init() {
        if (!auth.requireAuth()) return;

        this.loadCart();
        this.setupEventListeners();
        this.calculateTotals();
        this.loadUserProfile();
    }

    loadCart() {
        this.cart = cartManager.getCartItems();
        if (this.cart.length === 0) {
            window.location.href = '/cart.html';
            return;
        }
        this.displayOrderSummary();
    }

    async loadUserProfile() {
        try {
            const profile = await authAPI.getProfile();
            this.populateUserInfo(profile);
        } catch (error) {
            console.error('Error loading user profile:', error);
        }
    }

    populateUserInfo(profile) {
        if (profile.address) {
            document.getElementById('street').value = profile.address.street || '';
            document.getElementById('city').value = profile.address.city || '';
            document.getElementById('state').value = profile.address.state || '';
            document.getElementById('zipCode').value = profile.address.zipCode || '';
        }
    }

    setupEventListeners() {
        const checkoutForm = document.getElementById('checkoutForm');
        if (checkoutForm) {
            checkoutForm.addEventListener('submit', (e) => this.handleCheckout(e));
        }

        // Payment method toggle
        const paymentMethods = document.querySelectorAll('input[name="paymentMethod"]');
        paymentMethods.forEach(method => {
            method.addEventListener('change', (e) => this.togglePaymentMethod(e.target.value));
        });

        // Real-time validation
        const formInputs = document.querySelectorAll('#checkoutForm input');
        formInputs.forEach(input => {
            input.addEventListener('change', () => this.validateForm());
        });
    }

    togglePaymentMethod(method) {
        const mpesaSection = document.getElementById('mpesaSection');
        const codSection = document.getElementById('codSection');
        const mpesaReference = document.getElementById('mpesaReference');

        if (method === 'mpesa') {
            mpesaSection.style.display = 'block';
            codSection.style.display = 'none';
            mpesaReference.required = true;
        } else {
            mpesaSection.style.display = 'none';
            codSection.style.display = 'block';
            mpesaReference.required = false;
        }
        this.validateForm();
    }

    displayOrderSummary() {
        const orderSummary = document.getElementById('orderSummary');
        const subtotal = cartManager.getCartTotal();
        const shipping = 5.00;
        const tax = subtotal * 0.08; // 8% tax
        const total = subtotal + shipping + tax;

        // Update amounts in payment sections
        document.getElementById('mpesaAmount').textContent = total.toFixed(2);
        document.getElementById('codAmount').textContent = total.toFixed(2);

        orderSummary.innerHTML = this.cart.map(item => `
            <div class="d-flex justify-content-between align-items-center mb-2">
                <div>
                    <h6 class="mb-0">${item.name}</h6>
                    <small class="text-muted">Qty: ${item.quantity}</small>
                </div>
                <span>ksh${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        `).join('') + `
            <hr>
            <div class="d-flex justify-content-between mb-1">
                <span>Subtotal:</span>
                <span>ksh${subtotal.toFixed(2)}</span>
            </div>
            <div class="d-flex justify-content-between mb-1">
                <span>Shipping:</span>
                <span>ksh${shipping.toFixed(2)}</span>
            </div>
            <div class="d-flex justify-content-between mb-1">
                <span>Tax:</span>
                <span>ksh${tax.toFixed(2)}</span>
            </div>
            <hr>
            <div class="d-flex justify-content-between mb-3">
                <strong>Total:</strong>
                <strong>ksh${total.toFixed(2)}</strong>
            </div>
        `;

        // Update hidden total field
        document.getElementById('totalAmount').value = total.toFixed(2);
    }

    calculateTotals() {
        const subtotal = cartManager.getCartTotal();
        const shipping = 5.00;
        const tax = subtotal * 0.08;
        const total = subtotal + shipping + tax;

        document.getElementById('checkoutSubtotal').textContent = subtotal.toFixed(2);
        document.getElementById('checkoutShipping').textContent = shipping.toFixed(2);
        document.getElementById('checkoutTax').textContent = tax.toFixed(2);
        document.getElementById('checkoutTotal').textContent = total.toFixed(2);
    }

    validateForm() {
        const requiredFields = ['street', 'city', 'state', 'zipCode'];
        const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;

        // Basic form validation
        const isFormValid = requiredFields.every(field => {
            const value = document.getElementById(field).value.trim();
            return value !== '';
        });

        // M-Pesa specific validation
        let isPaymentValid = true;
        if (paymentMethod === 'mpesa') {
            const mpesaReference = document.getElementById('mpesaReference').value.trim();
            isPaymentValid = mpesaReference !== '' && mpesaReference.length >= 5;
        }

        const submitBtn = document.getElementById('placeOrderBtn');
        submitBtn.disabled = !(isFormValid && isPaymentValid);

        return isFormValid && isPaymentValid;
    }

    async handleCheckout(e) {
        e.preventDefault();

        if (!this.validateForm()) {
            auth.showAlert('Please fill all required fields correctly', 'warning');
            return;
        }

        const submitBtn = document.getElementById('placeOrderBtn');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Processing...';

        try {
            const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
            const mpesaReference = paymentMethod === 'mpesa' ? document.getElementById('mpesaReference').value.trim() : null;

            const orderData = {
                orderItems: this.cart.map(item => ({
                    product: item._id,
                    quantity: item.quantity,
                    price: item.price
                })),
                shippingAddress: {
                    street: document.getElementById('street').value,
                    city: document.getElementById('city').value,
                    state: document.getElementById('state').value,
                    zipCode: document.getElementById('zipCode').value
                },
                paymentMethod: paymentMethod,
                mpesaReference: mpesaReference,
                totalAmount: parseFloat(document.getElementById('totalAmount').value),
                paymentStatus: paymentMethod === 'cash_on_delivery' ? 'pending' : 'completed'
            };

            const order = await ordersAPI.create(orderData);
            
            // Clear cart
            localStorage.removeItem('cart');
            cartManager.updateCartCount();
            
            const successMessage = paymentMethod === 'cash_on_delivery' 
                ? 'Order placed successfully! Pay when your order is delivered.' 
                : 'Order placed successfully! M-Pesa payment confirmed.';
            
            auth.showAlert(successMessage, 'success');
            
            setTimeout(() => {
                window.location.href = '/orders.html';
            }, 2000);

        } catch (error) {
            console.error('Checkout error:', error);
            auth.showAlert(error.message || 'Error placing order', 'danger');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Place Order';
        }
    }
}

// Initialize checkout manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new CheckoutManager();
});
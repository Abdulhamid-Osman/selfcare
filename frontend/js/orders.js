import auth from './auth.js';
import { ordersAPI } from './api.js';

class OrderManager {
    constructor() {
        this.userOrders = [];
        this.init();
    }

    async init() {
        if (!auth.requireAuth()) return;
        await this.loadUserOrders();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Status filter for orders
        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', () => this.filterOrders());
        }

        // Date filter
        const dateFilter = document.getElementById('dateFilter');
        if (dateFilter) {
            dateFilter.addEventListener('change', () => this.filterOrders());
        }

        // Search functionality
        const searchForm = document.getElementById('searchOrders');
        if (searchForm) {
            searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.filterOrders();
            });
        }
    }

    async loadUserOrders() {
        const loadingElement = document.getElementById('loadingOrders');
        const ordersContainer = document.getElementById('ordersList');
        const emptyOrders = document.getElementById('emptyOrders');

        if (loadingElement) loadingElement.style.display = 'block';
        if (ordersContainer) ordersContainer.innerHTML = '';
        if (emptyOrders) emptyOrders.style.display = 'none';

        try {
            this.userOrders = await ordersAPI.getUserOrders();
            this.filteredOrders = [...this.userOrders];
            
            loadingElement.style.display = 'none';
            this.displayOrders();
            
        } catch (error) {
            console.error('Error loading orders:', error);
            loadingElement.style.display = 'none';
            if (ordersContainer) {
                ordersContainer.innerHTML = `
                    <div class="col-12 text-center py-5">
                        <i class="fas fa-exclamation-triangle fa-3x text-danger mb-3"></i>
                        <h4>Error loading orders</h4>
                        <p class="text-muted">Please try again later</p>
                        <button class="btn btn-primary mt-2" onclick="orderManager.loadUserOrders()">
                            Try Again
                        </button>
                    </div>
                `;
            }
        }
    }

    filterOrders() {
        const statusFilter = document.getElementById('statusFilter')?.value;
        const dateFilter = document.getElementById('dateFilter')?.value;
        const searchTerm = document.getElementById('searchInput')?.value.toLowerCase();

        let filtered = this.userOrders;

        // Filter by status
        if (statusFilter) {
            filtered = filtered.filter(order => order.orderStatus === statusFilter);
        }

        // Filter by date
        if (dateFilter) {
            const now = new Date();
            let startDate;

            switch (dateFilter) {
                case 'today':
                    startDate = new Date(now.setHours(0, 0, 0, 0));
                    break;
                case 'week':
                    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    break;
                case 'month':
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    break;
                case 'year':
                    startDate = new Date(now.getFullYear(), 0, 1);
                    break;
            }

            if (startDate) {
                filtered = filtered.filter(order => new Date(order.createdAt) >= startDate);
            }
        }

        // Filter by search
        if (searchTerm) {
            filtered = filtered.filter(order =>
                order._id.toLowerCase().includes(searchTerm) ||
                order.orderItems.some(item => 
                    item.product?.name.toLowerCase().includes(searchTerm)
                )
            );
        }

        this.filteredOrders = filtered;
        this.displayOrders();
    }

    displayOrders() {
        const ordersContainer = document.getElementById('ordersList');
        const emptyOrders = document.getElementById('emptyOrders');
        const ordersSummary = document.getElementById('ordersSummary');

        if (!ordersContainer) return;

        if (this.filteredOrders.length === 0) {
            ordersContainer.innerHTML = '';
            if (emptyOrders) emptyOrders.style.display = 'block';
            if (ordersSummary) ordersSummary.style.display = 'none';
            return;
        }

        if (emptyOrders) emptyOrders.style.display = 'none';
        if (ordersSummary) ordersSummary.style.display = 'block';

        // Update summary
        if (ordersSummary) {
            const totalOrders = this.filteredOrders.length;
            const totalAmount = this.filteredOrders.reduce((sum, order) => sum + order.totalAmount, 0);
            ordersSummary.innerHTML = `
                <div class="alert alert-info">
                    <strong>${totalOrders}</strong> order${totalOrders !== 1 ? 's' : ''} found • 
                    Total spent: <strong>ksh${totalAmount.toFixed(2)}</strong>
                </div>
            `;
        }

        ordersContainer.innerHTML = this.filteredOrders.map(order => {
            const orderDate = new Date(order.createdAt);
            const itemsCount = order.orderItems.reduce((sum, item) => sum + item.quantity, 0);
            const isRecent = (new Date() - orderDate) < 24 * 60 * 60 * 1000; // Within 24 hours
            
            return `
                <div class="col-12 mb-4">
                    <div class="card ${isRecent ? 'border-primary' : ''}">
                        <div class="card-header">
                            <div class="row align-items-center">
                                <div class="col-md-6">
                                    <h5 class="mb-1">
                                        Order #${order._id.substring(0, 8).toUpperCase()}
                                        ${isRecent ? '<span class="badge bg-primary ms-2">New</span>' : ''}
                                    </h5>
                                    <small class="text-muted">
                                        <i class="fas fa-calendar me-1"></i>
                                        ${orderDate.toLocaleDateString()} at ${orderDate.toLocaleTimeString()}
                                    </small>
                                </div>
                                <div class="col-md-6 text-md-end">
                                    <span class="badge ${this.getStatusBadgeClass(order.orderStatus)} me-2">
                                        ${this.formatStatus(order.orderStatus)}
                                    </span>
                                    <span class="badge ${this.getPaymentBadgeClass(order.paymentStatus)}">
                                        ${this.formatStatus(order.paymentStatus)}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div class="card-body">
                            <!-- Order Items -->
                            <div class="mb-4">
                                <h6>Order Items (${itemsCount})</h6>
                                <div class="row">
                                    ${order.orderItems.map(item => `
                                        <div class="col-md-6 mb-3">
                                            <div class="d-flex align-items-center">
                                                <img src="/images/default-product.jpg" 
                                                     class="img-thumbnail me-3" 
                                                     alt="${item.product?.name || 'Product'}"
                                                     style="width: 60px; height: 60px; object-fit: cover;">
                                                <div class="flex-grow-1">
                                                    <h6 class="mb-1">${item.product?.name || 'Product'}</h6>
                                                    <small class="text-muted">
                                                        Qty: ${item.quantity} • 
                                                        ksh${item.price.toFixed(2)} each
                                                    </small>
                                                </div>
                                                <div class="text-end">
                                                    <strong>ksh${(item.price * item.quantity).toFixed(2)}</strong>
                                                </div>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>

                            <!-- Shipping and Total -->
                            <div class="row">
                                <div class="col-md-6">
                                    <h6>Shipping Information</h6>
                                    ${order.shippingAddress ? `
                                        <p class="mb-1">
                                            <i class="fas fa-map-marker-alt text-muted me-2"></i>
                                            ${order.shippingAddress.street}
                                        </p>
                                        <p class="mb-0 text-muted">
                                            ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}
                                        </p>
                                    ` : `
                                        <p class="text-muted mb-0">No shipping address provided</p>
                                    `}
                                </div>
                                <div class="col-md-6 text-md-end">
                                    <div class="order-total">
                                        <h5 class="text-primary">ksh${order.totalAmount.toFixed(2)}</h5>
                                        <small class="text-muted">Including shipping and tax</small>
                                    </div>
                                    ${order.orderStatus === 'processing' ? `
                                        <button class="btn btn-outline-danger btn-sm mt-2" 
                                                onclick="orderManager.cancelOrder('${order._id}')">
                                            <i class="fas fa-times me-1"></i>Cancel Order
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                        <div class="card-footer bg-transparent">
                            <div class="row align-items-center">
                                <div class="col-md-6">
                                    <small class="text-muted">
                                        Order ID: ${order._id}
                                    </small>
                                </div>
                                <div class="col-md-6 text-md-end">
                                    <button class="btn btn-outline-primary btn-sm" 
                                            onclick="orderManager.viewOrderDetails('${order._id}')">
                                        <i class="fas fa-eye me-1"></i>View Details
                                    </button>
                                    ${order.orderStatus === 'delivered' ? `
                                        <button class="btn btn-outline-success btn-sm ms-1">
                                            <i class="fas fa-redo me-1"></i>Reorder
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    viewOrderDetails(orderId) {
        const order = this.userOrders.find(o => o._id === orderId);
        if (!order) return;

        const orderDate = new Date(order.createdAt);
        const itemsCount = order.orderItems.reduce((sum, item) => sum + item.quantity, 0);

        const modalHtml = `
            <div class="modal fade" id="orderDetailsModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Order Details - #${order._id.substring(0, 8).toUpperCase()}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row mb-4">
                                <div class="col-md-6">
                                    <h6>Order Information</h6>
                                    <p class="mb-1"><strong>Order Date:</strong> ${orderDate.toLocaleString()}</p>
                                    <p class="mb-1"><strong>Items:</strong> ${itemsCount}</p>
                                    <p class="mb-0"><strong>Total:</strong> $${order.totalAmount.toFixed(2)}</p>
                                </div>
                                <div class="col-md-6">
                                    <h6>Status</h6>
                                    <span class="badge ${this.getStatusBadgeClass(order.orderStatus)} me-2">
                                        ${this.formatStatus(order.orderStatus)}
                                    </span>
                                    <span class="badge ${this.getPaymentBadgeClass(order.paymentStatus)}">
                                        ${this.formatStatus(order.paymentStatus)}
                                    </span>
                                </div>
                            </div>

                            <h6>Order Items</h6>
                            <div class="table-responsive">
                                <table class="table table-sm">
                                    <thead>
                                        <tr>
                                            <th>Product</th>
                                            <th>Price</th>
                                            <th>Quantity</th>
                                            <th>Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${order.orderItems.map(item => `
                                            <tr>
                                                <td>
                                                    <div class="d-flex align-items-center">
                                                        <img src="/images/default-product.jpg" 
                                                             class="img-thumbnail me-2" 
                                                             style="width: 40px; height: 40px; object-fit: cover;"
                                                             alt="${item.product?.name || 'Product'}">
                                                        <span>${item.product?.name || 'Product'}</span>
                                                    </div>
                                                </td>
                                                <td>ksh${item.price.toFixed(2)}</td>
                                                <td>${item.quantity}</td>
                                                <td><strong>ksh${(item.price * item.quantity).toFixed(2)}</strong></td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>

                            ${order.shippingAddress ? `
                                <div class="row mt-4">
                                    <div class="col-12">
                                        <h6>Shipping Address</h6>
                                        <div class="card">
                                            <div class="card-body">
                                                <p class="mb-1"><strong>${order.shippingAddress.street}</strong></p>
                                                <p class="mb-0">
                                                    ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ` : ''}

                            <div class="row mt-4">
                                <div class="col-12 text-end">
                                    <h4>Total: ksh${order.totalAmount.toFixed(2)}</h4>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            ${order.orderStatus === 'delivered' ? `
                                <button class="btn btn-primary" onclick="orderManager.reorder('${order._id}')">
                                    <i class="fas fa-redo me-1"></i>Reorder All Items
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal if any
        const existingModal = document.getElementById('orderDetailsModal');
        if (existingModal) existingModal.remove();

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        const modal = new bootstrap.Modal(document.getElementById('orderDetailsModal'));
        modal.show();
    }

    async cancelOrder(orderId) {
        if (!confirm('Are you sure you want to cancel this order? This action cannot be undone.')) {
            return;
        }

        try {
            
            auth.showAlert('Order cancellation feature would be implemented here', 'info');
        
        } catch (error) {
            console.error('Error cancelling order:', error);
            auth.showAlert('Failed to cancel order', 'danger');
        }
    }

    reorder(orderId) {
        const order = this.userOrders.find(o => o._id === orderId);
        if (!order) return;

        // Add all items to cart
        order.orderItems.forEach(item => {
            for (let i = 0; i < item.quantity; i++) {
                // This would need to be implemented based on your cart system
                console.log('Adding to cart:', item.product?.name);
            }
        });

        auth.showAlert('All items added to cart for reordering!', 'success');
        // Redirect to cart page
        setTimeout(() => {
            window.location.href = 'cart.html';
        }, 1500);
    }

    formatStatus(status) {
        return status.split('_').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
    }

    getStatusBadgeClass(status) {
        const statusClasses = {
            'processing': 'bg-primary',
            'shipped': 'bg-info',
            'delivered': 'bg-success',
            'cancelled': 'bg-danger'
        };
        return statusClasses[status] || 'bg-secondary';
    }

    getPaymentBadgeClass(status) {
        const statusClasses = {
            'pending': 'bg-warning',
            'completed': 'bg-success',
            'failed': 'bg-danger'
        };
        return statusClasses[status] || 'bg-secondary';
    }
}

// Initialize order manager when DOM is loaded
const orderManager = new OrderManager();
window.orderManager = orderManager;

// Export for potential use in other modules
export default orderManager;
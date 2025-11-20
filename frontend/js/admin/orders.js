import auth from '../auth.js';
import { ordersAPI } from '../api.js';

class AdminOrders {
    constructor() {
        this.orders = [];
        this.init();
    }

    async init() {
        if (!auth.requireAuth(true)) return;
        await this.loadOrders();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Status filter
        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', () => this.loadOrders());
        }

        // Date filter
        const dateFilter = document.getElementById('dateFilter');
        if (dateFilter) {
            dateFilter.addEventListener('change', () => this.loadOrders());
        }

        // Search functionality
        const searchForm = document.getElementById('searchOrders');
        if (searchForm) {
            searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.loadOrders();
            });
        }
    }

    async loadOrders() {
        const loadingElement = document.getElementById('loadingOrders');
        const ordersTable = document.getElementById('ordersTable');

        if (loadingElement) loadingElement.style.display = 'block';
        if (ordersTable) ordersTable.style.display = 'none';

        try {
            this.orders = await ordersAPI.getAll();
            this.filterOrders();
            this.displayOrders();

        } catch (error) {
            console.error('Error loading orders:', error);
            this.showError('Failed to load orders');
        } finally {
            if (loadingElement) loadingElement.style.display = 'none';
            if (ordersTable) ordersTable.style.display = 'table';
        }
    }

    filterOrders() {
        const statusFilter = document.getElementById('statusFilter')?.value;
        const dateFilter = document.getElementById('dateFilter')?.value;
        const searchTerm = document.getElementById('searchInput')?.value.toLowerCase();

        let filteredOrders = this.orders;

        // Filter by status
        if (statusFilter) {
            filteredOrders = filteredOrders.filter(order => order.orderStatus === statusFilter);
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
            }

            if (startDate) {
                filteredOrders = filteredOrders.filter(order => 
                    new Date(order.createdAt) >= startDate
                );
            }
        }

        // Filter by search
        if (searchTerm) {
            filteredOrders = filteredOrders.filter(order =>
                order._id.toLowerCase().includes(searchTerm) ||
                order.user?.name.toLowerCase().includes(searchTerm) ||
                order.user?.email.toLowerCase().includes(searchTerm)
            );
        }

        this.filteredOrders = filteredOrders;
    }

    // Add to the displayOrders function, update the table row:
displayOrders() {
    const tbody = document.getElementById('ordersTableBody');
    if (!tbody) return;

    tbody.innerHTML = this.filteredOrders.map(order => {
        const orderDate = new Date(order.createdAt);
        const itemsCount = order.orderItems.reduce((sum, item) => sum + item.quantity, 0);
        
        return `
            <tr>
                <td>
                    <strong>#${order._id.substring(0, 8)}</strong>
                    <br>
                    <small class="text-muted">${orderDate.toLocaleDateString()}</small>
                </td>
                <td>
                    <div>
                        <strong>${order.user?.name || 'N/A'}</strong>
                        <br>
                        <small class="text-muted">${order.user?.email || ''}</small>
                    </div>
                </td>
                <td>${itemsCount}</td>
                <td>ksh${order.totalAmount.toFixed(2)}</td>
                <td>
                    <span class="badge ${this.getPaymentMethodBadge(order.paymentMethod)}">
                        ${this.formatPaymentMethod(order.paymentMethod)}
                    </span>
                    ${order.paymentMethod === 'mpesa' && order.mpesaReference ? 
                        `<br><small class="text-muted">Ref: ${order.mpesaReference}</small>` : ''
                    }
                </td>
                <td>
                    <span class="badge ${this.getPaymentStatusBadge(order.paymentStatus)}">
                        ${this.formatPaymentStatus(order.paymentStatus)}
                    </span>
                </td>
                <td>
                    <span class="badge ${this.getStatusBadgeClass(order.orderStatus)}">
                        ${this.formatStatus(order.orderStatus)}
                    </span>
                </td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="adminOrders.viewOrder('${order._id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <div class="dropdown">
                            <button class="btn btn-outline-secondary dropdown-toggle" type="button" 
                                    data-bs-toggle="dropdown">
                                <i class="fas fa-cog"></i>
                            </button>
                            <ul class="dropdown-menu">
                                <!-- Payment Actions -->
                                ${order.paymentMethod === 'mpesa' && order.paymentStatus === 'pending' ? `
                                    <li>
                                        <a class="dropdown-item text-success" href="#" 
                                           onclick="adminOrders.verifyPayment('${order._id}')">
                                            <i class="fas fa-check me-1"></i>Verify M-Pesa Payment
                                        </a>
                                    </li>
                                ` : ''}
                                
                                ${order.paymentMethod === 'cash_on_delivery' && order.paymentStatus === 'pending' ? `
                                    <li>
                                        <a class="dropdown-item text-success" href="#" 
                                           onclick="adminOrders.completeCashPayment('${order._id}')">
                                            <i class="fas fa-money-bill me-1"></i>Mark Cash Paid
                                        </a>
                                    </li>
                                ` : ''}
                                
                                ${order.paymentStatus === 'pending' ? `
                                    <li>
                                        <a class="dropdown-item text-danger" href="#" 
                                           onclick="adminOrders.failPayment('${order._id}')">
                                            <i class="fas fa-times me-1"></i>Mark Payment Failed
                                        </a>
                                    </li>
                                    <li><hr class="dropdown-divider"></li>
                                ` : ''}
                                
                                <!-- Order Status Actions -->
                                <li>
                                    <a class="dropdown-item" href="#" onclick="adminOrders.updateStatus('${order._id}', 'processing')">
                                        Mark as Processing
                                    </a>
                                </li>
                                <li>
                                    <a class="dropdown-item" href="#" onclick="adminOrders.updateStatus('${order._id}', 'shipped')">
                                        Mark as Shipped
                                    </a>
                                </li>
                                <li>
                                    <a class="dropdown-item" href="#" onclick="adminOrders.updateStatus('${order._id}', 'delivered')">
                                        Mark as Delivered
                                    </a>
                                </li>
                                <li><hr class="dropdown-divider"></li>
                                <li>
                                    <a class="dropdown-item text-danger" href="#" onclick="adminOrders.updateStatus('${order._id}', 'cancelled')">
                                        Cancel Order
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Add new payment management methods
async verifyPayment(orderId) {
    if (!confirm('Verify this M-Pesa payment? This will mark the payment as verified and allow order processing.')) return;

    try {
        await ordersAPI.verifyPayment(orderId);
        this.showSuccess('M-Pesa payment verified successfully!');
        await this.loadOrders();
    } catch (error) {
        console.error('Error verifying payment:', error);
        this.showError('Failed to verify payment');
    }
}

async completeCashPayment(orderId) {
    if (!confirm('Mark this cash payment as completed? This confirms the customer has paid upon delivery.')) return;

    try {
        await ordersAPI.completeCashPayment(orderId);
        this.showSuccess('Cash payment marked as completed!');
        await this.loadOrders();
    } catch (error) {
        console.error('Error completing cash payment:', error);
        this.showError('Failed to mark payment as completed');
    }
}

async failPayment(orderId) {
    if (!confirm('Mark this payment as failed? This will cancel the payment and may affect order processing.')) return;

    try {
        await ordersAPI.failPayment(orderId);
        this.showSuccess('Payment marked as failed!');
        await this.loadOrders();
    } catch (error) {
        console.error('Error failing payment:', error);
        this.showError('Failed to mark payment as failed');
    }
}

// Add helper methods for payment display
formatPaymentMethod(method) {
    const methods = {
        'cash_on_delivery': 'Cash on Delivery',
        'mpesa': 'M-Pesa'
    };
    return methods[method] || method;
}

formatPaymentStatus(status) {
    return status.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

getPaymentMethodBadge(method) {
    const badges = {
        'cash_on_delivery': 'bg-warning',
        'mpesa': 'bg-info'
    };
    return badges[method] || 'bg-secondary';
}

getPaymentStatusBadge(status) {
    const badges = {
        'pending': 'bg-warning',
        'verified': 'bg-success',
        'completed': 'bg-success',
        'failed': 'bg-danger'
    };
    return badges[status] || 'bg-secondary';
}

    viewOrder(orderId) {
        const order = this.orders.find(o => o._id === orderId);
        if (!order) return;

        const modalHtml = `
            <div class="modal fade" id="orderDetailsModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Order Details - #${order._id.substring(0, 8)}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row mb-4">
                                <div class="col-md-6">
                                    <h6>Customer Information</h6>
                                    <p class="mb-1"><strong>Name:</strong> ${order.user?.name || 'N/A'}</p>
                                    <p class="mb-1"><strong>Email:</strong> ${order.user?.email || 'N/A'}</p>
                                    <p class="mb-0"><strong>Order Date:</strong> ${new Date(order.createdAt).toLocaleString()}</p>
                                </div>
                                <div class="col-md-6">
                                    <h6>Order Status</h6>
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
                                                <td>${item.product?.name || 'Product'}</td>
                                                <td>ksh${item.price.toFixed(2)}</td>
                                                <td>${item.quantity}</td>
                                                <td>ksh${(item.price * item.quantity).toFixed(2)}</td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>

                            ${order.shippingAddress ? `
                                <div class="row mt-3">
                                    <div class="col-12">
                                        <h6>Shipping Address</h6>
                                        <p class="mb-0">
                                            ${order.shippingAddress.street}<br>
                                            ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}
                                        </p>
                                    </div>
                                </div>
                            ` : ''}

                            <div class="row mt-3">
                                <div class="col-12 text-end">
                                    <h5>Total: ksh${order.totalAmount.toFixed(2)}</h5>
                                </div>
                            </div>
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

    async updateStatus(orderId, status) {
        try {
            await ordersAPI.updateStatus(orderId, status);
            this.showSuccess(`Order status updated to ${this.formatStatus(status)}`);
            await this.loadOrders();
        } catch (error) {
            console.error('Error updating order status:', error);
            this.showError('Failed to update order status');
        }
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

    showSuccess(message) {
        const alertDiv = document.createElement('div');
        alertDiv.className = 'alert alert-success alert-dismissible fade show';
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        const container = document.querySelector('.admin-content');
        container.insertBefore(alertDiv, container.firstChild);
    }

    showError(message) {
        const alertDiv = document.createElement('div');
        alertDiv.className = 'alert alert-danger alert-dismissible fade show';
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        const container = document.querySelector('.admin-content');
        container.insertBefore(alertDiv, container.firstChild);
    }
}

const adminOrders = new AdminOrders();
window.adminOrders = adminOrders;
import auth from '/js/auth.js';
import { ordersAPI, appointmentsAPI, productsAPI } from '/js/api.js';

class AdminDashboard {
    constructor() {
        this.stats = {};
        this.init();
    }

    async init() {
        // Wait for authentication to complete
        await this.waitForAuth();
        
        // Check if user is authenticated and is admin
        if (!auth.currentUser || auth.currentUser.role !== 'admin') {
            console.log('User not authenticated or not admin, redirecting to login');
            window.location.href = '/login.html';
            return;
        }

        // User is authenticated admin, load the dashboard
        await this.loadDashboardStats();
        this.setupEventListeners();
        this.initializeCharts();
    }

    async waitForAuth() {
        // If auth is already loaded, return immediately
        if (auth.currentUser) return;

        // Wait for auth to load (max 3 seconds)
        return new Promise((resolve) => {
            const checkAuth = () => {
                if (auth.currentUser) {
                    resolve();
                } else {
                    setTimeout(checkAuth, 100);
                }
            };
            checkAuth();
            
            // Timeout after 3 seconds
            setTimeout(resolve, 3000);
        });
    }

    setupEventListeners() {
        // Refresh button
        const refreshBtn = document.getElementById('refreshDashboard');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.loadDashboardStats());
        }

        // Date range filter
        const dateFilter = document.getElementById('dateFilter');
        if (dateFilter) {
            dateFilter.addEventListener('change', () => this.loadDashboardStats());
        }

        // Mobile sidebar toggle
        const sidebarToggle = document.getElementById('sidebarToggle');
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', () => this.toggleSidebar());
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                auth.logout();
            });
        }
    }

    toggleSidebar() {
        const sidebar = document.getElementById('adminSidebar');
        const overlay = document.getElementById('sidebarOverlay');
        sidebar.classList.toggle('show');
        overlay.classList.toggle('show');
    }

    async loadDashboardStats() {
        const loadingElement = document.getElementById('loadingStats');
        const statsContainer = document.getElementById('dashboardStats');

        if (loadingElement) loadingElement.style.display = 'block';
        if (statsContainer) statsContainer.style.display = 'none';

        try {
            const [orders, appointments, products] = await Promise.all([
                ordersAPI.getAll(),
                appointmentsAPI.getAll(),
                productsAPI.getAll()
            ]);

            this.calculateStats(orders, appointments, products);
            this.displayStats();
            this.updateCharts(orders, appointments);

        } catch (error) {
            console.error('Error loading dashboard stats:', error);
            this.showError('Failed to load dashboard data');
        } finally {
            if (loadingElement) loadingElement.style.display = 'none';
            if (statsContainer) statsContainer.style.display = 'grid';
        }
    }

    calculateStats(orders, appointments, products) {
        const today = new Date();
        const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

        // Sales stats
        const totalSales = orders.reduce((sum, order) => sum + order.totalAmount, 0);
        const weeklySales = orders
            .filter(order => new Date(order.createdAt) >= lastWeek)
            .reduce((sum, order) => sum + order.totalAmount, 0);

        // Order stats
        const totalOrders = orders.length;
        const pendingOrders = orders.filter(order => order.orderStatus === 'processing').length;

        // Product stats
        const totalProducts = products.length;
        const lowStockProducts = products.filter(product => product.stock < 10).length;

        // Appointment stats
        const totalAppointments = appointments.length;
        const todayAppointments = appointments.filter(apt => {
            const aptDate = new Date(apt.scheduledDate);
            return aptDate.toDateString() === today.toDateString();
        }).length;

        this.stats = {
            totalSales: totalSales.toFixed(2),
            weeklySales: weeklySales.toFixed(2),
            totalOrders,
            pendingOrders,
            totalProducts,
            lowStockProducts,
            totalAppointments,
            todayAppointments
        };
    }

    displayStats() {
        // Update sales card
        document.getElementById('totalSales').textContent = `ksh${this.stats.totalSales}`;
        document.getElementById('weeklySales').textContent = `${this.stats.weeklySales}`;

        // Update orders card
        document.getElementById('totalOrders').textContent = this.stats.totalOrders;
        document.getElementById('pendingOrders').textContent = this.stats.pendingOrders;

        // Update products card
        document.getElementById('totalProducts').textContent = this.stats.totalProducts;
        document.getElementById('lowStockProducts').textContent = this.stats.lowStockProducts;

        // Update appointments card
        document.getElementById('totalAppointments').textContent = this.stats.totalAppointments;
        document.getElementById('todayAppointments').textContent = this.stats.todayAppointments;
    }

    initializeCharts() {
        this.salesChartElement = document.getElementById('salesChart');
        this.appointmentsChartElement = document.getElementById('appointmentsChart');
    }

    updateCharts(orders, appointments) {
        this.updateSalesChart(orders);
        this.updateAppointmentsChart(appointments);
    }

    updateSalesChart(orders) {
        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const date = new Date();
            date.setDate(date.getDate() - i);
            return date.toDateString();
        }).reverse();

        const salesData = last7Days.map(day => {
            const daySales = orders
                .filter(order => new Date(order.createdAt).toDateString() === day)
                .reduce((sum, order) => sum + order.totalAmount, 0);
            return daySales;
        });

        if (this.salesChartElement) {
            this.salesChartElement.innerHTML = `
                <div class="text-center p-4">
                    <h6>Sales Last 7 Days</h6>
                    <div class="mt-3">
                        ${salesData.map((sales, index) => `
                            <div class="d-flex align-items-center mb-2">
                                <small class="me-2" style="width: 80px;">${last7Days[index].split(' ')[0]}</small>
                                <div class="progress flex-grow-1" style="height: 20px;">
                                    <div class="progress-bar bg-success" 
                                         style="width: ${(sales / Math.max(...salesData)) * 100}%">
                                        ksh${sales.toFixed(2)}
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
    }

    updateAppointmentsChart(appointments) {
        const serviceTypes = ['facial', 'massage', 'manicure', 'pedicure', 'hair-styling', 'makeup'];
        const serviceCounts = serviceTypes.map(service => 
            appointments.filter(apt => apt.serviceType === service).length
        );

        if (this.appointmentsChartElement) {
            this.appointmentsChartElement.innerHTML = `
                <div class="text-center p-4">
                    <h6>Appointments by Service Type</h6>
                    <div class="mt-3">
                        ${serviceTypes.map((service, index) => `
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <small>${this.formatServiceType(service)}</small>
                                <span class="badge bg-primary">${serviceCounts[index]}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
    }

    formatServiceType(serviceType) {
        const serviceMap = {
            'facial': 'Facial',
            'massage': 'Massage',
            'manicure': 'Manicure',
            'pedicure': 'Pedicure',
            'hair-styling': 'Hair Styling',
            'makeup': 'Makeup'
        };
        return serviceMap[serviceType] || serviceType;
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

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new AdminDashboard();
});
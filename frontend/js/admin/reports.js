import auth from '/js/auth.js';
import { reportsAPI } from '/js/api.js';

class SimpleReports {
    constructor() {
        this.init();
    }

    async init() {
        if (!auth.requireAuth(true)) return;
        
        // Set default dates (current month)
        // const now = new Date();
        // const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        // const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        
        // document.getElementById('startDate').value = firstDay.toISOString().split('T')[0];
        // document.getElementById('endDate').value = lastDay.toISOString().split('T')[0];
        
        // Set print date
        document.getElementById('printDate').textContent = new Date().toLocaleDateString();
        
        await this.loadAllReports();
    }

    async loadAllReports() {
        const loadingElement = document.getElementById('loadingReports');
        loadingElement.style.display = 'block';
        
        // Hide report sections during loading
        ['salesReport', 'stockReport', 'appointmentsReport'].forEach(id => {
            document.getElementById(id).style.display = 'none';
        });

        try {
          // Filters removed → pass null or default
const [sales, stock, appointments] = await Promise.all([
    reportsAPI.getSales(null, null),
    reportsAPI.getStock(),
    reportsAPI.getAppointments(null, null)
]);


            this.displaySalesReport(sales);
            this.displayStockReport(stock);
            this.displayAppointmentsReport(appointments);

        } catch (error) {
            console.error('Error loading reports:', error);
            alert('Failed to load reports');
        } finally {
            loadingElement.style.display = 'none';
        }
    }

displaySalesReport(data) {
    const section = document.getElementById('salesReport');
    const content = document.getElementById('salesReportContent');
    
    // 🩹 Fix: Ensure safe defaults to avoid null/undefined errors
    const totalSales = data?.totalSales ? data.totalSales : 0;
    const totalOrders = data?.totalOrders ? data.totalOrders : 0;
    const completedOrders = data?.completedOrders ? data.completedOrders : 0;
    const orders = Array.isArray(data?.orders) ? data.orders : [];

    content.innerHTML = `
        <div class="row mb-3">
            <div class="col-md-4">
                <div class="card bg-light">
                    <div class="card-body text-center">
                        <h6>Total Sales</h6>
                        <h4 class="text-success">ksh${totalSales.toFixed(2)}</h4>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card bg-light">
                    <div class="card-body text-center">
                        <h6>Total Orders</h6>
                        <h4 class="text-primary">${totalOrders}</h4>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card bg-light">
                    <div class="card-body text-center">
                        <h6>Completed Orders</h6>
                        <h4 class="text-success">${completedOrders}</h4>
                    </div>
                </div>
            </div>
        </div>
        
        <h6>Recent Orders (${data?.period || 'N/A'})</h6>
        <div class="table-responsive">
            <table class="table table-sm report-table">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Amount</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.slice(0, 10).map(order => `
                        <tr>
                            <td>${order.id ? order.id.substring(0, 8) : 'N/A'}</td>
                            <td>${order.date ? new Date(order.date).toLocaleDateString() : 'N/A'}</td>
                            <td>${order.customer || 'N/A'}</td>
                            <td>ksh${order.amount ? order.amount.toFixed(2) : '0.00'}</td>
                            <td><span class="badge ${this.getStatusBadge(order.status)}">${order.status || 'N/A'}</span></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        ${orders.length > 10 ? `<p class="text-muted">... and ${orders.length - 10} more orders</p>` : ''}
    `;
    
    section.style.display = 'block';
}

    displayStockReport(data) {
        const section = document.getElementById('stockReport');
        const content = document.getElementById('stockReportContent');
        
        content.innerHTML = `
            <div class="row mb-3">
                <div class="col-md-4">
                    <div class="card bg-light">
                        <div class="card-body text-center">
                            <h6>Total Products</h6>
                            <h4 class="text-primary">${data.totalProducts}</h4>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card bg-light">
                        <div class="card-body text-center">
                            <h6>Low Stock</h6>
                            <h4 class="text-warning">${data.lowStock}</h4>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card bg-light">
                        <div class="card-body text-center">
                            <h6>Out of Stock</h6>
                            <h4 class="text-danger">${data.outOfStock}</h4>
                        </div>
                    </div>
                </div>
            </div>
            
            <h6>Stock Status</h6>
            <div class="table-responsive">
                <table class="table table-sm report-table">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Category</th>
                            <th>Stock</th>
                            <th>Price</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.products.map(product => `
                            <tr>
                                <td>${product.name}</td>
                                <td>${product.category}</td>
                                <td>${product.stock}</td>
                                <td>ksh${product.price.toFixed(2)}</td>
                                <td><span class="badge ${this.getStockBadge(product.status)}">${product.status}</span></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
        
        section.style.display = 'block';
    }

    displayAppointmentsReport(data) {
        const section = document.getElementById('appointmentsReport');
        const content = document.getElementById('appointmentsReportContent');
        
        content.innerHTML = `
            <div class="row mb-3">
                <div class="col-md-4">
                    <div class="card bg-light">
                        <div class="card-body text-center">
                            <h6>Total Appointments</h6>
                            <h4 class="text-primary">${data.totalAppointments}</h4>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card bg-light">
                        <div class="card-body text-center">
                            <h6>Attended</h6>
                            <h4 class="text-success">${data.attended}</h4>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card bg-light">
                        <div class="card-body text-center">
                            <h6>No Shows</h6>
                            <h4 class="text-danger">${data.noShows}</h4>
                        </div>
                    </div>
                </div>
            </div>
            
            <h6>Recent Appointments (${data.period})</h6>
            <div class="table-responsive">
                <table class="table table-sm report-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Customer</th>
                            <th>Service</th>
                            <th>Duration</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.appointments.slice(0, 10).map(apt => `
                            <tr>
                                <td>${new Date(apt.date).toLocaleDateString()}</td>
                                <td>${apt.customer}</td>
                                <td>${apt.service}</td>
                                <td>${apt.duration} min</td>
                                <td><span class="badge ${this.getAppointmentBadge(apt.status)}">${apt.status}</span></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
        
        section.style.display = 'block';
    }

    getStatusBadge(status) {
        const badges = {
            'processing': 'bg-primary',
            'shipped': 'bg-info',
            'delivered': 'bg-success',
            'cancelled': 'bg-danger'
        };
        return badges[status] || 'bg-secondary';
    }

    getStockBadge(status) {
        const badges = {
            'In Stock': 'bg-success',
            'Low Stock': 'bg-warning',
            'Out of Stock': 'bg-danger'
        };
        return badges[status] || 'bg-secondary';
    }

    getAppointmentBadge(status) {
        const badges = {
            'booked': 'bg-primary',
            'attended': 'bg-success',
            'not_shown_up': 'bg-danger',
            'cancelled': 'bg-secondary'
        };
        return badges[status] || 'bg-secondary';
    }
}

// Global functions for HTML onclick
function loadAllReports() {
    reports.loadAllReports();
}

function printSection(sectionId) {
    const section = document.getElementById(sectionId);
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>Print Report</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
            </head>
            <body>
                <div class="container mt-4">
                    <h3 class="text-center">BeautyCare Report</h3>
                    <p class="text-center">Generated on: ${new Date().toLocaleDateString()}</p>
                    <hr>
                    ${section.innerHTML}
                </div>
            </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

function exportToCSV() {
    alert('CSV export');
    
}

// Initialize reports
const reports = new SimpleReports();
window.reports = reports;
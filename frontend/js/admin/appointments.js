import auth from '../auth.js';
import { appointmentsAPI } from '../api.js';

class AdminAppointments {
    constructor() {
        this.appointments = [];
        this.init();
    }

    async init() {
        if (!auth.requireAuth(true)) return;
        await this.loadAppointments();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Status filter
        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', () => this.loadAppointments());
        }

        // Service type filter
        const serviceFilter = document.getElementById('serviceFilter');
        if (serviceFilter) {
            serviceFilter.addEventListener('change', () => this.loadAppointments());
        }

        // Date filter
        const dateFilter = document.getElementById('dateFilter');
        if (dateFilter) {
            dateFilter.addEventListener('change', () => this.loadAppointments());
        }
    }

    async loadAppointments() {
        const loadingElement = document.getElementById('loadingAppointments');
        const appointmentsTable = document.getElementById('appointmentsTable');

        if (loadingElement) loadingElement.style.display = 'block';
        if (appointmentsTable) appointmentsTable.style.display = 'none';

        try {
            this.appointments = await appointmentsAPI.getAll();
            this.filterAppointments();
            this.displayAppointments();

        } catch (error) {
            console.error('Error loading appointments:', error);
            this.showError('Failed to load appointments');
        } finally {
            if (loadingElement) loadingElement.style.display = 'none';
            if (appointmentsTable) appointmentsTable.style.display = 'table';
        }
    }

    filterAppointments() {
        const statusFilter = document.getElementById('statusFilter')?.value;
        const serviceFilter = document.getElementById('serviceFilter')?.value;
        const dateFilter = document.getElementById('dateFilter')?.value;

        let filteredAppointments = this.appointments;

        // Filter by status
        if (statusFilter) {
            filteredAppointments = filteredAppointments.filter(apt => apt.status === statusFilter);
        }

        // Filter by service type
        if (serviceFilter) {
            filteredAppointments = filteredAppointments.filter(apt => apt.serviceType === serviceFilter);
        }

        // Filter by date
        if (dateFilter) {
            const now = new Date();
            let startDate;

            switch (dateFilter) {
                case 'today':
                    startDate = new Date(now.setHours(0, 0, 0, 0));
                    filteredAppointments = filteredAppointments.filter(apt => 
                        new Date(apt.scheduledDate) >= startDate
                    );
                    break;
                case 'upcoming':
                    filteredAppointments = filteredAppointments.filter(apt => 
                        new Date(apt.scheduledDate) >= now
                    );
                    break;
                case 'past':
                    filteredAppointments = filteredAppointments.filter(apt => 
                        new Date(apt.scheduledDate) < now
                    );
                    break;
            }
        }

        this.filteredAppointments = filteredAppointments;
    }

    displayAppointments() {
        const tbody = document.getElementById('appointmentsTableBody');
        if (!tbody) return;

        if (this.filteredAppointments.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center py-4">
                        <i class="fas fa-calendar-times fa-2x text-muted mb-2"></i>
                        <p class="mb-0">No appointments found</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.filteredAppointments.map(appointment => {
            const scheduledDate = new Date(appointment.scheduledDate);
            const now = new Date();
            const isUpcoming = scheduledDate > now;
            
            return `
                <tr>
                    <td>
                        <strong>${appointment.user?.name || 'N/A'}</strong>
                        <br>
                        <small class="text-muted">${appointment.user?.email || ''}</small>
                    </td>
                    <td>${this.formatServiceType(appointment.serviceType)}</td>
                    <td>
                        ${scheduledDate.toLocaleDateString()}
                        <br>
                        <small class="text-muted">${scheduledDate.toLocaleTimeString()}</small>
                    </td>
                    <td>${appointment.duration} min</td>
                    <td>
                        <span class="badge ${this.getStatusBadgeClass(appointment.status)}">
                            ${this.formatStatus(appointment.status)}
                        </span>
                    </td>
                    <td>
                        ${appointment.notes ? 
                            `<span title="${appointment.notes}"><i class="fas fa-sticky-note text-muted"></i></span>` : 
                            '-'
                        }
                    </td>
                    <td>
                        <div class="btn-group btn-group-sm">
                            <div class="dropdown">
                                <button class="btn btn-outline-secondary dropdown-toggle" type="button" 
                                        data-bs-toggle="dropdown">
                                    <i class="fas fa-cog"></i>
                                </button>
                                <ul class="dropdown-menu">
                                    ${isUpcoming ? `
                                        <li>
                                            <a class="dropdown-item" href="#" onclick="adminAppointments.updateStatus('${appointment._id}', 'attended')">
                                                Mark as Attended
                                            </a>
                                        </li>
                                        <li>
                                            <a class="dropdown-item" href="#" onclick="adminAppointments.updateStatus('${appointment._id}', 'not_shown_up')">
                                                Mark as No Show
                                            </a>
                                        </li>
                                        <li><hr class="dropdown-divider"></li>
                                    ` : ''}
                                    <li>
                                        <a class="dropdown-item text-danger" href="#" onclick="adminAppointments.updateStatus('${appointment._id}', 'cancelled')">
                                            Cancel Appointment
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

    async updateStatus(appointmentId, status) {
        try {
            await appointmentsAPI.updateStatus(appointmentId, status);
            this.showSuccess(`Appointment status updated to ${this.formatStatus(status)}`);
            await this.loadAppointments();
        } catch (error) {
            console.error('Error updating appointment status:', error);
            this.showError('Failed to update appointment status');
        }
    }

    formatServiceType(serviceType) {
        const serviceMap = {
            'facial': 'Facial Treatment',
            'massage': 'Relaxing Massage',
            'manicure': 'Manicure',
            'pedicure': 'Pedicure',
            'hair-styling': 'Hair Styling',
            'makeup': 'Makeup Service'
        };
        return serviceMap[serviceType] || serviceType;
    }

    formatStatus(status) {
        return status.split('_').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
    }

    getStatusBadgeClass(status) {
        const statusClasses = {
            'booked': 'bg-primary',
            'rescheduled': 'bg-warning',
            'attended': 'bg-success',
            'not_shown_up': 'bg-danger',
            'cancelled': 'bg-secondary'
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

const adminAppointments = new AdminAppointments();
window.adminAppointments = adminAppointments;
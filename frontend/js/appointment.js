import auth from './auth.js';
import { appointmentsAPI } from './api.js';

class AppointmentManager {
    constructor() {
        this.userAppointments = [];
        this.init();
    }

    init() {
        if (!auth.requireAuth()) return;

        this.setupEventListeners();
        this.loadUserAppointments();
        this.initializeDateTimePicker();
    }

    setupEventListeners() {
        // Book appointment form
        const bookAppointmentForm = document.getElementById('bookAppointmentForm');
        if (bookAppointmentForm) {
            bookAppointmentForm.addEventListener('submit', (e) => this.handleBookAppointment(e));
        }

        // Tab switching
        const tabTriggers = document.querySelectorAll('[data-bs-toggle="tab"]');
        tabTriggers.forEach(tab => {
            tab.addEventListener('show.bs.tab', (e) => {
                if (e.target.getAttribute('href') === '#my-appointments') {
                    this.loadUserAppointments();
                }
            });
        });
    }

    initializeDateTimePicker() {
        const dateInput = document.getElementById('appointmentDate');
        if (dateInput) {
            // Set minimum date to today
            const today = new Date().toISOString().split('T')[0];
            dateInput.min = today;

            // Set maximum date to 3 months from now
            const maxDate = new Date();
            maxDate.setMonth(maxDate.getMonth() + 3);
            dateInput.max = maxDate.toISOString().split('T')[0];
        }
    }

    async loadUserAppointments() {
        const appointmentsContainer = document.getElementById('appointmentsList');
        const loadingElement = document.getElementById('loadingAppointments');

        if (loadingElement) loadingElement.style.display = 'block';
        if (appointmentsContainer) appointmentsContainer.innerHTML = '';

        try {
            this.userAppointments = await appointmentsAPI.getUserAppointments();
            
            if (loadingElement) loadingElement.style.display = 'none';
            this.displayAppointments();
        } catch (error) {
            console.error('Error loading appointments:', error);
            auth.showAlert('Error loading appointments', 'danger');
        }
    }

    displayAppointments() {
        const appointmentsContainer = document.getElementById('appointmentsList');
        if (!appointmentsContainer) return;

        if (this.userAppointments.length === 0) {
            appointmentsContainer.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="fas fa-calendar-times fa-3x text-muted mb-3"></i>
                    <h4>No appointments booked</h4>
                    <p class="text-muted">Book your first beauty appointment to get started!</p>
                </div>
            `;
            return;
        }

        appointmentsContainer.innerHTML = this.userAppointments.map(appointment => {
            const scheduledDate = new Date(appointment.scheduledDate);
            const now = new Date();
            const canReschedule = scheduledDate > now && appointment.status === 'booked';
            const canCancel = scheduledDate > now && ['booked', 'rescheduled'].includes(appointment.status);

            return `
                <div class="col-md-6 col-lg-4 mb-4">
                    <div class="card h-100">
                        <div class="card-body">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <h5 class="card-title">${this.formatServiceType(appointment.serviceType)}</h5>
                                <span class="badge ${this.getStatusBadgeClass(appointment.status)}">
                                    ${this.formatStatus(appointment.status)}
                                </span>
                            </div>
                            <p class="card-text">
                                <i class="fas fa-calendar me-2"></i>
                                ${scheduledDate.toLocaleDateString()}
                            </p>
                            <p class="card-text">
                                <i class="fas fa-clock me-2"></i>
                                ${scheduledDate.toLocaleTimeString()}
                            </p>
                            <p class="card-text">
                                <i class="fas fa-hourglass me-2"></i>
                                ${appointment.duration} minutes
                            </p>
                            ${appointment.notes ? `
                                <p class="card-text">
                                    <small class="text-muted">${appointment.notes}</small>
                                </p>
                            ` : ''}
                        </div>
                        <div class="card-footer">
                            <div class="d-flex gap-2">
                                ${canReschedule ? `
                                    <button class="btn btn-outline-primary btn-sm flex-fill" 
                                            onclick="appointmentManager.showRescheduleModal('${appointment._id}')">
                                        Reschedule
                                    </button>
                                ` : ''}
                                ${canCancel ? `
                                    <button class="btn btn-outline-danger btn-sm flex-fill" 
                                            onclick="appointmentManager.cancelAppointment('${appointment._id}')">
                                        Cancel
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    async handleBookAppointment(e) {
        e.preventDefault();
        
        const submitBtn = document.getElementById('bookAppointmentBtn');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Booking...';

        try {
            const formData = {
                serviceType: document.getElementById('serviceType').value,
                scheduledDate: `${document.getElementById('appointmentDate').value}T${document.getElementById('appointmentTime').value}`,
                duration: parseInt(document.getElementById('duration').value),
                notes: document.getElementById('appointmentNotes').value
            };

            await appointmentsAPI.book(formData);
            
            auth.showAlert('Appointment booked successfully!', 'success');
            document.getElementById('bookAppointmentForm').reset();
            
            // Switch to appointments tab
            const appointmentsTab = new bootstrap.Tab(document.getElementById('my-appointments-tab'));
            appointmentsTab.show();
            
            this.loadUserAppointments();
        } catch (error) {
            console.error('Error booking appointment:', error);
            auth.showAlert(error.message, 'danger');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Book Appointment';
        }
    }

    showRescheduleModal(appointmentId) {
        const appointment = this.userAppointments.find(a => a._id === appointmentId);
        if (!appointment) return;

        // Create and show modal
        const modalHtml = `
            <div class="modal fade" id="rescheduleModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Reschedule Appointment</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="rescheduleForm">
                                <div class="mb-3">
                                    <label for="newAppointmentDate" class="form-label">New Date</label>
                                    <input type="date" class="form-control" id="newAppointmentDate" required>
                                </div>
                                <div class="mb-3">
                                    <label for="newAppointmentTime" class="form-label">New Time</label>
                                    <input type="time" class="form-control" id="newAppointmentTime" required>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="appointmentManager.rescheduleAppointment('${appointmentId}')">
                                Reschedule
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal if any
        const existingModal = document.getElementById('rescheduleModal');
        if (existingModal) existingModal.remove();

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        const modal = new bootstrap.Modal(document.getElementById('rescheduleModal'));
        modal.show();

        // Set up date constraints
        const dateInput = document.getElementById('newAppointmentDate');
        const today = new Date().toISOString().split('T')[0];
        dateInput.min = today;

        const maxDate = new Date();
        maxDate.setMonth(maxDate.getMonth() + 3);
        dateInput.max = maxDate.toISOString().split('T')[0];
    }

    async rescheduleAppointment(appointmentId) {
        try {
            const newDate = document.getElementById('newAppointmentDate').value;
            const newTime = document.getElementById('newAppointmentTime').value;
            const newDateTime = `${newDate}T${newTime}`;

            await appointmentsAPI.reschedule(appointmentId, newDateTime);
            
            bootstrap.Modal.getInstance(document.getElementById('rescheduleModal')).hide();
            auth.showAlert('Appointment rescheduled successfully!', 'success');
            this.loadUserAppointments();
        } catch (error) {
            console.error('Error rescheduling appointment:', error);
            auth.showAlert(error.message, 'danger');
        }
    }

    async cancelAppointment(appointmentId) {
        if (!confirm('Are you sure you want to cancel this appointment?')) return;

        try {
            await appointmentsAPI.cancel(appointmentId);
            auth.showAlert('Appointment cancelled successfully!', 'success');
            this.loadUserAppointments();
        } catch (error) {
            console.error('Error cancelling appointment:', error);
            auth.showAlert(error.message, 'danger');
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
}

const appointmentManager = new AppointmentManager();
export default appointmentManager;
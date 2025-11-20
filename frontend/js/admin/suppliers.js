import auth from '../auth.js';
import { suppliersAPI } from '../api.js';

class AdminSuppliers {
    constructor() {
        this.suppliers = [];
        this.currentSupplier = null;
        this.init();
    }

    async init() {
        if (!auth.requireAuth(true)) return;
        await this.loadSuppliers();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Add supplier button
        const addSupplierBtn = document.getElementById('addSupplierBtn');
        if (addSupplierBtn) {
            addSupplierBtn.addEventListener('click', () => this.showAddSupplierModal());
        }
    }

    async loadSuppliers() {
        const loadingElement = document.getElementById('loadingSuppliers');
        const suppliersTable = document.getElementById('suppliersTable');

        if (loadingElement) loadingElement.style.display = 'block';
        if (suppliersTable) suppliersTable.style.display = 'none';

        try {
            this.suppliers = await suppliersAPI.getAll();
            this.displaySuppliers();

        } catch (error) {
            console.error('Error loading suppliers:', error);
            this.showError('Failed to load suppliers');
        } finally {
            if (loadingElement) loadingElement.style.display = 'none';
            if (suppliersTable) suppliersTable.style.display = 'table';
        }
    }

    displaySuppliers() {
        const tbody = document.getElementById('suppliersTableBody');
        if (!tbody) return;

        if (this.suppliers.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-4">
                        <i class="fas fa-truck fa-2x text-muted mb-2"></i>
                        <p class="mb-0">No suppliers found</p>
                        <button class="btn btn-primary btn-sm mt-2" onclick="adminSuppliers.showAddSupplierModal()">
                            Add Your First Supplier
                        </button>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.suppliers.map(supplier => `
            <tr>
                <td>
                    <strong>${supplier.name}</strong>
                    <br>
                    <small class="text-muted">${supplier.contactPerson}</small>
                </td>
                <td>${supplier.email}</td>
                <td>${supplier.phone}</td>
                <td>
                    <span class="badge bg-primary">
                        ${supplier.productsSupplied?.length || 0} products
                    </span>
                </td>
                <td>
                    ${supplier.address ? 
                        `${supplier.address.city}, ${supplier.address.state}` : 
                        'N/A'
                    }
                </td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="adminSuppliers.editSupplier('${supplier._id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="adminSuppliers.deleteSupplier('${supplier._id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    showAddSupplierModal() {
        this.currentSupplier = null;
        this.showSupplierModal();
    }

    async editSupplier(supplierId) {
        try {
            this.currentSupplier = this.suppliers.find(s => s._id === supplierId);
            this.showSupplierModal();
        } catch (error) {
            console.error('Error loading supplier:', error);
            this.showError('Failed to load supplier details');
        }
    }

    showSupplierModal() {
        const modalTitle = document.getElementById('supplierModalLabel');
        const form = document.getElementById('supplierForm');
        
        if (this.currentSupplier) {
            modalTitle.textContent = 'Edit Supplier';
            this.populateForm(this.currentSupplier);
        } else {
            modalTitle.textContent = 'Add New Supplier';
            form.reset();
        }

        const modal = new bootstrap.Modal(document.getElementById('supplierModal'));
        modal.show();
    }

    populateForm(supplier) {
        document.getElementById('supplierName').value = supplier.name;
        document.getElementById('contactPerson').value = supplier.contactPerson;
        document.getElementById('supplierEmail').value = supplier.email;
        document.getElementById('supplierPhone').value = supplier.phone;
        
        if (supplier.address) {
            document.getElementById('supplierStreet').value = supplier.address.street || '';
            document.getElementById('supplierCity').value = supplier.address.city || '';
            document.getElementById('supplierState').value = supplier.address.state || '';
            document.getElementById('supplierZipCode').value = supplier.address.zipCode || '';
        }
    }

    async handleSupplierSubmit(e) {
        e.preventDefault();
        
        const submitBtn = document.getElementById('supplierSubmitBtn');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Saving...';

        try {
            const formData = {
                name: document.getElementById('supplierName').value,
                contactPerson: document.getElementById('contactPerson').value,
                email: document.getElementById('supplierEmail').value,
                phone: document.getElementById('supplierPhone').value,
                address: {
                    street: document.getElementById('supplierStreet').value,
                    city: document.getElementById('supplierCity').value,
                    state: document.getElementById('supplierState').value,
                    zipCode: document.getElementById('supplierZipCode').value
                }
            };

            if (this.currentSupplier) {
                await suppliersAPI.update(this.currentSupplier._id, formData);
                this.showSuccess('Supplier updated successfully!');
            } else {
                await suppliersAPI.create(formData);
                this.showSuccess('Supplier created successfully!');
            }

            bootstrap.Modal.getInstance(document.getElementById('supplierModal')).hide();
            await this.loadSuppliers();

        } catch (error) {
            console.error('Error saving supplier:', error);
            this.showError(error.message || 'Failed to save supplier');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = this.currentSupplier ? 'Update Supplier' : 'Add Supplier';
        }
    }

    async deleteSupplier(supplierId) {
        const supplier = this.suppliers.find(s => s._id === supplierId);
        if (!supplier) return;

        if (supplier.productsSupplied && supplier.productsSupplied.length > 0) {
            this.showError('Cannot delete supplier with associated products. Please reassign products first.');
            return;
        }

        if (!confirm('Are you sure you want to delete this supplier? This action cannot be undone.')) {
            return;
        }

        try {
            await suppliersAPI.delete(supplierId);
            this.showSuccess('Supplier deleted successfully!');
            await this.loadSuppliers();
        } catch (error) {
            console.error('Error deleting supplier:', error);
            this.showError(error.message || 'Failed to delete supplier');
        }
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

const adminSuppliers = new AdminSuppliers();
window.adminSuppliers = adminSuppliers;

// Add event listener for form submission
document.addEventListener('DOMContentLoaded', () => {
    const supplierForm = document.getElementById('supplierForm');
    if (supplierForm) {
        supplierForm.addEventListener('submit', (e) => adminSuppliers.handleSupplierSubmit(e));
    }
});
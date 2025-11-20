import auth from '../auth.js';
import { productsAPI, suppliersAPI } from '../api.js';

class AdminProducts {
    constructor() {
        this.products = [];
        this.suppliers = [];
        this.currentProduct = null;
        this.init();
    }

    async init() {
        if (!auth.requireAuth(true)) return;

        await this.loadSuppliers();
        await this.loadProducts();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Add product modal
        const addProductBtn = document.getElementById('addProductBtn');
        if (addProductBtn) {
            addProductBtn.addEventListener('click', () => this.showAddProductModal());
        }

        // Search functionality
        const searchForm = document.getElementById('searchProducts');
        if (searchForm) {
            searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.loadProducts();
            });
        }

        // Category filter
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.addEventListener('change', () => this.loadProducts());
        }
    }

    async loadSuppliers() {
        try {
            this.suppliers = await suppliersAPI.getAll();
        } catch (error) {
            console.error('Error loading suppliers:', error);
            this.showError('Failed to load suppliers');
        }
    }

    async loadProducts() {
        const loadingElement = document.getElementById('loadingProducts');
        const productsTable = document.getElementById('productsTable');

        if (loadingElement) loadingElement.style.display = 'block';
        if (productsTable) productsTable.style.display = 'none';

        try {
            const search = document.getElementById('searchInput')?.value || '';
            const category = document.getElementById('categoryFilter')?.value || '';

            const filters = {};
            if (search) filters.search = search;
            if (category) filters.category = category;

            this.products = await productsAPI.getAll(filters);
            this.displayProducts();

        } catch (error) {
            console.error('Error loading products:', error);
            this.showError('Failed to load products');
        } finally {
            if (loadingElement) loadingElement.style.display = 'none';
            if (productsTable) productsTable.style.display = 'table';
        }
    }

    displayProducts() {
        const tbody = document.getElementById('productsTableBody');
        if (!tbody) return;

        if (this.products.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center py-4">
                        <i class="fas fa-box-open fa-2x text-muted mb-2"></i>
                        <p class="mb-0">No products found</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.products.map(product => `
            <tr>
                <td>
                    <img src="${product.image || '/images/default-product.jpg'}" 
                         alt="${product.name}" 
                         class="product-thumb"
                         onerror="this.src='/images/default-product.jpg'">
                </td>
                <td>
                    <strong>${product.name}</strong>
                    <br>
                    <small class="text-muted">${product.category}</small>
                </td>
                <td>${product.supplier?.name || 'N/A'}</td>
                <td>
                    <span class="badge ${product.stock > 10 ? 'bg-success' : product.stock > 0 ? 'bg-warning' : 'bg-danger'}">
                        ${product.stock}
                    </span>
                </td>
                <td>ksh${product.costPrice.toFixed(2)}</td>
                <td>ksh${product.price.toFixed(2)}</td>
                <td>
                    <span class="badge ${product.isActive ? 'bg-success' : 'bg-secondary'}">
                        ${product.isActive ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="adminProducts.editProduct('${product._id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="adminProducts.deleteProduct('${product._id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    showAddProductModal() {
        this.currentProduct = null;
        this.showProductModal();
    }

    async editProduct(productId) {
        try {
            this.currentProduct = await productsAPI.getById(productId);
            this.showProductModal();
        } catch (error) {
            console.error('Error loading product:', error);
            this.showError('Failed to load product details');
        }
    }

    showProductModal() {
        const modalTitle = document.getElementById('productModalLabel');
        const form = document.getElementById('productForm');
        
        if (this.currentProduct) {
            modalTitle.textContent = 'Edit Product';
            this.populateForm(this.currentProduct);
        } else {
            modalTitle.textContent = 'Add New Product';
            form.reset();
        }

        // Populate supplier dropdown
        const supplierSelect = document.getElementById('productSupplier');
        supplierSelect.innerHTML = `
            <option value="">Select Supplier</option>
            ${this.suppliers.map(supplier => `
                <option value="${supplier._id}">${supplier.name}</option>
            `).join('')}
        `;

        if (this.currentProduct) {
            supplierSelect.value = this.currentProduct.supplier?._id || '';
        }

        const modal = new bootstrap.Modal(document.getElementById('productModal'));
        modal.show();
    }

    populateForm(product) {
        document.getElementById('productName').value = product.name;
        document.getElementById('productDescription').value = product.description;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productCostPrice').value = product.costPrice;
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productStock').value = product.stock;
        document.getElementById('productImage').value = product.image || '';
        document.getElementById('productActive').checked = product.isActive;
    }

    async handleProductSubmit(e) {
        e.preventDefault();
        
        const submitBtn = document.getElementById('productSubmitBtn');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Saving...';

        try {
            const formData = {
                name: document.getElementById('productName').value,
                description: document.getElementById('productDescription').value,
                category: document.getElementById('productCategory').value,
                costPrice: parseFloat(document.getElementById('productCostPrice').value),
                price: parseFloat(document.getElementById('productPrice').value),
                stock: parseInt(document.getElementById('productStock').value),
                image: document.getElementById('productImage').value,
                supplier: document.getElementById('productSupplier').value,
                isActive: document.getElementById('productActive').checked
            };

            if (this.currentProduct) {
                await productsAPI.update(this.currentProduct._id, formData);
                this.showSuccess('Product updated successfully!');
            } else {
                await productsAPI.create(formData);
                this.showSuccess('Product created successfully!');
            }

            bootstrap.Modal.getInstance(document.getElementById('productModal')).hide();
            await this.loadProducts();

        } catch (error) {
            console.error('Error saving product:', error);
            this.showError(error.message || 'Failed to save product');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = this.currentProduct ? 'Update Product' : 'Add Product';
        }
    }

    async deleteProduct(productId) {
        if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
            return;
        }

        try {
            await productsAPI.delete(productId);
            this.showSuccess('Product deleted successfully!');
            await this.loadProducts();
        } catch (error) {
            console.error('Error deleting product:', error);
            this.showError('Failed to delete product');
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

const adminProducts = new AdminProducts();

// Global functions for onclick handlers
window.adminProducts = adminProducts;

// Add event listener for form submission
document.addEventListener('DOMContentLoaded', () => {
    const productForm = document.getElementById('productForm');
    if (productForm) {
        productForm.addEventListener('submit', (e) => adminProducts.handleProductSubmit(e));
    }
});
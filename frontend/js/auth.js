// frontend/js/auth.js
import { authAPI } from './api.js';

class Auth {
  constructor() {
    this.currentUser = null;

    // Store the promise so other parts of the app can await authentication readiness
    this.authReady = this.checkAuthStatus();

    // Set up event listeners
    this.setupEventListeners();
  }

  // ✅ Check authentication status (runs on page load)
  async checkAuthStatus() {
    const token = localStorage.getItem('token');

    if (token) {
      try {
        // Fetch profile from backend to verify token
        this.currentUser = await authAPI.getProfile();
        this.updateUI();
      } catch (error) {
        console.error('Auth check failed:', error);

        // Only log out if the token is actually invalid (401)
        if (
          error.message?.includes('401') ||
          error.message?.toLowerCase().includes('unauthorized')
        ) {
          this.logout();
        } else {
          // Network or temporary error — keep user logged in
          this.currentUser = null;
          this.updateUI();
        }
      }
    } else {
      this.currentUser = null;
      this.updateUI();
    }
  }

  // ✅ Setup login, register, and logout event listeners
  setupEventListeners() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }

    // Register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
      registerForm.addEventListener('submit', (e) => this.handleRegister(e));
    }

    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.logout());
    }
  }

  // ✅ Handle login submission
  async handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();

    try {
      const userData = await authAPI.login({ email, password });

      // Save JWT token
      localStorage.setItem('token', userData.token);
      this.currentUser = userData;

      this.showAlert('Login successful!', 'success');

      setTimeout(() => {
        if (userData.role === 'admin') {
          window.location.href = '/admin/dashboard.html';
        } else {
          window.location.href = '/index.html';
        }
      }, 1000);
    } catch (error) {
      this.showAlert(error.message || 'Login failed.', 'danger');
    }
  }

  // ✅ Handle registration
  async handleRegister(e) {
    e.preventDefault();

    const formData = {
      name: document.getElementById('name').value.trim(),
      email: document.getElementById('email').value.trim(),
      password: document.getElementById('password').value.trim(),
      phone: document.getElementById('phone').value.trim(),
    };

    try {
      const userData = await authAPI.register(formData);
      localStorage.setItem('token', userData.token);
      this.currentUser = userData;

      this.showAlert('Registration successful!', 'success');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 1000);
    } catch (error) {
      this.showAlert(error.message || 'Registration failed.', 'danger');
    }
  }

  // ✅ Logout and redirect to login page
  logout() {
    localStorage.removeItem('token');
    this.currentUser = null;
    window.location.href = '/login.html';
  }

  // ✅ Update UI elements based on authentication status
  updateUI() {
    const authElements = document.querySelectorAll('.auth-element');
    const userElements = document.querySelectorAll('.user-element');
    const adminElements = document.querySelectorAll('.admin-element');

    if (this.currentUser) {
      authElements.forEach((el) => (el.style.display = 'none'));
      userElements.forEach((el) => (el.style.display = 'block'));

      if (this.currentUser.role === 'admin') {
        adminElements.forEach((el) => (el.style.display = 'block'));
      } else {
        adminElements.forEach((el) => (el.style.display = 'none'));
      }

      // Update username display
      const userNameElements = document.querySelectorAll('.user-name');
      userNameElements.forEach((el) => {
        el.textContent = this.currentUser.name || '';
      });
    } else {
      authElements.forEach((el) => (el.style.display = 'block'));
      userElements.forEach((el) => (el.style.display = 'none'));
      adminElements.forEach((el) => (el.style.display = 'none'));
    }
  }

  // ✅ Show alert messages
  showAlert(message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.innerHTML = `
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

    const container = document.querySelector('.container') || document.body;
    container.insertBefore(alertDiv, container.firstChild);

    setTimeout(() => alertDiv.remove(), 5000);
  }

  // ✅ Require authentication for page access
  async requireAuth(requireAdmin = false) {
    // Wait for authentication check to finish
    await this.authReady;

    if (!this.currentUser) {
      window.location.href = '/login.html';
      return false;
    }

    if (requireAdmin && this.currentUser.role !== 'admin') {
      window.location.href = '/index.html';
      return false;
    }

    return true;
  }
}

// Initialize and export singleton
const auth = new Auth();
export default auth;

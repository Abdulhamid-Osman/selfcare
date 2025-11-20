import auth from './auth.js';
import { goalsAPI } from './api.js';

class GoalManager {
    constructor() {
        this.userGoals = [];
        this.init();
    }

    init() {
        if (!auth.requireAuth()) return;

        this.setupEventListeners();
        this.loadUserGoals();
    }

    setupEventListeners() {
        // Create goal form
        const createGoalForm = document.getElementById('createGoalForm');
        if (createGoalForm) {
            createGoalForm.addEventListener('submit', (e) => this.handleCreateGoal(e));
        }

        // Add routine button
        const addRoutineBtn = document.getElementById('addRoutine');
        if (addRoutineBtn) {
            addRoutineBtn.addEventListener('click', () => this.addRoutineField());
        }

        // Tab switching
        const tabTriggers = document.querySelectorAll('[data-bs-toggle="tab"]');
        tabTriggers.forEach(tab => {
            tab.addEventListener('show.bs.tab', (e) => {
                if (e.target.getAttribute('href') === '#my-goals') {
                    this.loadUserGoals();
                }
            });
        });
    }

    addRoutineField() {
        const routinesContainer = document.getElementById('routinesContainer');
        const routineCount = routinesContainer.children.length;
        
        const routineHtml = `
            <div class="routine-item mb-2">
                <div class="row g-2">
                    <div class="col-md-5">
                        <input type="text" class="form-control" name="routineTask" 
                               placeholder="Routine task (e.g., Apply serum)" required>
                    </div>
                    <div class="col-md-4">
                        <select class="form-select" name="routineFrequency" required>
                            <option value="">Frequency</option>
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                            <option value="as-needed">As Needed</option>
                        </select>
                    </div>
                    <div class="col-md-3">
                        <button type="button" class="btn btn-outline-danger btn-sm w-100 remove-routine">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;

        routinesContainer.insertAdjacentHTML('beforeend', routineHtml);

        // Add event listener to remove button
        const removeBtn = routinesContainer.lastElementChild.querySelector('.remove-routine');
        removeBtn.addEventListener('click', function() {
            this.closest('.routine-item').remove();
        });
    }

    async loadUserGoals() {
        const goalsContainer = document.getElementById('goalsList');
        const loadingElement = document.getElementById('loadingGoals');

        if (loadingElement) loadingElement.style.display = 'block';
        if (goalsContainer) goalsContainer.innerHTML = '';

        try {
            this.userGoals = await goalsAPI.getUserGoals();
            
            if (loadingElement) loadingElement.style.display = 'none';
            this.displayGoals();
        } catch (error) {
            console.error('Error loading goals:', error);
            auth.showAlert('Error loading goals', 'danger');
        }
    }

    displayGoals() {
        const goalsContainer = document.getElementById('goalsList');
        if (!goalsContainer) return;

        if (this.userGoals.length === 0) {
            goalsContainer.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="fas fa-bullseye fa-3x text-muted mb-3"></i>
                    <h4>No goals set yet</h4>
                    <p class="text-muted">Create your first beauty goal to start tracking your self-care journey!</p>
                </div>
            `;
            return;
        }

        goalsContainer.innerHTML = this.userGoals.map(goal => {
            const targetDate = goal.targetDate ? new Date(goal.targetDate) : null;
            const now = new Date();
            const isOverdue = targetDate && targetDate < now && !goal.isCompleted;
            
            return `
                <div class="col-md-6 col-lg-4 mb-4">
                    <div class="card h-100 ${isOverdue ? 'border-warning' : ''}">
                        <div class="card-body">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <h5 class="card-title">${goal.title}</h5>
                                <span class="badge ${this.getCategoryBadgeClass(goal.category)}">
                                    ${this.formatCategory(goal.category)}
                                </span>
                            </div>
                            <p class="card-text">${goal.description || 'No description'}</p>
                            
                            ${targetDate ? `
                                <p class="card-text">
                                    <small class="text-muted">
                                        <i class="fas fa-calendar me-1"></i>
                                        Target: ${targetDate.toLocaleDateString()}
                                        ${isOverdue ? '<span class="badge bg-warning ms-1">Overdue</span>' : ''}
                                    </small>
                                </p>
                            ` : ''}
                            
                            <!-- Progress -->
                            <div class="mb-3">
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <small class="text-muted">Progress</small>
                                    <small class="text-muted">${goal.progress}%</small>
                                </div>
                                <div class="progress" style="height: 8px;">
                                    <div class="progress-bar ${goal.isCompleted ? 'bg-success' : 'bg-primary'}" 
                                         style="width: ${goal.progress}%"></div>
                                </div>
                            </div>

                            <!-- Routines -->
                            ${goal.routines && goal.routines.length > 0 ? `
                                <div class="routines-section">
                                    <h6 class="mb-2">Routines:</h6>
                                    ${goal.routines.map((routine, index) => `
                                        <div class="form-check mb-1">
                                            <input class="form-check-input routine-checkbox" 
                                                   type="checkbox" 
                                                   ${routine.completed ? 'checked' : ''}
                                                   data-goal-id="${goal._id}"
                                                   data-routine-index="${index}"
                                                   ${goal.isCompleted ? 'disabled' : ''}>
                                            <label class="form-check-label ${routine.completed ? 'text-decoration-line-through text-muted' : ''}">
                                                ${routine.task} 
                                                <small class="text-muted">(${routine.frequency})</small>
                                            </label>
                                        </div>
                                    `).join('')}
                                </div>
                            ` : ''}
                        </div>
                       <div class="card-footer">
    <div class="d-flex justify-content-between align-items-center">
        <span class="badge ${goal.isCompleted ? 'bg-success' : 'bg-secondary'}">
            ${goal.isCompleted ? 'Completed' : 'In Progress'}
        </span>
        <div>
            ${!goal.isCompleted ? `
                <button class="btn btn-success btn-sm me-1 d-flex align-items-center" 
                        onclick="goalManager.markGoalComplete('${goal._id}')">
                    <i class="fas fa-check me-1"></i> Complete
                </button>
            ` : ''}
            <button class="btn btn-danger btn-sm d-flex align-items-center" 
                    onclick="goalManager.deleteGoal('${goal._id}')">
                <i class="fas fa-trash me-1"></i> Delete
            </button>
        </div>
    </div>
</div>

                    </div>
                </div>
            `;
        }).join('');

        // Add event listeners to routine checkboxes
        const checkboxes = document.querySelectorAll('.routine-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const goalId = e.target.dataset.goalId;
                const routineIndex = parseInt(e.target.dataset.routineIndex);
                const completed = e.target.checked;
                
                this.updateRoutineStatus(goalId, routineIndex, completed);
            });
        });
    }

    async handleCreateGoal(e) {
        e.preventDefault();
        
        const submitBtn = document.getElementById('createGoalBtn');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Creating...';

        try {
            const formData = {
                title: document.getElementById('goalTitle').value,
                description: document.getElementById('goalDescription').value,
                category: document.getElementById('goalCategory').value,
                targetDate: document.getElementById('targetDate').value || undefined
            };

            // Collect routines
            const routineItems = document.querySelectorAll('.routine-item');
            const routines = Array.from(routineItems).map(item => {
                const task = item.querySelector('input[name="routineTask"]').value;
                const frequency = item.querySelector('select[name="routineFrequency"]').value;
                return { task, frequency, completed: false };
            }).filter(routine => routine.task && routine.frequency);

            if (routines.length > 0) {
                formData.routines = routines;
            }

            await goalsAPI.create(formData);
            
            auth.showAlert('Goal created successfully!', 'success');
            document.getElementById('createGoalForm').reset();
            
            // Clear routines
            document.getElementById('routinesContainer').innerHTML = '';
            
            // Switch to goals tab
            const goalsTab = new bootstrap.Tab(document.getElementById('my-goals-tab'));
            goalsTab.show();
            
            this.loadUserGoals();
        } catch (error) {
            console.error('Error creating goal:', error);
            auth.showAlert(error.message, 'danger');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Create Goal';
        }
    }

    async updateRoutineStatus(goalId, routineIndex, completed) {
        try {
            await goalsAPI.updateRoutine(goalId, routineIndex, completed);
            this.loadUserGoals(); // Reload to update progress
        } catch (error) {
            console.error('Error updating routine:', error);
            auth.showAlert('Error updating routine', 'danger');
        }
    }

    async markGoalComplete(goalId) {
        try {
            await goalsAPI.updateProgress(goalId, { isCompleted: true });
            auth.showAlert('Goal marked as complete!', 'success');
            this.loadUserGoals();
        } catch (error) {
            console.error('Error completing goal:', error);
            auth.showAlert('Error completing goal', 'danger');
        }
    }

    async deleteGoal(goalId) {
        if (!confirm('Are you sure you want to delete this goal? This action cannot be undone.')) return;

        try {
            await goalsAPI.delete(goalId);
            auth.showAlert('Goal deleted successfully!', 'success');
            this.loadUserGoals();
        } catch (error) {
            console.error('Error deleting goal:', error);
            auth.showAlert('Error deleting goal', 'danger');
        }
    }

    formatCategory(category) {
        const categoryMap = {
            'skincare': 'Skincare',
            'fitness': 'Fitness',
            'nutrition': 'Nutrition',
            'mental-health': 'Mental Health',
            'general': 'General'
        };
        return categoryMap[category] || category;
    }

    getCategoryBadgeClass(category) {
        const categoryClasses = {
            'skincare': 'bg-info',
            'fitness': 'bg-success',
            'nutrition': 'bg-warning',
            'mental-health': 'bg-purple',
            'general': 'bg-secondary'
        };
        return categoryClasses[category] || 'bg-secondary';
    }
}

const goalManager = new GoalManager();
window.goalManager = goalManager;
export default goalManager;
const asyncHandler = require('express-async-handler');
const Goal = require('../models/Goal');

// @desc    Create new goal
// @route   POST /api/goals
// @access  Private
const createGoal = asyncHandler(async (req, res) => {
  const { title, description, category, targetDate, routines } = req.body;

  const goal = new Goal({
    user: req.user._id,
    title,
    description,
    category,
    targetDate,
    routines,
  });

  const createdGoal = await goal.save();
  res.status(201).json(createdGoal);
});

// @desc    Get user goals
// @route   GET /api/goals/my
// @access  Private
const getUserGoals = asyncHandler(async (req, res) => {
  const goals = await Goal.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(goals);
});

// @desc    Update goal progress
// @route   PUT /api/goals/progress/:id
// @access  Private
const updateGoalProgress = asyncHandler(async (req, res) => {
  const goal = await Goal.findById(req.params.id);

  if (!goal) {
    return res.status(404).json({ message: 'Goal not found' });
  }

  if (goal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to update this goal' });
  }

  const { progress, isCompleted } = req.body;

  if (progress !== undefined) {
    goal.progress = progress;
  }

  if (isCompleted !== undefined) {
    goal.isCompleted = isCompleted;
    if (isCompleted) {
      goal.progress = 100;
    }
  }

  const updatedGoal = await goal.save();
  res.json(updatedGoal);
});

// @desc    Update routine status
// @route   PUT /api/goals/routine/:goalId/:routineIndex
// @access  Private
const updateRoutineStatus = asyncHandler(async (req, res) => {
  const goal = await Goal.findById(req.params.goalId);

  if (!goal) {
    return res.status(404).json({ message: 'Goal not found' });
  }

  if (goal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to update this goal' });
  }

  const routineIndex = req.params.routineIndex;
  if (routineIndex >= goal.routines.length) {
    return res.status(404).json({ message: 'Routine not found' });
  }

  goal.routines[routineIndex].completed = req.body.completed;
  
  // Update overall progress
  const completedRoutines = goal.routines.filter(r => r.completed).length;
  goal.progress = Math.round((completedRoutines / goal.routines.length) * 100);

  const updatedGoal = await goal.save();
  res.json(updatedGoal);
});

// @desc    Delete goal
// @route   DELETE /api/goals/:id
// @access  Private
const deleteGoal = asyncHandler(async (req, res) => {
  const goal = await Goal.findById(req.params.id);

  if (!goal) {
    return res.status(404).json({ message: 'Goal not found' });
  }

  if (goal.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to delete this goal' });
  }

  await Goal.findByIdAndDelete(req.params.id);
  res.json({ message: 'Goal removed' });
});

module.exports = {
  createGoal,
  getUserGoals,
  updateGoalProgress,
  updateRoutineStatus,
  deleteGoal,
};
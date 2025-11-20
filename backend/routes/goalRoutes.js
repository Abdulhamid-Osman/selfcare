const express = require('express');
const {
  createGoal,
  getUserGoals,
  updateGoalProgress,
  updateRoutineStatus,
  deleteGoal,
} = require('../controllers/goalController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

// router.route('/my')
//   .post(protect, createGoal)
//   .get(protect, getUserGoals);

  router.post('/', protect, createGoal)
  router.get('/my', protect, getUserGoals)
  // router.route('/my')
  // .post(protect, createGoal)
  // .get(protect, getUserGoals);

router.put('/progress/:id', protect, updateGoalProgress);
router.put('/routine/:goalId/:routineIndex', protect, updateRoutineStatus);
router.delete('/:id', protect, deleteGoal);

module.exports = router;
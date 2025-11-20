const express = require('express');
const {
  bookAppointment,
  getUserAppointments,
  getAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
  cancelAppointment,
} = require('../controllers/appointmentController');
const { protect, admin } = require('../middleware/authMiddleware');
const router = express.Router();

router.route('/')
  .post(protect, bookAppointment)
  .get(protect, admin, getAppointments);

router.get('/my', protect, getUserAppointments);
router.put('/reschedule/:id', protect, rescheduleAppointment);
router.put('/status/:id', protect, admin, updateAppointmentStatus);
router.put('/cancel/:id', protect, cancelAppointment);

module.exports = router;
const asyncHandler = require('express-async-handler');
const Appointment = require('../models/Appointment');

// @desc    Book new appointment
// @route   POST /api/appointments
// @access  Private
const bookAppointment = asyncHandler(async (req, res) => {
  const { serviceType, scheduledDate, duration, notes } = req.body;

  // Check for conflicting appointments
  const existingAppointment = await Appointment.findOne({
    scheduledDate: {
      $gte: new Date(new Date(scheduledDate).getTime() - duration * 60000),
      $lte: new Date(new Date(scheduledDate).getTime() + duration * 60000),
    },
    status: { $in: ['booked', 'rescheduled'] },
  });

  if (existingAppointment) {
    return res.status(400).json({ message: 'Time slot not available' });
  }

  const appointment = new Appointment({
    user: req.user._id,
    serviceType,
    scheduledDate,
    duration,
    notes,
  });

  const createdAppointment = await appointment.save();
  await createdAppointment.populate('user', 'name email phone');
  res.status(201).json(createdAppointment);
});

// @desc    Get user appointments
// @route   GET /api/appointments/my
// @access  Private
const getUserAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ user: req.user._id })
    .populate('user', 'name email')
    .sort({ scheduledDate: 1 });
  res.json(appointments);
});

// @desc    Get all appointments
// @route   GET /api/appointments
// @access  Private/Admin
const getAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({})
    .populate('user', 'name email phone')
    .sort({ scheduledDate: 1 });
  res.json(appointments);
});

// @desc    Reschedule appointment
// @route   PUT /api/appointments/reschedule/:id
// @access  Private
const rescheduleAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res.status(404).json({ message: 'Appointment not found' });
  }

  // Check if user owns the appointment
  if (appointment.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to reschedule this appointment' });
  }

  const { scheduledDate } = req.body;

  // Check for conflicts
  const conflictingAppointment = await Appointment.findOne({
    scheduledDate: {
      $gte: new Date(new Date(scheduledDate).getTime() - appointment.duration * 60000),
      $lte: new Date(new Date(scheduledDate).getTime() + appointment.duration * 60000),
    },
    status: { $in: ['booked', 'rescheduled'] },
    _id: { $ne: appointment._id },
  });

  if (conflictingAppointment) {
    return res.status(400).json({ message: 'Time slot not available' });
  }

  appointment.scheduledDate = scheduledDate;
  appointment.status = 'rescheduled';

  const updatedAppointment = await appointment.save();
  await updatedAppointment.populate('user', 'name email');
  res.json(updatedAppointment);
});

// @desc    Update appointment status
// @route   PUT /api/appointments/status/:id
// @access  Private/Admin
const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);

  if (appointment) {
    appointment.status = req.body.status;
    const updatedAppointment = await appointment.save();
    await updatedAppointment.populate('user', 'name email phone');
    res.json(updatedAppointment);
  } else {
    res.status(404).json({ message: 'Appointment not found' });
  }
});

// @desc    Cancel appointment
// @route   PUT /api/appointments/cancel/:id
// @access  Private
const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res.status(404).json({ message: 'Appointment not found' });
  }

  if (appointment.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not authorized to cancel this appointment' });
  }

  appointment.status = 'cancelled';
  const updatedAppointment = await appointment.save();
  res.json(updatedAppointment);
});

module.exports = {
  bookAppointment,
  getUserAppointments,
  getAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
  cancelAppointment,
};
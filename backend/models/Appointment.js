const mongoose = require('mongoose');

const appointmentSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    serviceType: {
      type: String,
      required: true,
      enum: ['facial', 'massage', 'manicure', 'pedicure', 'hair-styling', 'makeup'],
    },
    scheduledDate: {
      type: Date,
      required: true,
    },
    duration: {
      type: Number,
      required: true,
      default: 60, // minutes
    },
    status: {
      type: String,
      enum: ['booked', 'rescheduled', 'attended', 'not_shown_up', 'cancelled'],
      default: 'booked',
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
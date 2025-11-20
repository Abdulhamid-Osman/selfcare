const express = require('express');
const {
    getSalesReport,
    getStockReport,
    getAppointmentsReport
} = require('../controllers/reportController');
const { protect, admin } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/sales', protect, admin, getSalesReport);
router.get('/stock', protect, admin, getStockReport);
router.get('/appointments', protect, admin, getAppointmentsReport);

module.exports = router;
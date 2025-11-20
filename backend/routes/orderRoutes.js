const express = require('express');
const {
  createOrder,
  getUserOrders,
  getOrders,
  updateOrderStatus,
  verifyPayment,
  completeCashPayment,
  failPayment
} = require('../controllers/orderController');
const { protect, admin } = require('../middleware/authMiddleware');
const router = express.Router();

router.route('/')
  .post(protect, createOrder)
  .get(protect, admin, getOrders);

router.get('/myorders', protect, getUserOrders);
router.put('/:id/status', protect, admin, updateOrderStatus);
router.put('/:id/verify-payment', protect, admin, verifyPayment);
router.put('/:id/complete-cash-payment', protect, admin, completeCashPayment);
router.put('/:id/fail-payment', protect, admin, failPayment);

module.exports = router;
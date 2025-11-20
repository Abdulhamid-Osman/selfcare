const express = require('express');
const {
  createSupplier,
  getSuppliers,
  updateSupplier,
  deleteSupplier,
} = require('../controllers/supplierController');
const { protect, admin } = require('../middleware/authMiddleware');
const router = express.Router();

router.route('/')
  .post(protect, admin, createSupplier)
  .get(protect, admin, getSuppliers);

router.route('/:id')
  .put(protect, admin, updateSupplier)
  .delete(protect, admin, deleteSupplier);

module.exports = router;
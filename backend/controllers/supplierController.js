const asyncHandler = require('express-async-handler');
const Supplier = require('../models/Supplier');

// @desc    Create new supplier
// @route   POST /api/suppliers
// @access  Private/Admin
const createSupplier = asyncHandler(async (req, res) => {
  const supplier = new Supplier(req.body);
  const createdSupplier = await supplier.save();
  res.status(201).json(createdSupplier);
});

// @desc    Get all suppliers
// @route   GET /api/suppliers
// @access  Private/Admin
const getSuppliers = asyncHandler(async (req, res) => {
  const suppliers = await Supplier.find({}).populate('productsSupplied', 'name price stock');
  res.json(suppliers);
});

// @desc    Update supplier
// @route   PUT /api/suppliers/:id
// @access  Private/Admin
const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);

  if (supplier) {
    Object.keys(req.body).forEach(key => {
      supplier[key] = req.body[key];
    });

    const updatedSupplier = await supplier.save();
    await updatedSupplier.populate('productsSupplied', 'name price stock');
    res.json(updatedSupplier);
  } else {
    res.status(404).json({ message: 'Supplier not found' });
  }
});

// @desc    Delete supplier
// @route   DELETE /api/suppliers/:id
// @access  Private/Admin
const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);

  if (supplier) {
    // Check if supplier has products
    if (supplier.productsSupplied.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete supplier with associated products' 
      });
    }

    await Supplier.findByIdAndDelete(req.params.id);
    res.json({ message: 'Supplier removed' });
  } else {
    res.status(404).json({ message: 'Supplier not found' });
  }
});

module.exports = {
  createSupplier,
  getSuppliers,
  updateSupplier,
  deleteSupplier,
};
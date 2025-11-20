const asyncHandler = require('express-async-handler');
const Order = require('../models/Order');
const Product = require('../models/Product');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = asyncHandler(async (req, res) => {
  const { orderItems, shippingAddress, totalAmount, paymentMethod, mpesaReference } = req.body;

  if (orderItems && orderItems.length === 0) {
    return res.status(400).json({ message: 'No order items' });
  }

  // Update product stock and validate availability
  for (let item of orderItems) {
    const product = await Product.findById(item.product);
    if (!product) {
      return res.status(404).json({ message: `Product ${item.product} not found` });
    }
    if (product.stock < item.quantity) {
      return res.status(400).json({ 
        message: `Insufficient stock for ${product.name}. Available: ${product.stock}` 
      });
    }
    // Reduce stock
    product.stock -= item.quantity;
    await product.save();
  }

  const order = new Order({
    user: req.user._id,
    orderItems,
    shippingAddress,
    totalAmount,
    paymentMethod,
    mpesaReference: paymentMethod === 'mpesa' ? mpesaReference : undefined,
    paymentStatus: paymentMethod === 'cash_on_delivery' ? 'pending' : 'completed'
  });

  const createdOrder = await order.save();
  await createdOrder.populate('user', 'name email');
  await createdOrder.populate('orderItems.product', 'name image');

  res.status(201).json(createdOrder);
});

// const createOrder = asyncHandler(async (req, res) => {
//   const { orderItems, shippingAddress, totalAmount } = req.body;

//   if (orderItems && orderItems.length === 0) {
//     return res.status(400).json({ message: 'No order items' });
//   }

//   // Update product stock and validate availability
//   for (let item of orderItems) {
//     const product = await Product.findById(item.product);
//     if (!product) {
//       return res.status(404).json({ message: `Product ${item.product} not found` });
//     }
//     if (product.stock < item.quantity) {
//       return res.status(400).json({ 
//         message: `Insufficient stock for ${product.name}. Available: ${product.stock}` 
//       });
//     }
//     // Reduce stock
//     product.stock -= item.quantity;
//     await product.save();
//   }

//   const order = new Order({
//     user: req.user._id,
//     orderItems,
//     shippingAddress,
//     totalAmount,
//   });

//   const createdOrder = await order.save();
//   await createdOrder.populate('user', 'name email');
//   await createdOrder.populate('orderItems.product', 'name image');

//   res.status(201).json(createdOrder);
// });

// @desc    Get user orders
// @route   GET /api/orders/myorders
// @access  Private
const getUserOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .populate('orderItems.product', 'name image price')
    .sort({ createdAt: -1 });
  res.json(orders);
});

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private/Admin
const getOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({})
    .populate('user', 'name email')
    .populate('orderItems.product', 'name image')
    .sort({ createdAt: -1 });
  res.json(orders);
});


// @desc    Verify M-Pesa payment
// @route   PUT /api/orders/:id/verify-payment
// @access  Private/Admin
const verifyPayment = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }

  if (order.paymentMethod !== 'mpesa') {
    return res.status(400).json({ message: 'Only M-Pesa payments can be verified' });
  }

  order.paymentStatus = 'verified';
  order.paymentVerifiedBy = req.user._id;
  order.paymentVerifiedAt = new Date();

  const updatedOrder = await order.save();
  await updatedOrder.populate('user', 'name email');
  await updatedOrder.populate('paymentVerifiedBy', 'name');

  res.json(updatedOrder);
});

// @desc    Mark cash payment as completed
// @route   PUT /api/orders/:id/complete-cash-payment
// @access  Private/Admin
const completeCashPayment = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }

  if (order.paymentMethod !== 'cash_on_delivery') {
    return res.status(400).json({ message: 'Only cash on delivery payments can be marked as completed' });
  }

  order.paymentStatus = 'completed';
  order.paymentVerifiedBy = req.user._id;
  order.paymentVerifiedAt = new Date();

  const updatedOrder = await order.save();
  await updatedOrder.populate('user', 'name email');
  await updatedOrder.populate('paymentVerifiedBy', 'name');

  res.json(updatedOrder);
});

// @desc    Mark payment as failed
// @route   PUT /api/orders/:id/fail-payment
// @access  Private/Admin
const failPayment = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }

  order.paymentStatus = 'failed';
  const updatedOrder = await order.save();
  await updatedOrder.populate('user', 'name email');

  res.json(updatedOrder);
});
// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = asyncHandler(async (req, res) => {
  const updatedOrder = await Order.findByIdAndUpdate(
    req.params.id,
    { orderStatus: req.body.orderStatus },
    { new: true, runValidators: false }
  );

  if (!updatedOrder) {
    return res.status(404).json({ message: 'Order not found' });
  }

  res.json(updatedOrder);
});



module.exports = {
  createOrder,
  getUserOrders,
  getOrders,
  updateOrderStatus,
  verifyPayment,
  completeCashPayment,
  failPayment
};
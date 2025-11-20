const asyncHandler = require('express-async-handler');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Appointment = require('../models/Appointment');

// @desc    Get sales report
// @route   GET /api/reports/sales
// @access  Private/Admin
const getSalesReport = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  let filter = {};
  if (startDate && endDate) {
    filter.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  const orders = await Order.find(filter)
    .populate('user', 'name email')
    .populate('orderItems.product', 'name')
    .sort({ createdAt: -1 });

  // ✅ Only count totalAmount for delivered orders
  const totalSales = orders
    .filter(order => order.orderStatus === 'delivered')
    .reduce((sum, order) => sum + (order.totalAmount || 0), 0);

  const totalOrders = orders.length;
  const completedOrders = orders.filter(order => order.orderStatus === 'delivered').length;

  res.json({
    period: startDate && endDate ? `${startDate} to ${endDate}` : 'All Time',
    totalSales,
    totalOrders,
    completedOrders,
    orders: orders.map(order => ({
      id: order._id,
      date: order.createdAt,
      customer: order.user?.name || 'N/A',
      amount: order.totalAmount || 0,
      status: order.orderStatus,
      items: order.orderItems?.length || 0
    }))
  });
});

// @desc    Get stock report
// @route   GET /api/reports/stock
// @access  Private/Admin
const getStockReport = asyncHandler(async (req, res) => {
  // Fetch only active products
  const products = await Product.find({ isActive: true })
    .populate('supplier', 'name')
    .sort({ stock: 1 });

  const totalProducts = products.length;
  const outOfStock = products.filter(p => p.stock === 0).length;
  const lowStock = products.filter(p => p.stock > 0 && p.stock < 10).length;

  res.json({
    totalProducts,
    outOfStock,
    lowStock,
    products: products.map(product => ({
      id: product._id,
      name: product.name,
      category: product.category,
      stock: product.stock,
      price: product.price,
      supplier: product.supplier?.name || 'N/A',
      status:
        product.stock === 0
          ? 'Out of Stock'
          : product.stock < 10
          ? 'Low Stock'
          : 'In Stock'
    }))
  });
});


// @desc    Get appointments report
// @route   GET /api/reports/appointments
// @access  Private/Admin
const getAppointmentsReport = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  // Build filter correctly
  let filter = {};
  if (startDate && endDate) {
    filter.scheduledDate = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  }

  // Fetch all appointments (if no date filter, return all)
  const appointments = await Appointment.find(filter)
    .populate('user', 'name email')
    .sort({ scheduledDate: -1 });

  // In case your appointments have no scheduledDate (e.g., only createdAt)
  // fallback to createdAt to avoid returning an empty result
  const allAppointments =
    appointments.length === 0
      ? await Appointment.find({})
          .populate('user', 'name email')
          .sort({ scheduledDate: -1 })
      : appointments;

  const totalAppointments = allAppointments.length;
  const attended = allAppointments.filter((a) => a.status === 'attended').length;
  const noShows = allAppointments.filter(
    (a) => a.status === 'not_shown_up'
  ).length;

  res.json({
    period:
      startDate && endDate ? `${startDate} to ${endDate}` : 'All Time',
    totalAppointments,
    attended,
    noShows,
    appointments: allAppointments.map((apt) => ({
      id: apt._id,
      date: apt.scheduledDate || apt.createdAt,
      customer: apt.user?.name || 'N/A',
      service: apt.serviceType || 'N/A',
      duration: apt.duration || 0,
      status: apt.status,
    })),
  });
});


module.exports = {
    getSalesReport,
    getStockReport,
    getAppointmentsReport
};
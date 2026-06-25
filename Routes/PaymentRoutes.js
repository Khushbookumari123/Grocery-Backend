const express = require('express');
const {
  createPayment,
  createRazorpayOrder,
  verifyRazorpayPayment,
  getAllPayments,
  getPaymentById,
  updatePayment,
  deletePayment,
} = require('../Controllers/PaymentController');

const router = express.Router();

router.get('/', getAllPayments);
router.get('/:id', getPaymentById);
router.post('/', createPayment);
router.post('/razorpay-order', createRazorpayOrder);
router.post('/verify', verifyRazorpayPayment);
router.put('/:id', updatePayment);
router.delete('/:id', deletePayment);

module.exports = router;

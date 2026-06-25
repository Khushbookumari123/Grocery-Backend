const crypto = require('crypto');
const Razorpay = require('razorpay');
const Payment = require('../Models/PaymentModel');
const Order = require('../Models/OrderModel');
const Product = require('../Models/ProductModel');

const razorpayKeyId = process.env.RAZORPAY_KEY_ID;
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

if (!razorpayKeyId || !razorpayKeySecret) {
    console.error('Razorpay credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Backend/.env');
}

const razorpayClient = new Razorpay({
    key_id: razorpayKeyId,
    key_secret: razorpayKeySecret,
});

const createPayment = async (req, res) => {
    try {
        const { orderIds, ...paymentData } = req.body;

        if (Array.isArray(orderIds) && orderIds.length > 0) {
            const orders = await Order.findAll({
                where: { id: orderIds },
                include: Product,
            });
            const amountByOrderId = orders.reduce((amounts, order) => {
                const price = Number(order.Product?.price) || 0;
                const quantity = Number(order.quantity) || 0;
                return {
                    ...amounts,
                    [order.id]: price * quantity,
                };
            }, {});

            const payments = await Payment.bulkCreate(
                orderIds.map((orderId) => ({
                    ...paymentData,
                    orderId,
                    amount: amountByOrderId[orderId] || paymentData.amount,
                    transactionId: paymentData.transactionId
                        ? `${paymentData.transactionId}-${orderId}`
                        : null,
                }))
            );
            const paymentIds = payments.map((payment) => payment.id);
            const paymentsWithOrders = await Payment.findAll({
                where: { id: paymentIds },
                include: Order,
                order: [['id', 'ASC']],
            });

            return res.status(201).json(paymentsWithOrders);
        }

        const payment = await Payment.create(paymentData);
        const paymentWithOrder = await Payment.findByPk(payment.id, { include: Order });
        return res.status(201).json(paymentWithOrder);
    } catch (error) {
        res.status(500).json({ message: 'Payment create nahi hua', error: error.message });
    }
};

const createRazorpayOrder = async (req, res) => {
    try {
        const { amount, orderId } = req.body;

        if (!amount) {
            return res.status(400).json({ message: 'Amount required' });
        }

        const receiptId = orderId ? `order_rcptid_${orderId}` : `order_rcptid_${Date.now()}`;

        const razorpayOrder = await razorpayClient.orders.create({
            amount,
            currency: 'INR',
            receipt: receiptId,
            payment_capture: 1,
        });

        res.status(201).json({ razorpayOrder });
    } catch (error) {
        console.error('Razorpay create order error:', error);
        const details = error && (error.error || error.message || JSON.stringify(error));
        const status = (error && error.statusCode) || 500;
        res.status(status).json({ message: 'Razorpay order create failed', details });
    }
};

const verifyRazorpayPayment = async (req, res) => {
    try {
        const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

        if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
            return res.status(400).json({ message: 'Payment verification data required' });
        }

        const generatedSignature = crypto
            .createHmac('sha256', razorpayKeySecret)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest('hex');

        if (generatedSignature !== razorpay_signature) {
            return res.status(400).json({ message: 'Razorpay signature verification failed' });
        }

        res.status(200).json({ success: true });
    } catch (error) {
        console.error('Razorpay verification error:', error);
        res.status(500).json({ message: 'Razorpay payment verification failed', error: error.message });
    }
};

const getAllPayments = async (req, res) => {
    try {
        const payments = await Payment.findAll({ include: Order });
        res.status(200).json(payments);
    } catch (error) {
        res.status(500).json({ message: 'Payments fetch nahi hue', error: error.message });
    }
};

const getPaymentById = async (req, res) => {
    try {
        const payment = await Payment.findByPk(req.params.id, { include: Order });

        if (!payment) {
            return res.status(404).json({ message: 'Payment nahi mila' });
        }

        res.status(200).json(payment);
    } catch (error) {
        res.status(500).json({ message: 'Payment fetch nahi hua', error: error.message });
    }
};

const updatePayment = async (req, res) => {
    try {
        const payment = await Payment.findByPk(req.params.id);

        if (!payment) {
            return res.status(404).json({ message: 'Payment nahi mila' });
        }

        await payment.update(req.body);
        const updatedPayment = await Payment.findByPk(payment.id, { include: Order });
        res.status(200).json(updatedPayment);
    } catch (error) {
        res.status(500).json({ message: 'Payment update nahi hua', error: error.message });
    }
};

const deletePayment = async (req, res) => {
    try {
        const payment = await Payment.findByPk(req.params.id);

        if (!payment) {
            return res.status(404).json({ message: 'Payment nahi mila' });
        }

        await payment.destroy();
        res.status(200).json({ message: 'Payment delete ho gaya' });
    } catch (error) {
        res.status(500).json({ message: 'Payment delete nahi hua', error: error.message });
    }
};

module.exports = {
    createPayment,
    createRazorpayOrder,
    verifyRazorpayPayment,
    getAllPayments,
    getPaymentById,
    updatePayment,
    deletePayment,
};

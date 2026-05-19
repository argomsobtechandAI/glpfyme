import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const CashfreeSDK = require('cashfree-pg');
const Cashfree = CashfreeSDK.Cashfree || CashfreeSDK;
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

// Configure Cashfree SDK
Cashfree.XClientId = process.env.CASHFREE_APP_ID;
Cashfree.XClientSecret = process.env.CASHFREE_SECRET_KEY;
Cashfree.XEnvironment = process.env.CASHFREE_ENV === 'PRODUCTION' 
  ? 'PRODUCTION' 
  : 'SANDBOX';

export const createCashfreeOrder = async (orderData) => {
  try {
    const request = {
      order_amount: parseFloat(orderData.amount).toFixed(2),
      order_currency: 'INR',
      order_id: orderData.orderId,
      customer_details: {
        customer_id: orderData.userId,
        customer_name: orderData.customerName,
        customer_email: orderData.customerEmail,
        customer_phone: orderData.customerPhone,
      },
      order_meta: {
        return_url: orderData.returnUrl || `https://glpfyme.com/payments/status?order_id={order_id}`,
        notify_url: process.env.CASHFREE_WEBHOOK_URL,
      },
      order_note: orderData.note || 'GLPFYME Health Consultation/Order',
    };

    const response = await Cashfree.PGCreateOrder('2023-08-01', request);
    return response.data;
  } catch (error) {
    console.error('Cashfree Order Creation Error:', error.response?.data || error.message);
    throw error;
  }
};

export const verifyWebhookSignature = (signature, rawBody, timestamp) => {
  try {
    const secretKey = process.env.CASHFREE_SECRET_KEY;
    const data = timestamp + rawBody;
    const genSignature = crypto
      .createHmac('sha256', secretKey)
      .update(data)
      .digest('base64');
    
    return genSignature === signature;
  } catch (err) {
    console.error('HMAC Verification Failed:', err.message);
    return false;
  }
};

import * as paymentService from '../services/payment.service.js';
import { supabase } from '../services/supabase.service.js';
import { v4 as uuidv4 } from 'uuid';

export const createOrder = async (req, res, next) => {
  try {
    const { amount, note, type, metadata } = req.body;
    const userId = req.user.id;
    const orderId = `OR-${Date.now()}-${uuidv4().substring(0, 8)}`;

    // 1. Get user details for Cashfree
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    // 2. Create Order in Cashfree
    const cfOrder = await paymentService.createCashfreeOrder({
      amount,
      orderId,
      userId,
      customerName: `${profile.first_name} ${profile.last_name}`,
      customerEmail: profile.email,
      customerPhone: profile.phone || '9999999999',
      note
    });

    // 3. Save pending payment record in Supabase
    const { error } = await supabase
      .from('payments')
      .insert([{
        user_id: userId,
        amount,
        currency: 'INR',
        status: 'pending',
        gateway_order_id: orderId,
        metadata: { ...metadata, type, cf_order_id: cfOrder.cf_order_id }
      }]);

    if (error) return next(error);

    res.status(201).json({
      success: true,
      data: {
        order_id: orderId,
        cf_order_id: cfOrder.cf_order_id,
        payment_session_id: cfOrder.payment_session_id,
        order_status: cfOrder.order_status
      }
    });
  } catch (error) {
    next(error);
  }
};

export const handleWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['x-webhook-signature'];
    const timestamp = req.headers['x-webhook-timestamp'];
    const rawBody = req.rawBody;
    const payload = req.body;

    // 1. Verify HMAC Signature
    const isValid = paymentService.verifyWebhookSignature(signature, rawBody, timestamp);
    
    if (!isValid) {
      console.warn('⚠️ Invalid Webhook Signature detected!');
      return res.status(401).send('Invalid Signature');
    }

    // 2. Extract order info
    const orderId = payload.data.order.order_id;
    const paymentStatus = payload.data.payment.payment_status;

    if (paymentStatus === 'SUCCESS') {
      // Update payment record
      await supabase
        .from('payments')
        .update({ 
          status: 'success', 
          gateway_payment_id: payload.data.payment.cf_payment_id 
        })
        .eq('gateway_order_id', orderId);
      
      console.log(`✅ Payment successful for Order: ${orderId}`);
    }

    res.status(200).send('OK');
  } catch (error) {
    console.error('Webhook Error:', error);
    res.status(500).send('Webhook Failed');
  }
};

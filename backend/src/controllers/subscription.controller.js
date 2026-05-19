import * as paymentService from '../services/payment.service.js';
import { supabase } from '../services/supabase.service.js';
import { v4 as uuidv4 } from 'uuid';

export const getPlans = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const subscribe = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { planId } = req.body;

    // 1. Get plan details
    const { data: plan, error: planError } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', planId)
      .single();

    if (planError || !plan) {
      return res.status(404).json({ success: false, message: 'Plan not found' });
    }

    // 2. Create Order ID
    const orderId = `SUB_${uuidv4().split('-')[0].toUpperCase()}_${Date.now()}`;

    // 3. Create Cashfree Order
    const customerDetails = {
      id: userId,
      email: req.user.email,
      phone: req.user.phone || '9999999999', // Fallback
      name: req.user.user_metadata?.first_name || 'Customer',
    };

    const cashfreeOrder = await paymentService.createOrder(orderId, plan.price, customerDetails);

    // 4. Save pending subscription/payment record
    const { error: insertError } = await supabase
      .from('payments')
      .insert([
        {
          user_id: userId,
          order_id: orderId,
          amount: plan.price,
          status: 'pending',
          metadata: { plan_id: planId },
        },
      ]);

    if (insertError) return next(insertError);

    res.status(201).json({
      success: true,
      message: 'Payment session created',
      data: {
        order_id: orderId,
        payment_session_id: cashfreeOrder.payment_session_id,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const { order_id } = req.query;

    const cashfreeOrder = await paymentService.getOrder(order_id);

    if (cashfreeOrder.order_status === 'PAID') {
      // 1. Update Payment Status
      const { data: payment, error: updateError } = await supabase
        .from('payments')
        .update({ status: 'success', provider_response: cashfreeOrder })
        .eq('order_id', order_id)
        .select()
        .single();

      if (updateError) return next(updateError);

      // 2. Create/Update Subscription
      const planId = payment.metadata.plan_id;
      const { data: plan } = await supabase.from('subscription_plans').select('*').eq('id', planId).single();
      
      const startDate = new Date();
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + (plan.duration_months || 1));

      const { error: subError } = await supabase
        .from('subscriptions')
        .upsert({
          user_id: payment.user_id,
          plan_id: planId,
          start_date: startDate.toISOString(),
          end_date: endDate.toISOString(),
          status: 'active',
        });

      if (subError) return next(subError);

      return res.status(200).json({ success: true, message: 'Subscription activated' });
    }

    res.status(400).json({ success: false, message: 'Payment not successful', status: cashfreeOrder.order_status });
  } catch (error) {
    next(error);
  }
};

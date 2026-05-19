import { supabase } from '../services/supabase.service.js';
import * as paymentService from '../services/payment.service.js';
import { v4 as uuidv4 } from 'uuid';

export const placeOrder = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { addressId, paymentMethod } = req.body;

    // 1. Get cart items
    const { data: cartItems, error: cartError } = await supabase
      .from('cart_items')
      .select('*, products(*)')
      .eq('user_id', userId);

    if (cartError || !cartItems.length) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    // 2. Calculate total
    const totalAmount = cartItems.reduce((sum, item) => sum + (item.products.price * item.quantity), 0);

    // 3. Create Order record
    const orderId = `ORD_${uuidv4().split('-')[0].toUpperCase()}_${Date.now()}`;
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert([
        {
          user_id: userId,
          order_id: orderId,
          total_amount: totalAmount,
          address_id: addressId,
          status: 'pending',
          payment_method: paymentMethod,
        },
      ])
      .select()
      .single();

    if (orderError) return next(orderError);

    // 4. Create Order Items
    const orderItems = cartItems.map(item => ({
      order_id: order.id,
      product_id: item.product_id,
      quantity: item.quantity,
      price_at_purchase: item.products.price,
    }));

    await supabase.from('order_items').insert(orderItems);

    // 5. If online payment, create Cashfree Order
    if (paymentMethod === 'online') {
      const customerDetails = {
        id: userId,
        email: req.user.email,
        phone: req.user.phone || '9999999999',
        name: req.user.user_metadata?.first_name || 'Customer',
      };

      const cashfreeOrder = await paymentService.createOrder(orderId, totalAmount, customerDetails);
      
      return res.status(201).json({
        success: true,
        message: 'Order initiated',
        data: {
          order,
          payment_session_id: cashfreeOrder.payment_session_id,
        },
      });
    }

    // 6. Clear Cart
    await supabase.from('cart_items').delete().eq('user_id', userId);

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*, products(*))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*, products(*)), addresses(*)')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

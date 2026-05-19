import * as authService from '../services/auth.service.js';
import { supabaseAdmin } from '../services/supabase.service.js';

export const register = async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, phone } = req.body;
    const { data, error } = await authService.register(email, password, {
      first_name: firstName,
      last_name: lastName,
      phone,
    });

    if (error) return next(error);

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email for verification.',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { data, error } = await authService.login(email, password);

    if (error) {
      return res.status(401).json({ success: false, message: error.message });
    }

    // Retrieve profile details to enrich user metadata for frontend RBAC
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('role, first_name, last_name')
      .eq('id', data.user.id)
      .single();

    if (profile) {
      data.user.role = profile.role;
      data.user.user_metadata = {
        ...data.user.user_metadata,
        first_name: profile.first_name,
        last_name: profile.last_name,
      };
    }

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: data.user,
        session: data.session,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const { error } = await authService.logout();
    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const sendOTP = async (req, res, next) => {
  try {
    const { phone } = req.body;
    const { data, error } = await authService.sendOTP(phone);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyOTP = async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    const { data, error } = await authService.verifyOTP(phone, otp);

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { error } = await authService.deleteAccount(userId);
    
    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Account deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

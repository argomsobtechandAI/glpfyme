import * as userService from '../services/user.service.js';

export const getMe = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data, error } = await userService.getProfile(userId);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMe = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const updates = req.body;
    const { data, error } = await userService.updateProfile(userId, updates);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const updateHealthProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { weight, height, targetWeight, activityLevel } = req.body;
    
    // Fetch existing profile to merge custom_health_targets
    const { data: profile, error: profileError } = await userService.getProfile(userId);
    if (profileError) return next(profileError);

    const existingTargets = profile?.custom_health_targets || {};

    const updates = {
      ...(weight && { weight }),
      ...(height && { height }),
      custom_health_targets: {
        ...existingTargets,
        ...(targetWeight && { target_weight: targetWeight }),
        ...(activityLevel && { activity_level: activityLevel }),
      }
    };

    const { data, error } = await userService.updateProfile(userId, updates);

    if (error) return next(error);

    // If weight was updated, log it historically
    if (weight) {
      await userService.addWeightLog(userId, weight);
    }

    res.status(200).json({
      success: true,
      message: 'Health profile updated successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const completeOnboarding = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data, error } = await userService.updateProfile(userId, { onboarding_completed: true });

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Onboarding completed successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getAddresses = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data, error } = await userService.getAddresses(userId);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const addAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const addressData = req.body;
    const { data, error } = await userService.addAddress(userId, addressData);

    if (error) return next(error);

    res.status(201).json({
      success: true,
      message: 'Address added successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const updateAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const addressId = req.params.id;
    const updates = req.body;
    const { data, error } = await userService.updateAddress(userId, addressId, updates);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Address updated successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAddress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const addressId = req.params.id;
    const { error } = await userService.deleteAddress(userId, addressId);

    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Address deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getWeightLogs = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data, error } = await userService.getWeightLogs(userId);
    
    if (error) return next(error);

    res.status(200).json({
      success: true,
      message: 'Weight logs retrieved successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
};

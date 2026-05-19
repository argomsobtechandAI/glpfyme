import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { resolve } from 'path';

// Initialize Firebase Admin
let firebaseApp;

try {
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccountPath) {
    const serviceAccount = JSON.parse(
      readFileSync(resolve(serviceAccountPath), 'utf8')
    );

    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    console.log('✅ Firebase Admin Initialized');
  } else {
    console.warn('⚠️ FIREBASE_SERVICE_ACCOUNT_JSON not found in .env');
  }
} catch (error) {
  console.error('❌ Firebase Initialization Error:', error.message);
}

/**
 * Send a push notification to a specific device token
 * @param {string} fcmToken - The device FCM token
 * @param {object} payload - { title, body, data }
 */
export const sendPushNotification = async (fcmToken, { title, body, data = {} }) => {
  if (!firebaseApp) {
    console.warn('⚠️ Firebase not initialized, skipping push');
    return null;
  }

  if (!fcmToken) return null;

  const message = {
    notification: {
      title,
      body,
    },
    data,
    token: fcmToken,
    android: {
      priority: 'high',
      notification: {
        channelId: 'glpfyme_alerts',
        icon: 'stock_ticker_update',
        color: '#1b8b3b'
      }
    },
    apns: {
      payload: {
        aps: {
          badge: 1,
          sound: 'default'
        }
      }
    }
  };

  try {
    const response = await admin.messaging().send(message);
    console.log('Successfully sent push:', response);
    return response;
  } catch (error) {
    console.error('Error sending push:', error);
    return null;
  }
};

/**
 * Send push notification to multiple tokens
 */
export const sendMulticastNotification = async (tokens, { title, body, data = {} }) => {
  if (!firebaseApp || !tokens?.length) return null;

  const message = {
    notification: { title, body },
    data,
    tokens: tokens.filter(t => !!t),
  };

  try {
    const response = await admin.messaging().sendEachForMulticast(message);
    console.log('Multicast result:', response.successCount, 'successes');
    return response;
  } catch (error) {
    console.error('Multicast error:', error);
    return null;
  }
};

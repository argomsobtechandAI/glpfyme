import { AccessToken } from 'livekit-server-sdk';
import dotenv from 'dotenv';

dotenv.config();

const LIVEKIT_URL = process.env.LIVEKIT_URL || 'ws://localhost:7880';
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;

/**
 * Generates a LiveKit video session token for a participant.
 * If credentials are not configured or are placeholders, automatically falls back
 * to a simulated mock token for robust local developer testing.
 * 
 * @param {string} roomName - The unique ID/name of the video room.
 * @param {string} identity - The participant's identifier (user ID or name).
 * @param {Object} metadata - Optional user metadata to attach to the stream.
 * @returns {Promise<{token: string, url: string}>}
 */
export const generateLiveKitToken = async (roomName, identity, metadata = {}) => {
  const isPlaceholder = 
    !LIVEKIT_API_KEY || 
    !LIVEKIT_API_SECRET || 
    LIVEKIT_API_KEY.includes('your_') || 
    LIVEKIT_API_SECRET.includes('your_');

  if (isPlaceholder) {
    console.log(`⚠️ [LIVEKIT SERVICE]: Using simulated session token for identity: ${identity} in room: ${roomName}`);
    return {
      token: `mock_livekit_jwt_token_for_${identity}_in_room_${roomName}`,
      url: LIVEKIT_URL,
    };
  }

  try {
    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: identity,
      metadata: JSON.stringify(metadata),
    });

    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
    });

    return {
      token: await at.toJwt(),
      url: LIVEKIT_URL,
    };
  } catch (error) {
    console.error('❌ [LIVEKIT TOKEN GENERATION ERROR]:', error);
    throw new Error('Failed to generate LiveKit consultation room token');
  }
};

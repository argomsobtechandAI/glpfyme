/*
import { RtcTokenBuilder, RtcRole } from 'agora-token';
import dotenv from 'dotenv';

dotenv.config();

const APP_ID = process.env.AGORA_APP_ID;
const APP_CERTIFICATE = process.env.AGORA_APP_CERTIFICATE;

export const generateRtcToken = (channelName, uid, role = RtcRole.PUBLISHER) => {
  if (!APP_ID || !APP_CERTIFICATE) {
    throw new Error('Agora App ID and Certificate are required');
  }

  const expirationTimeInSeconds = 3600; // 1 hour
  const currentTimestamp = Math.floor(Date.now() / 1000);
  const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

  const token = RtcTokenBuilder.buildTokenWithUid(
    APP_ID,
    APP_CERTIFICATE,
    channelName,
    uid,
    role,
    privilegeExpiredTs
  );

  return token;
};
*/
export const generateRtcToken = () => {
  throw new Error('Agora service is currently disabled');
};

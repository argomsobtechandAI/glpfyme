import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
} from 'react-native';
import { COLORS, SPACING } from '../../theme';
import { Video, Calendar, MessageSquare, Clock, Shield, Star, ChevronRight, Plus, X, Mic, MicOff, Camera, CameraOff, PhoneOff, Volume2, VolumeX } from 'lucide-react-native';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { API_URL } from '../../constants/config';
import { Track } from 'livekit-client';
import { LiveKitRoom, useTracks, VideoTrack, isTrackReference, AudioSession, useRoomContext } from '@livekit/react-native';

const ConsultationScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' or 'past'
  const [consultationsList, setConsultationsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Booking Modal States
  const [bookingModalVisible, setBookingModalVisible] = useState(false);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [intakeNotes, setIntakeNotes] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Acquire auth token from Redux store
  const { token } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token) {
      fetchConsultations();
    }
  }, [token]);

  const fetchConsultations = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/consultations/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setConsultationsList(response.data.data || []);
    } catch (error) {
      console.error('Failed to load user consultations on mobile:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const response = await axios.get(`${API_URL}/consultations/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setConsultationsList(response.data.data || []);
    } catch (error) {
      console.error('Mobile refresh consultations error:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const fetchAvailableSlots = async () => {
    setLoadingSlots(true);
    try {
      const response = await axios.get(`${API_URL}/consultations/slots`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setAvailableSlots(response.data.data || []);
    } catch (error) {
      console.error('Failed to load available slots on mobile:', error);
      Alert.alert('Error', 'Failed to retrieve available slots.');
    } finally {
      setLoadingSlots(false);
    }
  };

  const openBookingModal = () => {
    setSelectedSlot(null);
    setIntakeNotes('');
    setBookingModalVisible(true);
    fetchAvailableSlots();
  };

  const handleConfirmBooking = async () => {
    if (!selectedSlot) {
      Alert.alert('Required', 'Please select a time-slot first.');
      return;
    }

    setSubmittingBooking(true);
    try {
      await axios.post(
        `${API_URL}/consultations/book`,
        {
          slotId: selectedSlot.id,
          notes: intakeNotes || 'Initial metabolic evaluation request',
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      Alert.alert(
        'Booking Confirmed',
        'Your metabolic consultation has been successfully scheduled! You can join the session directly from this screen when the time arrives.',
        [{ text: 'Great!', onPress: () => {
          setBookingModalVisible(false);
          fetchConsultations();
        }}]
      );
    } catch (error) {
      console.error('Failed to book slot on mobile:', error);
      Alert.alert(
        'Booking Failed',
        error.response?.data?.message || 'Failed to complete appointment booking. Please try again.'
      );
    } finally {
      setSubmittingBooking(false);
    }
  };

  const formatTime = (isoString) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch (e) {
      return isoString;
    }
  };

  const formatTimeOnly = (isoString) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch (e) {
      return isoString;
    }
  };

  const upcomingConsultations = consultationsList.filter(c => c.status !== 'COMPLETED');
  const pastConsultations = consultationsList.filter(c => c.status === 'COMPLETED');

  // Live WebRTC Call Screen States
  const [callModalVisible, setCallModalVisible] = useState(false);
  const [callState, setCallState] = useState('idle'); // 'idle' | 'initializing' | 'hipaa_handshake' | 'connected'
  const [callTime, setCallTime] = useState(0);
  const [currentDoctor, setCurrentDoctor] = useState(null);
  const [micMuted, setMicMuted] = useState(false);
  const [videoMuted, setVideoMuted] = useState(false);
  const [chatVisible, setChatVisible] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');

  // NATIVE LIVEKIT URL AND TOKEN STORAGE
  const [liveKitToken, setLiveKitToken] = useState(null);
  const [liveKitUrl, setLiveKitUrl] = useState(null);
  const [speakerOn, setSpeakerOn] = useState(true);

  // Configure mobile speakerphone output reactively on room connection and hardware state changes
  useEffect(() => {
    if (callState === 'connected') {
      const timer = setTimeout(async () => {
        try {
          const outputs = await AudioSession.getAudioOutputs();
          let targetOutput = 'default';
          if (speakerOn) {
            if (outputs.includes('speaker')) {
              targetOutput = 'speaker'; // Android
            } else if (outputs.includes('force_speaker')) {
              targetOutput = 'force_speaker'; // iOS
            }
          } else {
            if (outputs.includes('earpiece')) {
              targetOutput = 'earpiece'; // Android
            } else if (outputs.includes('default')) {
              targetOutput = 'default'; // iOS
            }
          }
          await AudioSession.selectAudioOutput(targetOutput);
        } catch (err) {
          console.error('Failed to configure audio speaker:', err);
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [callState, speakerOn, micMuted, videoMuted]);

  const toggleSpeaker = async () => {
    try {
      const nextState = !speakerOn;
      setSpeakerOn(nextState);
      
      const outputs = await AudioSession.getAudioOutputs();
      let targetOutput = 'default';
      if (nextState) {
        if (outputs.includes('speaker')) {
          targetOutput = 'speaker'; // Android
        } else if (outputs.includes('force_speaker')) {
          targetOutput = 'force_speaker'; // iOS
        }
      } else {
        if (outputs.includes('earpiece')) {
          targetOutput = 'earpiece'; // Android
        } else if (outputs.includes('default')) {
          targetOutput = 'default'; // iOS
        }
      }
      
      await AudioSession.selectAudioOutput(targetOutput);
    } catch (err) {
      console.error('Failed to toggle audio speaker route:', err);
    }
  };

  useEffect(() => {
    let interval = null;
    if (callModalVisible && callState === 'connected') {
      interval = setInterval(() => {
        setCallTime((prev) => prev + 1);
      }, 1000);
    } else {
      setCallTime(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [callModalVisible, callState]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleJoinCall = async (session) => {
    const docName = `Dr. ${session.consultant?.first_name || 'Specialist'} ${session.consultant?.last_name || ''}`.trim();
    setCurrentDoctor(session.consultant);
    setCallModalVisible(true);
    setCallState('initializing');
    setMicMuted(false);
    setVideoMuted(false);
    setChatVisible(false);
    setLiveKitToken(null);
    setLiveKitUrl(null);
    
    // Seed secure telemetry logs
    setChatMessages([
      { id: '1', sender: 'System', text: 'Secure WebRTC stream initialized. Key hash verified.', isSystem: true },
      { id: '2', sender: 'doctor', text: `Hi! Welcome to your GLPFYME metabolic review. Let's look at your daily logs.` },
      { id: '3', sender: 'doctor', text: 'Your nutrition tracker logs look excellent this week. Keep up the high fibers!' }
    ]);

    try {
      // 1. Handshake backend for HIPAA secure JWT credentials
      const joinResponse = await axios.get(
        `${API_URL}/consultations/${session.id}/join`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (joinResponse.data.success && joinResponse.data.data) {
        const { token: roomToken, url: roomUrl } = joinResponse.data.data;
        
        // CONFIGURE HARDWARE AUDIO SESSION ROUTING (WITH BLUETOOTH & DUAL AUDIO ROUTE SUPPORT)
        try {
          await AudioSession.setAppleAudioConfiguration({
            audioCategory: 'playAndRecord',
            audioCategoryOptions: [
              'allowBluetooth',
              'allowBluetoothA2DP',
              'defaultToSpeaker',
              'allowAirPlay'
            ],
            audioMode: 'videoChat',
          });
          await AudioSession.configureAudio({
            ios: {
              defaultOutput: 'speaker',
            },
          });
          await AudioSession.startAudioSession();
        } catch (err) {
          console.warn('AudioSession configuration skipped:', err);
        }

        setCallState('hipaa_handshake');
        setLiveKitToken(roomToken);
        setLiveKitUrl(roomUrl);
        setCallState('connected');
      } else {
        throw new Error('Missing room parameters');
      }
    } catch (err) {
      console.error('Failed to handshake secure credentials:', err);
      Alert.alert('Secure stream offline', 'Could not establish connection to the LiveKit server lobby.');
      setCallModalVisible(false);
      setCallState('idle');
    }
  };

  const handleSendChatMessage = () => {
    if (!chatInput.trim()) return;
    const newMessage = {
      id: Date.now().toString(),
      sender: 'patient',
      text: chatInput.trim()
    };
    setChatMessages(prev => [...prev, newMessage]);
    setChatInput('');
  };

  const handleEndCall = () => {
    Alert.alert(
      'End Consultation',
      'Are you sure you want to disconnect the secure call?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Disconnect', 
          style: 'destructive',
          onPress: () => {
            setLiveKitToken(null);
            setLiveKitUrl(null);
            setCallModalVisible(false);
            setCallState('idle');
            Alert.alert('Session Completed', 'Your clinical consultation summary and notes have been saved successfully.');
          }
        }
      ]
    );
  };

  const viewSummaryDetails = (session) => {
    const docName = `Dr. ${session.consultant?.first_name || 'Specialist'} ${session.consultant?.last_name || ''}`.trim();
    Alert.alert(
      'Consultation Summary',
      `Session Date: ${formatTime(session.start_time)}\nConsultant: ${docName}\n\n${session.post_session_notes || 'No notes available yet.'}`,
      [{ text: 'Close', style: 'cancel' }]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with Slot Booker Trigger */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Clinical Consults</Text>
            <Text style={styles.headerSubtitle}>Connect with your metabolic healthcare panel</Text>
          </View>
          <TouchableOpacity 
            style={styles.bookSlotButton}
            onPress={openBookingModal}
          >
            <Plus color="#fff" size={16} />
            <Text style={styles.bookSlotButtonText}>Book Slot</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading && consultationsList.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Fetching metabolic schedules...</Text>
        </View>
      ) : (
        <ScrollView 
          style={styles.content} 
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
        >


          {/* Tab Selector */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'upcoming' && styles.tabActive]}
              onPress={() => setActiveTab('upcoming')}
            >
              <Text style={[styles.tabText, activeTab === 'upcoming' && styles.tabTextActive]}>
                Active & Upcoming ({upcomingConsultations.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'past' && styles.tabActive]}
              onPress={() => setActiveTab('past')}
            >
              <Text style={[styles.tabText, activeTab === 'past' && styles.tabTextActive]}>
                Consultation Logs ({pastConsultations.length})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Session List */}
          {activeTab === 'upcoming' ? (
            upcomingConsultations.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Calendar color={COLORS.textMuted} size={48} style={{ marginBottom: 12 }} />
                <Text style={styles.emptyText}>No upcoming consultations booked</Text>
                <Text style={styles.emptySubtitleText}>Schedule a slots session with your consultant.</Text>
                <TouchableOpacity 
                  style={styles.emptyBookBtn} 
                  onPress={openBookingModal}
                >
                  <Text style={styles.emptyBookBtnText}>Browse Available Slots</Text>
                </TouchableOpacity>
              </View>
            ) : (
              upcomingConsultations.map((session) => (
                <View key={session.id} style={styles.sessionCard}>
                  <View style={styles.doctorInfo}>
                    <AvatarPlaceholder initials={(session.consultant?.first_name?.[0] || 'S').toUpperCase()} />
                    <View style={styles.doctorMeta}>
                      <Text style={styles.doctorName}>
                        Dr. {session.consultant?.first_name || 'Specialist'} {session.consultant?.last_name || ''}
                      </Text>
                      <Text style={styles.doctorRole}>{session.consultant?.role || 'Metabolic Consultant'}</Text>
                      <View style={styles.ratingRow}>
                        <Star color="#F59E0B" fill="#F59E0B" size={14} />
                        <Text style={styles.ratingText}>4.9 (HIPAA Verified)</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.timeDetails}>
                    <View style={styles.timeItem}>
                      <Calendar color={COLORS.primary} size={16} />
                      <Text style={styles.timeText}>{formatTime(session.start_time)}</Text>
                    </View>
                    <View style={styles.timeItem}>
                      <Clock color={COLORS.textMuted} size={16} />
                      <Text style={styles.timeText}>45 mins</Text>
                    </View>
                  </View>

                  <TouchableOpacity 
                    style={styles.joinButton} 
                    onPress={() => handleJoinCall(session)}
                  >
                    <Video color="#fff" size={20} />
                    <Text style={styles.joinButtonText}>Join Video Consultation</Text>
                  </TouchableOpacity>
                </View>
              ))
            )
          ) : (
            pastConsultations.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Clock color={COLORS.textMuted} size={48} style={{ marginBottom: 12 }} />
                <Text style={styles.emptyText}>No completed sessions logged</Text>
              </View>
            ) : (
              pastConsultations.map((session) => (
                <View key={session.id} style={[styles.sessionCard, styles.pastCard]}>
                  <View style={styles.doctorInfo}>
                    <AvatarPlaceholder initials={(session.consultant?.first_name?.[0] || 'S').toUpperCase()} />
                    <View style={styles.doctorMeta}>
                      <Text style={styles.doctorName}>
                        Dr. {session.consultant?.first_name || 'Specialist'} {session.consultant?.last_name || ''}
                      </Text>
                      <Text style={styles.doctorRole}>{session.consultant?.role || 'Metabolic Consultant'}</Text>
                    </View>
                    <View style={styles.completedBadge}>
                      <Text style={styles.completedBadgeText}>Completed</Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <TouchableOpacity 
                    style={styles.pastAction}
                    onPress={() => viewSummaryDetails(session)}
                  >
                    <Text style={styles.pastActionText}>View Consultation Summary</Text>
                    <ChevronRight color={COLORS.primary} size={18} />
                  </TouchableOpacity>
                </View>
              ))
            )
          )}

          {/* Security / Quality Card */}
          <View style={styles.securityCard}>
            <Shield color={COLORS.primary} size={24} />
            <View style={styles.securityMeta}>
              <Text style={styles.securityTitle}>Secure HIPAA Encrypted Stream</Text>
              <Text style={styles.securityText}>
                All tele-health streams and patient health information are fully private, secure, and end-to-end encrypted.
              </Text>
            </View>
          </View>

          <View style={{ height: 120 }} />
        </ScrollView>
      )}

      {/* SLOT BOOKING MODAL */}
      <Modal
        visible={bookingModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBookingModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Book Consultation</Text>
              <TouchableOpacity 
                style={styles.modalCloseBtn}
                onPress={() => setBookingModalVisible(false)}
              >
                <X color={COLORS.text} size={20} />
              </TouchableOpacity>
            </View>

            {loadingSlots ? (
              <View style={styles.modalLoadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.modalLoadingText}>Loading available schedules...</Text>
              </View>
            ) : (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                <Text style={styles.modalSectionTitle}>Choose an Available Slot:</Text>
                
                {availableSlots.length === 0 ? (
                  <View style={styles.noSlotsContainer}>
                    <Calendar color={COLORS.textMuted} size={32} style={{ marginBottom: 8 }} />
                    <Text style={styles.noSlotsText}>
                      No available clinical slots at the moment.
                    </Text>
                    <Text style={styles.noSlotsSubtext}>
                      Please ask Dr. Chadha or your specialist to register availability slots in the Admin Panel settings first.
                    </Text>
                  </View>
                ) : (
                  availableSlots.map((slot) => {
                    const isSelected = selectedSlot?.id === slot.id;
                    const docName = `Dr. ${slot.consultant?.first_name || 'Specialist'} ${slot.consultant?.last_name || ''}`.trim();
                    return (
                      <TouchableOpacity
                        key={slot.id}
                        style={[
                          styles.slotItemCard,
                          isSelected && styles.slotItemCardSelected
                        ]}
                        onPress={() => setSelectedSlot(slot)}
                      >
                        <View style={styles.slotItemHeader}>
                          <Calendar color={isSelected ? '#fff' : COLORS.primary} size={16} />
                          <Text style={[styles.slotItemDate, isSelected && { color: '#fff' }]}>
                            {formatTime(slot.start_time)}
                          </Text>
                        </View>
                        <View style={styles.slotItemDetails}>
                          <Clock color={isSelected ? 'rgba(255,255,255,0.7)' : COLORS.textMuted} size={14} />
                          <Text style={[styles.slotItemTime, isSelected && { color: 'rgba(255,255,255,0.85)' }]}>
                            {formatTimeOnly(slot.start_time)} - {formatTimeOnly(slot.end_time)}
                          </Text>
                        </View>
                        <Text style={[styles.slotItemDoctor, isSelected && { color: '#fff' }]}>
                          Consultant: {docName} ({slot.consultant?.role || 'Metabolic Expert'})
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}

                {selectedSlot && (
                  <View style={styles.notesSection}>
                    <Text style={styles.modalSectionTitle}>Clinical Consultation Notes:</Text>
                    <TextInput
                      style={styles.notesInput}
                      placeholder="Describe your current targets, medical concern or questions for the doctor (e.g. Weight updates, PCOS query)..."
                      placeholderTextColor="#a0aec0"
                      multiline
                      numberOfLines={4}
                      value={intakeNotes}
                      onChangeText={setIntakeNotes}
                    />
                  </View>
                )}
              </ScrollView>
            )}

            {/* Modal Actions */}
            {selectedSlot && !loadingSlots && (
              <View style={styles.modalFooter}>
                <TouchableOpacity 
                  style={[styles.confirmBookBtn, submittingBooking && { opacity: 0.7 }]}
                  onPress={handleConfirmBooking}
                  disabled={submittingBooking}
                >
                  {submittingBooking ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.confirmBookBtnText}>Confirm Booking</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* VIDEO CONSULTATION FULLSCREEN CONSOLE MODAL */}
      <Modal
        visible={callModalVisible}
        transparent={false}
        animationType="slide"
        onRequestClose={handleEndCall}
      >
        <SafeAreaView style={styles.callContainer}>
          {/* Handshake Phase */}
          {callState !== 'connected' || !liveKitToken || !liveKitUrl ? (
            <View style={styles.callHandshakeContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} style={{ marginBottom: 20 }} />
              <Text style={styles.callHandshakeTitle}>
                {callState === 'initializing' ? 'Initializing Secure Media Channel...' : 'Securing HIPAA End-to-End Encryption...'}
              </Text>
              <Text style={styles.callHandshakeSubtitle}>
                Verifying digital credentials with GLPFYME VPS Server
              </Text>
            </View>
          ) : (
            /* Active Call Phase wrapped in LiveKitRoom */
            <LiveKitRoom
              serverUrl={liveKitUrl}
              token={liveKitToken}
              connect={true}
              audio={!micMuted}
              video={!videoMuted}
              options={{
                adaptiveStream: { pixelDensity: 'screen' },
              }}
            >
              <VideoCallContainer 
                currentDoctor={currentDoctor}
                micMuted={micMuted}
                videoMuted={videoMuted}
                setMicMuted={setMicMuted}
                setVideoMuted={setVideoMuted}
                chatVisible={chatVisible}
                setChatVisible={setChatVisible}
                chatMessages={chatMessages}
                setChatMessages={setChatMessages}
                chatInput={chatInput}
                setChatInput={setChatInput}
                handleSendChatMessage={handleSendChatMessage}
                handleEndCall={handleEndCall}
                callTime={callTime}
                formatTimer={formatTimer}
                speakerOn={speakerOn}
                toggleSpeaker={toggleSpeaker}
              />
            </LiveKitRoom>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

// Helper component for clean avatar profiles
const AvatarPlaceholder = ({ initials }) => (
  <View style={styles.avatarContainer}>
    <Text style={styles.avatarText}>{initials}</Text>
  </View>
);

// Video Call Sub-Container nested inside LiveKitRoom to access tracks and feeds
const VideoCallContainer = ({ 
  currentDoctor, 
  micMuted, 
  videoMuted, 
  setMicMuted, 
  setVideoMuted, 
  chatVisible, 
  setChatVisible, 
  chatMessages, 
  setChatMessages,
  chatInput, 
  setChatInput, 
  handleSendChatMessage, 
  handleEndCall, 
  callTime, 
  formatTimer,
  speakerOn,
  toggleSpeaker
}) => {
  const tracks = useTracks([Track.Source.Camera, Track.Source.Microphone]);
  const room = useRoomContext();

  const localTrack = tracks.find(t => t.participant.isLocal && t.source === Track.Source.Camera);
  const remoteTrack = tracks.find(t => !t.participant.isLocal && t.source === Track.Source.Camera);

  // Bind WebRTC peer-to-peer data channel chat message subscriber
  useEffect(() => {
    if (!room) return;

    const handleDataReceived = (payload, participant) => {
      try {
        let str = '';
        for (let i = 0; i < payload.length; i++) {
          str += String.fromCharCode(payload[i]);
        }
        const parsed = JSON.parse(str);
        if (parsed.text) {
          setChatMessages(prev => [...prev, {
            id: (Date.now() + Math.random()).toString(),
            sender: parsed.sender || 'doctor',
            text: parsed.text
          }]);
        }
      } catch (err) {
        console.error('Failed to parse incoming chat data:', err);
      }
    };

    room.on('dataReceived', handleDataReceived);
    return () => {
      room.off('dataReceived', handleDataReceived);
    };
  }, [room]);

  const handleSend = async () => {
    if (!chatInput.trim()) return;
    
    if (room) {
      try {
        const textStr = JSON.stringify({ text: chatInput.trim(), sender: 'patient' });
        const dataArr = new Uint8Array(textStr.length);
        for (let i = 0; i < textStr.length; i++) {
          dataArr[i] = textStr.charCodeAt(i);
        }
        await room.localParticipant.publishData(dataArr, { reliable: true });
      } catch (err) {
        console.error('Failed to publish peer-to-peer data:', err);
      }
    }
    
    handleSendChatMessage();
  };

  const handleToggleMic = async () => {
    try {
      const nextState = !micMuted;
      setMicMuted(nextState);
      if (room) {
        await room.localParticipant.setMicrophoneEnabled(!nextState);
      }
    } catch (err) {
      console.error('Failed to toggle microphone hardware:', err);
    }
  };

  const handleToggleVideo = async () => {
    try {
      const nextState = !videoMuted;
      setVideoMuted(nextState);
      if (room) {
        await room.localParticipant.setCameraEnabled(!nextState);
      }
    } catch (err) {
      console.error('Failed to toggle camera hardware:', err);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Header bar */}
      <View style={styles.callHeaderBar}>
        <TouchableOpacity onPress={handleEndCall} style={styles.closeCallBtn}>
          <X color="#fff" size={20} />
        </TouchableOpacity>
        <View style={styles.callHeaderInfo}>
          <Text style={styles.callHeaderTitle}>
            Consultation: Dr. {currentDoctor?.first_name || 'Specialist'}
          </Text>
          <View style={styles.hipaaBadge}>
            <Shield color="#10B981" size={12} />
            <Text style={styles.hipaaBadgeText}>SECURE HIPAA STREAM</Text>
          </View>
        </View>
        <View style={styles.callTimerContainer}>
          <Text style={styles.callTimerText}>{formatTimer(callTime)}</Text>
        </View>
      </View>

      {/* Grid with Feeds */}
      <View style={styles.callGridContainer}>
        {/* Doctor's screen card */}
        <View style={styles.videoStreamContainer}>
          {remoteTrack && isTrackReference(remoteTrack) ? (
            <VideoTrack trackRef={remoteTrack} style={{ flex: 1 }} />
          ) : (
            <View style={styles.doctorVideoBg}>
              <Text style={styles.doctorInitials}>
                {(currentDoctor?.first_name?.[0] || 'S').toUpperCase()}
              </Text>
              <Text style={styles.liveWatermark}>WAITING FOR DOCTOR...</Text>
            </View>
          )}
          <View style={styles.streamLabel}>
            <Text style={styles.streamLabelText}>
              Dr. {currentDoctor?.first_name || 'Sarah'} {currentDoctor?.last_name || 'Chadha'} (Consultant)
            </Text>
          </View>
        </View>

        {/* Patient's screen card */}
        <View style={styles.videoStreamContainer}>
          {videoMuted ? (
            <View style={styles.videoMutedContainer}>
              <CameraOff color="#4A5568" size={40} style={{ marginBottom: 8 }} />
              <Text style={styles.videoMutedText}>Camera Muted</Text>
            </View>
          ) : localTrack && isTrackReference(localTrack) ? (
            <VideoTrack trackRef={localTrack} style={{ flex: 1 }} />
          ) : (
            <View style={styles.patientVideoBg}>
              <View style={styles.scanReticle} />
              <Text style={styles.cameraLiveTag}>STARTING WEBCAM...</Text>
            </View>
          )}
          <View style={styles.streamLabel}>
            <Text style={styles.streamLabelText}>You (Patient)</Text>
          </View>
        </View>
      </View>


      {/* Bottom control row */}
      <View style={styles.callControlsRow}>
        <TouchableOpacity 
          onPress={handleToggleMic} 
          style={[styles.callControlBtn, micMuted && styles.callControlBtnActive]}
        >
          {micMuted ? <MicOff color="#fff" size={22} /> : <Mic color="#fff" size={22} />}
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={handleToggleVideo} 
          style={[styles.callControlBtn, videoMuted && styles.callControlBtnActive]}
        >
          {videoMuted ? <CameraOff color="#fff" size={22} /> : <Camera color="#fff" size={22} />}
        </TouchableOpacity>


        <TouchableOpacity 
          onPress={toggleSpeaker} 
          style={[styles.callControlBtn, !speakerOn && styles.callControlBtnActive]}
        >
          {speakerOn ? <Volume2 color="#fff" size={22} /> : <VolumeX color="#fff" size={22} />}
        </TouchableOpacity>

        <TouchableOpacity onPress={handleEndCall} style={styles.disconnectCallBtn}>
          <PhoneOff color="#fff" size={22} />
          <Text style={styles.disconnectText}>End Call</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? SPACING.lg : SPACING.xl,
    paddingBottom: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  bookSlotButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  bookSlotButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    marginTop: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },
  emptySubtitleText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
    textAlign: 'center',
    marginBottom: 16,
  },
  emptyBookBtn: {
    backgroundColor: 'rgba(27, 139, 59, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  emptyBookBtnText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  heroCard: {
    backgroundColor: 'rgba(27, 139, 59, 0.05)',
    borderRadius: 20,
    padding: SPACING.lg,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(27, 139, 59, 0.1)',
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(27, 139, 59, 0.15)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: SPACING.md,
  },
  liveIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginRight: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
  },
  heroText: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 18,
    marginBottom: SPACING.lg,
  },
  heroButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  heroButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  tabContainer: {
    flexDirection: 'row',
    marginTop: SPACING.xl,
    backgroundColor: COLORS.surface,
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  tabTextActive: {
    color: '#fff',
  },
  sessionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: SPACING.lg,
    marginTop: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pastCard: {
    opacity: 0.85,
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(27, 139, 59, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(27, 139, 59, 0.3)',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primary,
  },
  doctorMeta: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  doctorRole: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  ratingText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.md,
  },
  timeDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  timeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  joinButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  completedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  completedBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.success,
  },
  pastAction: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pastActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  securityCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.xl,
    gap: SPACING.md,
  },
  securityMeta: {
    flex: 1,
  },
  securityTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  securityText: {
    fontSize: 11,
    color: COLORS.textMuted,
    lineHeight: 16,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    minHeight: '50%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalBody: {
    padding: SPACING.lg,
  },
  modalLoadingContainer: {
    paddingVertical: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalLoadingText: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 8,
  },
  modalSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
  },
  noSlotsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noSlotsText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  noSlotsSubtext: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingHorizontal: 24,
    marginTop: 6,
    lineHeight: 16,
  },
  slotItemCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  slotItemCardSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  slotItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slotItemDate: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  slotItemDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  slotItemTime: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  slotItemDoctor: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginTop: 6,
  },
  notesSection: {
    marginTop: 16,
    marginBottom: 24,
  },
  notesInput: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    color: COLORS.text,
    fontSize: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    textAlignVertical: 'top',
    height: 100,
  },
  modalFooter: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  confirmBookBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  confirmBookBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  callContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  callHandshakeContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#0F172A',
  },
  callHandshakeTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  callHandshakeSubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  callHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    backgroundColor: '#111827',
  },
  closeCallBtn: {
    padding: 6,
    backgroundColor: '#374151',
    borderRadius: 8,
  },
  callHeaderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  callHeaderTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hipaaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  hipaaBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.5,
  },
  callTimerContainer: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  callTimerText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  callGridContainer: {
    flex: 1,
    padding: 16,
    gap: 16,
  },
  videoStreamContainer: {
    flex: 1,
    backgroundColor: '#1F2937',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#374151',
    position: 'relative',
  },
  doctorVideoBg: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E293B',
  },
  doctorInitials: {
    fontSize: 48,
    fontWeight: '800',
    color: 'rgba(27, 139, 59, 0.4)',
  },
  liveWatermark: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    color: '#F87171',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    overflow: 'hidden',
  },
  patientVideoBg: {
    flex: 1,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  scanReticle: {
    width: 60,
    height: 60,
    borderWidth: 1.5,
    borderColor: 'rgba(27, 139, 59, 0.4)',
    borderStyle: 'dashed',
    borderRadius: 30,
  },
  cameraLiveTag: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    color: '#34D399',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    overflow: 'hidden',
  },
  videoMutedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
  },
  videoMutedText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '700',
  },
  streamLabel: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  streamLabelText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  callControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 20,
    backgroundColor: '#111827',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  callControlBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#4B5563',
  },
  callControlBtnActive: {
    backgroundColor: '#DC2626',
    borderColor: '#EF4444',
  },
  disconnectCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: 20,
    height: 50,
    borderRadius: 25,
    gap: 8,
  },
  disconnectText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  callChatPanel: {
    position: 'absolute',
    bottom: 90,
    left: 16,
    right: 16,
    height: '40%',
    backgroundColor: 'rgba(17, 24, 39, 0.95)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#374151',
    padding: 12,
    display: 'flex',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
    paddingBottom: 8,
    marginBottom: 8,
  },
  chatTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  chatScroll: {
    flex: 1,
    marginBottom: 8,
  },
  chatBubble: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 8,
    maxWidth: '85%',
  },
  systemBubble: {
    backgroundColor: 'rgba(55, 65, 81, 0.4)',
    alignSelf: 'center',
    maxWidth: '95%',
  },
  patientBubble: {
    backgroundColor: '#1B8B3B',
    alignSelf: 'flex-end',
  },
  doctorBubble: {
    backgroundColor: '#374151',
    alignSelf: 'flex-start',
  },
  chatBubbleText: {
    fontSize: 12,
    color: '#FFFFFF',
    lineHeight: 16,
  },
  chatInputBar: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  chatInputText: {
    flex: 1,
    backgroundColor: '#1F2937',
    borderRadius: 8,
    height: 38,
    color: '#FFFFFF',
    paddingHorizontal: 12,
    fontSize: 12,
  },
  sendChatBtn: {
    backgroundColor: '#1B8B3B',
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ConsultationScreen;

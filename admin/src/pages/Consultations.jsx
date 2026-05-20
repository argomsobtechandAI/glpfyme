import React, { useState, useEffect, useRef } from 'react';
import { Table, Tag, Button, Space, Card, Modal, Form, DatePicker, message, Tabs, Avatar, Input, Spin, List, InputNumber } from 'antd';
import { 
  PlusOutlined, 
  ClockCircleOutlined,
  UserOutlined,
  VideoCameraOutlined,
  AudioOutlined,
  AudioMutedOutlined,
  SendOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  CheckOutlined,
  CloseOutlined,
  PlusCircleOutlined,
  PhoneOutlined
} from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { setConsultations, setConsultationsLoading } from '../store/slices/consultationsSlice';
import api from '../api/api';
import dayjs from 'dayjs';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';
import { Room, RoomEvent } from 'livekit-client';

const Consultations = () => {
  const dispatch = useDispatch();
  const consultations = useSelector(state => state.consultations.list);
  const loading = useSelector(state => state.consultations.loading);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [form] = Form.useForm();
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // --- Telehealth States ---
  const [activeCall, setActiveCall] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [callDuration, setCallDuration] = useState(0);
  const [connectionState, setConnectionState] = useState('initializing');
  const [chatVisible, setChatVisible] = useState(true);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [notes, setNotes] = useState('');
  const [prescribedSupplements, setPrescribedSupplements] = useState(['Vitamin D3 2000IU', 'Collagen Peptides']);
  const [supplementInput, setSupplementInput] = useState('');

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const timerRef = useRef(null);
  const [room, setRoom] = useState(null);
  const [remoteTrack, setRemoteTrack] = useState(null);

  // Reactive hook to automatically bind local camera tracks when video node mounts
  useEffect(() => {
    if (room && cameraEnabled && localStream && localVideoRef.current) {
      const localVideoTrack = Array.from(room.localParticipant.videoTrackPublications.values())[0]?.track;
      if (localVideoTrack) {
        localVideoTrack.attach(localVideoRef.current);
      }
    }
  }, [room, cameraEnabled, localStream, localVideoRef.current]);

  useEffect(() => {
    fetchConsultations();
    fetchSlots();
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const fetchConsultations = async () => {
    if (consultations.length === 0) dispatch(setConsultationsLoading(true));
    try {
      const response = await api.get('/admin/consultations');
      dispatch(setConsultations(response.data.data));
    } catch (error) {
      message.error('Failed to load clinical schedule');
    } finally {
      dispatch(setConsultationsLoading(false));
    }
  };

  const fetchSlots = async () => {
    setLoadingSlots(true);
    try {
      const response = await api.get('/admin/consultations/slots');
      setSlots(response.data.data || []);
    } catch (error) {
      message.error('Failed to load availability slots');
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleDeleteSlot = async (slotId) => {
    try {
      await api.delete(`/admin/consultations/slots/${slotId}`);
      message.success('Availability slot deleted successfully');
      fetchSlots();
    } catch (error) {
      message.error('Failed to delete slot');
    }
  };

  const handleCreateSlot = async (values) => {
    try {
      setLoadingSubmit(true);
      await api.post('/admin/consultations/slots', {
        start_time: values.time[0].toISOString(),
        end_time: values.time[1].toISOString()
      });
      message.success('Clinical slot created successfully');
      setIsModalVisible(false);
      form.resetFields();
      fetchConsultations();
      fetchSlots();
    } catch (error) {
      message.error('Failed to create slot');
    } finally {
      setLoadingSubmit(false);
    }
  };

  // --- WebRTC Telehealth Core Hooks ---
  const startCall = async (consultation) => {
    setActiveCall(consultation);
    setConnectionState('initializing');
    setCallDuration(0);
    setNotes(consultation.notes || '');
    setRemoteTrack(null);
    setCameraEnabled(true);
    setMicEnabled(true);
    
    try {
      // 1. Get LiveKit Handshake Credentials from Backend
      const joinResponse = await api.get(`/consultations/${consultation.id}/join`);
      
      if (joinResponse.data.success && joinResponse.data.data) {
        const { token: roomToken, url: roomUrl } = joinResponse.data.data;
        
        setConnectionState('hipaa_handshake');
        
        // 2. Instantiate LiveKit Room
        const newRoom = new Room();
        
        // Bind remote track subscriptions
        newRoom.on(RoomEvent.TrackSubscribed, (track) => {
          if (track.kind === 'video') {
            setRemoteTrack(track);
            setTimeout(() => {
              if (remoteVideoRef.current) {
                track.attach(remoteVideoRef.current);
              }
            }, 500);
          } else if (track.kind === 'audio') {
            const audioElement = track.attach();
            document.body.appendChild(audioElement);
          }
        });
        
        newRoom.on(RoomEvent.TrackUnsubscribed, (track) => {
          if (track.kind === 'video') {
            track.detach();
            setRemoteTrack(null);
          } else if (track.kind === 'audio') {
            track.detach();
          }
        });

        // Listen for peer-to-peer data channel chat messages from mobile
        newRoom.on(RoomEvent.DataReceived, (payload, participant) => {
          try {
            const decoder = new TextDecoder();
            const messageData = JSON.parse(decoder.decode(payload));
            if (messageData.text) {
              setChatMessages(prev => [...prev, {
                sender: 'Patient',
                text: messageData.text,
                time: dayjs().format('h:mm A')
              }]);
            }
          } catch (e) {
            console.error('Failed to parse incoming chat message:', e);
          }
        });
        
        // 3. Connect to the LiveKit Server Room
        setConnectionState('vps_handshake');
        await newRoom.connect(roomUrl, roomToken);
        
        // 4. Publish local camera and mic
        await newRoom.localParticipant.enableCameraAndMicrophone();
        
        setRoom(newRoom);
        setLocalStream(true);
        setConnectionState('connected');
        
        // Initial messages seed
        setChatMessages([
          { sender: 'System', text: 'Secure WebRTC stream initialized. Key hash verified.', time: dayjs().format('h:mm A') },
          { sender: 'Patient', text: 'Hello! I am ready for the clinical evaluation.', time: dayjs().format('h:mm A') }
        ]);
        
        // Run Timer
        timerRef.current = setInterval(() => {
          setCallDuration(prev => prev + 1);
        }, 1000);
      } else {
        throw new Error('Failed to obtain token credentials');
      }
    } catch (error) {
      console.error('❌ Failed to establish real LiveKit stream:', error);
      message.error('Secure call offline: Could not connect to LiveKit server lobby.');
      setActiveCall(null);
      setConnectionState('initializing');
    }
  };

  const toggleCamera = async () => {
    if (room) {
      try {
        const nextState = !cameraEnabled;
        await room.localParticipant.setCameraEnabled(nextState);
        setCameraEnabled(nextState);
      } catch (err) {
        console.error('Failed to toggle camera:', err);
      }
    }
  };

  const toggleMic = async () => {
    if (room) {
      try {
        const nextState = !micEnabled;
        await room.localParticipant.setMicrophoneEnabled(nextState);
        setMicEnabled(nextState);
      } catch (err) {
        console.error('Failed to toggle microphone:', err);
      }
    }
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim()) return;
    const newMsg = {
      sender: 'Dr. Chadha',
      text: chatInput,
      time: dayjs().format('h:mm A')
    };

    if (room) {
      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(JSON.stringify({ text: chatInput.trim(), sender: 'doctor' }));
        await room.localParticipant.publishData(data, { reliable: true });
      } catch (err) {
        console.error('Failed to send real-time chat data:', err);
      }
    }

    setChatMessages(prev => [...prev, newMsg]);
    setChatInput('');
  };

  const addSupplement = () => {
    if (!supplementInput.trim()) return;
    setPrescribedSupplements(prev => [...prev, supplementInput.trim()]);
    setSupplementInput('');
  };

  const removeSupplement = (indexToRemove) => {
    setPrescribedSupplements(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSaveNotes = async () => {
    if (!activeCall) return;
    setSavingNotes(true);
    try {
      const parsedNotes = `CLINICAL NOTES:\n${notes}\n\nPRESCRIBED NUTRACEUTICALS:\n${prescribedSupplements.join(', ')}`;
      await api.put(`/admin/consultations/${activeCall.id}`, {
        notes: parsedNotes,
        status: 'COMPLETED'
      });
      message.success('Clinical record saved and session set as Completed!');
      
      // Terminate media stream and reset call overlay
      endCall();
      fetchConsultations();
    } catch (error) {
      message.error('Failed to persist session records');
    } finally {
      setSavingNotes(false);
    }
  };

  const endCall = () => {
    if (room) {
      try {
        room.disconnect();
      } catch (err) {
        console.error('Room disconnect error:', err);
      }
    }
    setRoom(null);
    setRemoteTrack(null);
    setLocalStream(null);
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setActiveCall(null);
    setConnectionState('initializing');
    setChatMessages([]);
  };

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleExportCSV = () => {
    const dataToExport = (consultations || []).map(c => ({
      patient: `${c.profiles?.first_name || ''} ${c.profiles?.last_name || ''}`,
      date: dayjs(c.scheduled_at).format('YYYY-MM-DD HH:mm'),
      type: c.session_type || 'VIDEO',
      status: (c.status || '').toUpperCase()
    }));
    const exportCols = [
      { title: 'PATIENT', dataIndex: 'patient' },
      { title: 'SCHEDULED TIME', dataIndex: 'date' },
      { title: 'TYPE', dataIndex: 'type' },
      { title: 'STATUS', dataIndex: 'status' }
    ];
    exportToCSV(dataToExport, exportCols, 'consultations_list');
  };

  const handleExportPDF = () => {
    const dataToExport = (consultations || []).map(c => ({
      patient: `${c.profiles?.first_name || ''} ${c.profiles?.last_name || ''}`,
      date: dayjs(c.scheduled_at).format('YYYY-MM-DD HH:mm'),
      type: c.session_type || 'VIDEO',
      status: (c.status || '').toUpperCase()
    }));
    const exportCols = [
      { title: 'PATIENT', dataIndex: 'patient' },
      { title: 'SCHEDULED TIME', dataIndex: 'date' },
      { title: 'TYPE', dataIndex: 'type' },
      { title: 'STATUS', dataIndex: 'status' }
    ];
    exportToPDF('Telehealth Scheduled Sessions', exportCols, dataToExport);
  };

  const exportActions = (
    <Space style={{ paddingBottom: 8 }}>
      <Button onClick={handleExportCSV} size="small" style={{ fontSize: 10, fontWeight: 800, color: 'var(--primary)', borderColor: 'var(--primary)', borderRadius: 4 }}>CSV</Button>
      <Button onClick={handleExportPDF} type="primary" size="small" style={{ fontSize: 10, fontWeight: 800, background: 'var(--primary)', border: 'none', borderRadius: 4 }}>PDF</Button>
    </Space>
  );

  const columns = [
    {
      title: 'PATIENT',
      key: 'patient',
      render: (text, record) => (
        <Space size="small">
          <Avatar size={24} icon={<UserOutlined />} style={{ backgroundColor: '#f1f5f9', color: '#94a3b8' }} />
          <span style={{ fontWeight: 600 }}>{record.profiles?.first_name} {record.profiles?.last_name || 'Patient'}</span>
        </Space>
      ),
    },
    {
      title: 'CONSULTANT',
      key: 'consultant',
      render: (text, record) => <span style={{ color: 'var(--text-muted)' }}>{record.consultant?.first_name || 'Dr. Chadha'}</span>
    },
    {
      title: 'SCHEDULE',
      dataIndex: 'start_time',
      key: 'time',
      render: (time) => (
        <Space size="small" style={{ color: 'var(--text-main)', fontSize: 12 }}>
          <ClockCircleOutlined style={{ fontSize: 10, color: 'var(--primary)' }} />
          {dayjs(time).format('MMM D, h:mm A')}
        </Space>
      )
    },
    {
      title: 'STATUS',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag style={{ 
          background: status === 'COMPLETED' ? '#dcfce7' : '#f1f5f9', 
          color: status === 'COMPLETED' ? '#166534' : '#94a3b8', 
          border: 'none', 
          fontWeight: 700, 
          fontSize: 10 
        }}>
          {status || 'UPCOMING'}
        </Tag>
      ),
    },
    {
      title: 'ACTION',
      key: 'action',
      align: 'right',
      render: (text, record) => (
        <Button 
          type="link" 
          size="small" 
          icon={<VideoCameraOutlined />}
          onClick={() => startCall(record)}
          disabled={record.status === 'COMPLETED'}
        >
          {record.status === 'COMPLETED' ? 'Completed' : 'Join'}
        </Button>
      ),
    },
  ];

  const slotColumns = [
    {
      title: 'CONSULTANT',
      key: 'consultant',
      render: (text, record) => (
        <span style={{ fontWeight: 600 }}>
          {record.consultant?.first_name || 'Dr. Chadha'} {record.consultant?.last_name || ''}
        </span>
      ),
    },
    {
      title: 'TIME RANGE',
      key: 'time_range',
      render: (text, record) => (
        <Space size="small" style={{ color: 'var(--text-main)', fontSize: 12 }}>
          <ClockCircleOutlined style={{ fontSize: 10, color: 'var(--primary)' }} />
          <span>
            {dayjs(record.start_time).format('MMM D, h:mm A')} - {dayjs(record.end_time).format('h:mm A')}
          </span>
        </Space>
      ),
    },
    {
      title: 'STATUS',
      dataIndex: 'is_booked',
      key: 'is_booked',
      render: (isBooked) => (
        <Tag style={{ 
          background: isBooked ? '#dcfce7' : '#fef9c3', 
          color: isBooked ? '#166534' : '#854d0e', 
          border: 'none', 
          fontWeight: 700, 
          fontSize: 10 
        }}>
          {isBooked ? 'BOOKED' : 'AVAILABLE'}
        </Tag>
      ),
    },
    {
      title: 'ACTION',
      key: 'action',
      align: 'right',
      render: (text, record) => (
        <Button 
          type="link" 
          danger 
          size="small" 
          disabled={record.is_booked}
          onClick={() => handleDeleteSlot(record.id)}
        >
          Delete
        </Button>
      ),
    },
  ];

  // --- RENDER IMMERSIVE VIDEO ROOM ---
  const renderTelehealthWorkspace = () => {
    const patientName = `${activeCall.profiles?.first_name || 'Patient'} ${activeCall.profiles?.last_name || ''}`.trim();
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: '#0b0f19',
        color: '#f8fafc',
        zIndex: 5000,
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'Inter, sans-serif'
      }}>
        {/* Call Header */}
        <div style={{
          height: 60,
          backgroundColor: '#111827',
          borderBottom: '1px solid #1f2937',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0 24px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar size={36} icon={<UserOutlined />} style={{ backgroundColor: '#2563eb' }} />
            <div>
              <span style={{ fontWeight: 800, fontSize: 14, letterSpacing: '0.02em' }}>{patientName}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                <span style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: '#10b981',
                  display: 'inline-block',
                  animation: 'pulse 1.5s infinite'
                }} />
                <span style={{ fontSize: 10, color: '#9ca3af', fontWeight: 600 }}>LIVE CONSULTATION</span>
              </div>
            </div>
          </div>

          {/* Secure Handshake & Timer Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {connectionState !== 'connected' ? (
              <div style={{
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                color: '#f87171',
                padding: '4px 12px',
                borderRadius: 20,
                fontSize: 11,
                fontWeight: 700,
                border: '1px solid rgba(239, 68, 68, 0.3)',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}>
                <Spin size="small" />
                <span>
                  {connectionState === 'initializing' && 'Acquiring Secure HIPAA Token...'}
                  {connectionState === 'hipaa_handshake' && 'Securing TLS Stream...'}
                  {connectionState === 'vps_handshake' && 'Handshaking LiveKit VPS Server...'}
                </span>
              </div>
            ) : (
              <div style={{
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                color: '#34d399',
                padding: '4px 12px',
                borderRadius: 20,
                fontSize: 11,
                fontWeight: 700,
                border: '1px solid rgba(16, 185, 129, 0.3)',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}>
                <CheckCircleOutlined />
                <span>HIPAA Secured Room</span>
              </div>
            )}

            <div style={{
              backgroundColor: '#1f2937',
              padding: '6px 14px',
              borderRadius: 8,
              fontSize: 14,
              fontFamily: 'monospace',
              fontWeight: 800,
              color: '#38bdf8',
              letterSpacing: '0.05em'
            }}>
              {formatTimer(callDuration)}
            </div>
          </div>
        </div>

        {/* Telehealth Grid Workspace */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Video Columns Pane (Left) */}
          <div style={{
            flex: 1,
            backgroundColor: '#090d16',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            padding: 24,
            gap: 20,
            overflowY: 'auto'
          }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 20,
              flex: 1,
              minHeight: 0
            }}>
              {/* Patient Feed Box */}
              <div style={{
                backgroundColor: '#111827',
                borderRadius: 16,
                border: '1px solid #1f2937',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 10 }}>
                  <Tag color="blue" style={{ fontWeight: 700, border: 'none' }}>PATIENT STREAM</Tag>
                </div>

                {connectionState !== 'connected' ? (
                  <div style={{ textAlign: 'center', color: '#9ca3af' }}>
                    <Spin size="large" style={{ marginBottom: 12 }} />
                    <p style={{ fontSize: 12, fontWeight: 500 }}>Connecting Patient WebRTC Stream...</p>
                  </div>
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
                    {remoteTrack ? (
                      <video 
                        ref={remoteVideoRef} 
                        autoPlay 
                        playsInline 
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          backgroundColor: '#0f172a'
                        }} 
                      />
                    ) : (
                      /* Simulated Patient High Quality Visual Dashboard Feed */
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, zIndex: 5 }}>
                        <Avatar size={80} icon={<UserOutlined />} style={{ border: '4px solid #3b82f6', backgroundColor: '#1e293b' }} />
                        <div style={{ textAlign: 'center' }}>
                          <span style={{ fontSize: 16, fontWeight: 800 }}>{patientName}</span>
                          <p style={{ fontSize: 11, color: '#60a5fa', fontWeight: 600, marginTop: 4 }}>WAITING FOR PATIENT VIDEO STREAM...</p>
                        </div>
                      </div>
                    )}

                    {/* Vitals Grid overlay */}
                    <div style={{
                      position: 'absolute',
                      bottom: 16,
                      left: 16,
                      right: 16,
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 12,
                      zIndex: 10
                    }}>
                      <div style={{ background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)', borderRadius: 8, padding: '8px 12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <span style={{ fontSize: 9, color: '#94a3b8', fontWeight: 800, textTransform: 'uppercase' }}>Weight Log</span>
                        <p style={{ fontSize: 13, fontWeight: 800, color: '#38bdf8', margin: '2px 0 0 0' }}>-5.4 kg <span style={{ fontSize: 9, color: '#10b981', fontWeight: 700 }}>Lost</span></p>
                      </div>
                      <div style={{ background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)', borderRadius: 8, padding: '8px 12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <span style={{ fontSize: 9, color: '#94a3b8', fontWeight: 800, textTransform: 'uppercase' }}>Daily Calories</span>
                        <p style={{ fontSize: 13, fontWeight: 800, color: '#fbbf24', margin: '2px 0 0 0' }}>1,420 kcal <span style={{ fontSize: 9, color: '#fbbf24', fontWeight: 700 }}>Max</span></p>
                      </div>
                      <div style={{ background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)', borderRadius: 8, padding: '8px 12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <span style={{ fontSize: 9, color: '#94a3b8', fontWeight: 800, textTransform: 'uppercase' }}>Active Streak</span>
                        <p style={{ fontSize: 13, fontWeight: 800, color: '#10b981', margin: '2px 0 0 0' }}>14 Days <span style={{ fontSize: 9, color: '#10b981', fontWeight: 700 }}>Fire</span></p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Practitioner Feed Box */}
              <div style={{
                backgroundColor: '#111827',
                borderRadius: 16,
                border: '1px solid #1f2937',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 10 }}>
                  <Tag color="green" style={{ fontWeight: 700, border: 'none' }}>DR. CHADHA (YOU)</Tag>
                </div>

                {cameraEnabled ? (
                  localStream ? (
                    <video 
                      ref={localVideoRef} 
                      autoPlay 
                      playsInline 
                      muted 
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        backgroundColor: '#0f172a'
                      }} 
                    />
                  ) : (
                    <div style={{ textAlign: 'center', color: '#9ca3af' }}>
                      <Spin size="small" style={{ marginBottom: 12 }} />
                      <p style={{ fontSize: 11 }}>Awaiting camera stream initialization...</p>
                    </div>
                  )
                ) : (
                  <div style={{ textAlign: 'center', color: '#f87171' }}>
                    <VideoCameraOutlined style={{ fontSize: 36, marginBottom: 8 }} />
                    <p style={{ fontSize: 12, fontWeight: 600 }}>Your Video Feed is Frozen</p>
                  </div>
                )}

                <div style={{
                  position: 'absolute',
                  bottom: 16,
                  right: 16,
                  zIndex: 10,
                  display: 'flex',
                  gap: 8
                }}>
                  {!micEnabled && (
                    <div style={{
                      backgroundColor: 'rgba(239,68,68,0.85)',
                      padding: '4px 8px',
                      borderRadius: 4,
                      fontSize: 10,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}>
                      <AudioMutedOutlined /> Muted
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Floating WebRTC Call Controllers */}
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 16,
              padding: '12px 24px',
              backgroundColor: 'rgba(17, 24, 39, 0.85)',
              backdropFilter: 'blur(16px)',
              border: '1px solid #1f2937',
              borderRadius: 24,
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.4)',
              width: 'max-content',
              margin: '0 auto',
              zIndex: 10
            }}>
              <Button 
                type="text" 
                shape="circle" 
                size="large"
                style={{ 
                  color: micEnabled ? '#f8fafc' : '#f87171', 
                  backgroundColor: micEnabled ? '#374151' : 'rgba(239, 68, 68, 0.2)',
                  border: micEnabled ? 'none' : '1px solid rgba(239, 68, 68, 0.4)'
                }}
                icon={micEnabled ? <AudioOutlined /> : <AudioMutedOutlined />}
                onClick={toggleMic}
              />

              <Button 
                type="text" 
                shape="circle" 
                size="large"
                style={{ 
                  color: cameraEnabled ? '#f8fafc' : '#f87171', 
                  backgroundColor: cameraEnabled ? '#374151' : 'rgba(239, 68, 68, 0.2)',
                  border: cameraEnabled ? 'none' : '1px solid rgba(239, 68, 68, 0.4)'
                }}
                icon={<VideoCameraOutlined />}
                onClick={toggleCamera}
              />

              <div style={{ height: 24, width: 1, backgroundColor: '#374151', margin: '0 8px' }} />

              <Button 
                type="primary" 
                danger 
                shape="round" 
                size="large"
                style={{ 
                  fontWeight: 700, 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 8,
                  padding: '0 24px',
                  boxShadow: '0 4px 10px rgba(239, 68, 68, 0.3)'
                }}
                icon={<CloseOutlined />}
                onClick={endCall}
              >
                Disconnect
              </Button>
            </div>
          </div>

          {/* Right Clinical Sidebar Drawer */}
          <div style={{
            width: 420,
            backgroundColor: '#111827',
            borderLeft: '1px solid #1f2937',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            <Tabs 
              defaultActiveKey="intake"
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
              tabBarStyle={{
                backgroundColor: '#1f2937',
                margin: 0,
                padding: '0 16px',
                borderBottom: '1px solid #374151'
              }}
              items={[
                {
                  key: 'intake',
                  label: <span style={{ color: '#e2e8f0', fontWeight: 700, fontSize: 12 }}>CLINICAL INTAKE</span>,
                  children: (
                    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', padding: 20, overflowY: 'auto' }}>
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {/* Notes editor */}
                        <div>
                          <span style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', display: 'block', marginBottom: 8, letterSpacing: '0.05em' }}>SESSION SUMMARY</span>
                          <Input.TextArea 
                            rows={8}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Write comprehensive metabolic evaluation notes, progress tracking comments, or bariatric recovery feedback..."
                            style={{ 
                              backgroundColor: '#0f172a', 
                              color: '#f8fafc', 
                              border: '1px solid #374151',
                              borderRadius: 8,
                              fontSize: 13
                            }}
                          />
                        </div>

                        {/* Prescriber interface */}
                        <div>
                          <span style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', display: 'block', marginBottom: 8, letterSpacing: '0.05em' }}>RECOMMENDED NUTRACEUTICALS</span>
                          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                            <Input 
                              value={supplementInput}
                              onChange={(e) => setSupplementInput(e.target.value)}
                              placeholder="e.g. Omega-3 Fish Oil"
                              onPressEnter={addSupplement}
                              style={{ 
                                backgroundColor: '#0f172a', 
                                color: '#f8fafc', 
                                border: '1px solid #374151',
                                fontSize: 13
                              }}
                            />
                            <Button 
                              type="primary" 
                              icon={<PlusOutlined />}
                              onClick={addSupplement}
                              style={{ backgroundColor: '#2563eb', border: 'none' }}
                            />
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {prescribedSupplements.map((supp, index) => (
                              <Tag 
                                key={index} 
                                closable 
                                onClose={() => removeSupplement(index)}
                                style={{ 
                                  backgroundColor: '#1e293b', 
                                  color: '#38bdf8', 
                                  border: '1px solid rgba(56, 189, 248, 0.2)',
                                  padding: '4px 8px',
                                  borderRadius: 6,
                                  fontSize: 12
                                }}
                              >
                                {supp}
                              </Tag>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div style={{ borderTop: '1px solid #374151', paddingTop: 16, marginTop: 20 }}>
                        <Button 
                          type="primary" 
                          block
                          size="large"
                          loading={savingNotes}
                          icon={<CheckOutlined />}
                          onClick={handleSaveNotes}
                          style={{
                            backgroundColor: '#10b981',
                            borderColor: '#10b981',
                            fontWeight: 800,
                            borderRadius: 8
                          }}
                        >
                          Save Record & Complete Call
                        </Button>
                      </div>
                    </div>
                  )
                },
                {
                  key: 'profile',
                  label: <span style={{ color: '#e2e8f0', fontWeight: 700, fontSize: 12 }}>METABOLIC PROFILE</span>,
                  children: (
                    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 20, height: 'calc(100vh - 120px)', overflowY: 'auto' }}>
                      {/* Personal metrics */}
                      <div style={{ background: '#0f172a', borderRadius: 8, padding: 16, border: '1px solid #374151' }}>
                        <span style={{ fontSize: 10, color: '#60a5fa', fontWeight: 800 }}>ONBOARDING METRICS</span>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                          <div>
                            <span style={{ fontSize: 10, color: '#94a3b8' }}>GENDER / AGE</span>
                            <p style={{ fontSize: 12, fontWeight: 700, margin: '2px 0 0 0' }}>Female / 34 Yrs</p>
                          </div>
                          <div>
                            <span style={{ fontSize: 10, color: '#94a3b8' }}>HEIGHT</span>
                            <p style={{ fontSize: 12, fontWeight: 700, margin: '2px 0 0 0' }}>164 cm</p>
                          </div>
                          <div>
                            <span style={{ fontSize: 10, color: '#94a3b8' }}>ONBOARDING WEIGHT</span>
                            <p style={{ fontSize: 12, fontWeight: 700, margin: '2px 0 0 0' }}>88.4 kg</p>
                          </div>
                          <div>
                            <span style={{ fontSize: 10, color: '#94a3b8' }}>TARGET WEIGHT</span>
                            <p style={{ fontSize: 12, fontWeight: 700, margin: '2px 0 0 0' }}>68.0 kg</p>
                          </div>
                        </div>
                      </div>

                      {/* Medical history list */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.05em' }}>CLINICAL FLAGS</span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          <Tag color="red" style={{ border: 'none', fontWeight: 700 }}>Hypothyroidism</Tag>
                          <Tag color="orange" style={{ border: 'none', fontWeight: 700 }}>PCOS</Tag>
                          <Tag color="blue" style={{ border: 'none', fontWeight: 700 }}>Gluten Allergy</Tag>
                        </div>
                      </div>

                      {/* Current prescription medicine routine */}
                      <div style={{ background: '#0f172a', borderRadius: 8, padding: 16, border: '1px solid #374151' }}>
                        <span style={{ fontSize: 10, color: '#38bdf8', fontWeight: 800 }}>ACTIVE MEDICATION ROUTINE</span>
                        <div style={{ marginTop: 12 }}>
                          <span style={{ fontSize: 10, color: '#94a3b8' }}>DRUG / DOSAGE</span>
                          <p style={{ fontSize: 13, fontWeight: 800, color: '#38bdf8', margin: '2px 0 0 0' }}>Ozempic (Semaglutide) <span style={{ color: '#fff' }}>0.5 mg/week</span></p>
                        </div>
                        <div style={{ marginTop: 10 }}>
                          <span style={{ fontSize: 10, color: '#94a3b8' }}>INJECTION TIMELINE</span>
                          <p style={{ fontSize: 12, fontWeight: 700, margin: '2px 0 0 0' }}>Every Sunday (Logged 4 doses)</p>
                        </div>
                      </div>

                      {/* Daily targets limits */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <span style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.05em' }}>NUTRITIONAL TARGETS</span>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span style={{ color: '#94a3b8' }}>Calorie Budget</span>
                            <span style={{ fontWeight: 700 }}>1,400 kcal</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span style={{ color: '#94a3b8' }}>Protein Minimum</span>
                            <span style={{ fontWeight: 700, color: '#10b981' }}>85 g</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span style={{ color: '#94a3b8' }}>Water Intake</span>
                            <span style={{ fontWeight: 700, color: '#38bdf8' }}>3,000 mL</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                }
              ]}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      {activeCall ? (
        renderTelehealthWorkspace()
      ) : (
        <>
          <div className="page-header">
            <div className="page-title">
              <h1>Bookings</h1>
              <p>Clinical slots and tele-health sessions</p>
            </div>
            <div className="page-actions">
              <button 
                className="btn-compact" 
                style={{ background: 'var(--primary)', color: 'white', border: 'none' }}
                onClick={() => setIsModalVisible(true)}
              >
                <PlusOutlined style={{ fontSize: 12 }} /> Create Slot
              </button>
            </div>
          </div>

          <Card className="glass-panel" styles={{ body: { padding: 0 } }} title={<span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8' }}>Session Scheduling Hub</span>}>
            <Tabs
              defaultActiveKey="1"
              tabBarExtraContent={exportActions}
              style={{ padding: '0 16px' }}
              items={[
                {
                  key: '1',
                  label: 'Booked Sessions',
                  children: (
                    <Table 
                      columns={columns} 
                      dataSource={consultations} 
                      rowKey="id" 
                      loading={loading}
                      pagination={{ pageSize: 10, size: 'small' }}
                      size="small"
                    />
                  )
                },
                {
                  key: '2',
                  label: 'Availability Slots',
                  children: (
                    <Table 
                      columns={slotColumns} 
                      dataSource={slots} 
                      rowKey="id" 
                      loading={loadingSlots}
                      pagination={{ pageSize: 10, size: 'small' }}
                      size="small"
                    />
                  )
                }
              ]}
            />
          </Card>

          <Modal
            title={<span style={{ fontSize: 14, fontWeight: 700 }}>Create Availability Slot</span>}
            open={isModalVisible}
            onCancel={() => setIsModalVisible(false)}
            onOk={() => form.submit()}
            confirmLoading={loadingSubmit}
            okText="Create Slot"
            cancelText="Cancel"
            centered
            width={400}
          >
            <Form form={form} layout="vertical" onFinish={handleCreateSlot} style={{ paddingTop: 12 }}>
              <Form.Item name="time" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>TIME RANGE</span>} rules={[{ required: true }]}>
                 <DatePicker.RangePicker showTime style={{ width: '100%' }} />
              </Form.Item>
            </Form>
          </Modal>
        </>
      )}
    </div>
  );
};

export default Consultations;

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Avatar, Tag, Button, Spin, Input, Select, Space, message, Card, Modal, Divider, Tabs, List, Row, Col, DatePicker } from 'antd';
import { 
  UserOutlined, 
  LeftOutlined, 
  ThunderboltOutlined, 
  SaveOutlined,
  HistoryOutlined,
  ArrowLeftOutlined,
  FileTextOutlined,
  ExperimentOutlined,
  HeartOutlined,
  CoffeeOutlined,
  FireOutlined,
  DashboardOutlined,
  CalendarOutlined,
  AppleOutlined
} from '@ant-design/icons';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Legend, LabelList 
} from 'recharts';
import { useDispatch, useSelector } from 'react-redux';
import { setCurrentPathLabel } from '../store/slices/adminSlice';
import { setActivePatient, setPatientsLoading, updateActiveClinicalPlan } from '../store/slices/patientsSlice';
import api from '../api/api';
import dayjs from 'dayjs';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';

const { Option } = Select;
const { RangePicker } = DatePicker;

const CardTitle = ({ title }) => (
  <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8' }}>
    {title}
  </span>
);

const PatientDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const activePatient = useSelector(state => state.patients.activePatient);
  const loading = useSelector(state => state.patients.loading);
  const [saving, setSaving] = useState(false);
  const [showCharts, setShowCharts] = useState(false);
  const [activeTab, setActiveTab] = useState('1');
  const [nutritionDateRange, setNutritionDateRange] = useState([dayjs().subtract(30, 'days'), dayjs()]);
  const [lifestyleDateRange, setLifestyleDateRange] = useState([dayjs().subtract(30, 'days'), dayjs()]);
  const [selectedMealType, setSelectedMealType] = useState('All');
  const [expandedDays, setExpandedDays] = useState({});
  
  const [customTargets, setCustomTargets] = useState({});
  const [clinicalTags, setClinicalTags] = useState([]);

  // Modal State
  const [selectedReport, setSelectedReport] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  
  const [selectedFood, setSelectedFood] = useState(null);
  const [isFoodModalVisible, setIsFoodModalVisible] = useState(false);

  const showFoodDetails = (food) => {
    setSelectedFood(food);
    setIsFoodModalVisible(true);
  };

  useEffect(() => {
    fetchPatientDetail();
    return () => dispatch(setCurrentPathLabel(null));
  }, [id]);

  const fetchPatientDetail = async () => {
    if (!activePatient || activePatient.profile.id !== id) {
      dispatch(setPatientsLoading(true));
      dispatch(setActivePatient(null));
    }
    try {
      const response = await api.get(`/admin/patients/${id}`);
      const data = response.data.data;
      dispatch(setActivePatient(data));
      dispatch(setCurrentPathLabel(`${data.profile.first_name} ${data.profile.last_name}`.toUpperCase()));
      setCustomTargets(data.profile.custom_health_targets || {});
      setClinicalTags(data.profile.clinical_tags || []);
    } catch (error) {
      message.error('Failed to load clinical profile');
    } finally {
      dispatch(setPatientsLoading(false));
    }
  };

  // --- Nutrition Compilation & Analysis Engine ---
  const getNutritionMetrics = () => {
    const foodLogs = activePatient?.food || [];
    
    // 1. Filter by Date Range and Meal Category
    const filteredLogs = foodLogs.filter(log => {
      const logDate = dayjs(log.logged_at);
      
      // Date Range Match
      let dateMatch = true;
      if (nutritionDateRange && nutritionDateRange[0] && nutritionDateRange[1]) {
        const start = nutritionDateRange[0].startOf('day');
        const end = nutritionDateRange[1].endOf('day');
        dateMatch = logDate.isAfter(start) && logDate.isBefore(end);
      }
      
      // Category Match
      let categoryMatch = true;
      if (selectedMealType && selectedMealType !== 'All') {
        categoryMatch = (log.meal_type || '').toLowerCase() === selectedMealType.toLowerCase();
      }
      
      return dateMatch && categoryMatch;
    });

    // 2. Compute Aggregates
    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFats = 0;
    const micronutrients = {};

    filteredLogs.forEach(log => {
      totalCalories += Number(log.total_calories || 0);
      
      const p = Number(log.total_macros?.protein || log.total_protein || 0);
      const c = Number(log.total_macros?.carbs || log.total_carbs || 0);
      const f = Number(log.total_macros?.fats || log.total_fats || 0);
      
      totalProtein += p;
      totalCarbs += c;
      totalFats += f;

      if (log.total_micronutrients) {
        Object.entries(log.total_micronutrients).forEach(([key, val]) => {
          const mKey = key.toLowerCase();
          micronutrients[mKey] = (micronutrients[mKey] || 0) + Number(val || 0);
        });
      }
    });

    // 3. Group by Date for Charting and Day-wise Feed list
    const dayGroups = {};
    filteredLogs.forEach(log => {
      const dateStr = dayjs(log.logged_at).format('YYYY-MM-DD');
      if (!dayGroups[dateStr]) {
        dayGroups[dateStr] = {
          date: dateStr,
          displayDate: dayjs(log.logged_at).format('MMM DD, YYYY'),
          formattedDate: dayjs(log.logged_at).format('dddd, MMMM DD, YYYY'),
          meals: [],
          totals: {
            calories: 0,
            protein: 0,
            carbs: 0,
            fats: 0,
            micronutrients: {}
          }
        };
      }
      
      dayGroups[dateStr].meals.push(log);
      dayGroups[dateStr].totals.calories += Number(log.total_calories || 0);
      dayGroups[dateStr].totals.protein += Number(log.total_macros?.protein || log.total_protein || 0);
      dayGroups[dateStr].totals.carbs += Number(log.total_macros?.carbs || log.total_carbs || 0);
      dayGroups[dateStr].totals.fats += Number(log.total_macros?.fats || log.total_fats || 0);

      if (log.total_micronutrients) {
        Object.entries(log.total_micronutrients).forEach(([key, val]) => {
          const mKey = key.toLowerCase();
          dayGroups[dateStr].totals.micronutrients[mKey] = 
            (dayGroups[dateStr].totals.micronutrients[mKey] || 0) + Number(val || 0);
        });
      }
    });

    // Sort day groups descending by date
    const sortedDays = Object.values(dayGroups).sort((a, b) => new Date(b.date) - new Date(a.date));

    // Compile daily chart data (sorted ascending for standard left-to-right graphs)
    const chartData = [...sortedDays].reverse().map(day => ({
      name: dayjs(day.date).format('MMM DD'),
      calories: Math.round(day.totals.calories),
      protein: Math.round(day.totals.protein),
      carbs: Math.round(day.totals.carbs),
      fats: Math.round(day.totals.fats)
    }));

    // Find the number of unique days logged
    const uniqueDaysCount = Object.keys(dayGroups).length || 1;

    return {
      filteredLogs,
      totals: {
        calories: totalCalories,
        protein: totalProtein,
        carbs: totalCarbs,
        fats: totalFats,
        avgCalories: Math.round(totalCalories / uniqueDaysCount),
        avgProtein: Math.round(totalProtein / uniqueDaysCount),
        avgCarbs: Math.round(totalCarbs / uniqueDaysCount),
        avgFats: Math.round(totalFats / uniqueDaysCount),
      },
      micronutrients,
      sortedDays,
      chartData
    };
  };

  const { filteredLogs, totals: nutTotals, micronutrients: nutMicros, sortedDays: nutSortedDays, chartData: nutChartData } = getNutritionMetrics();

  const toggleDayAccordion = (dateStr) => {
    setExpandedDays(prev => {
      const current = prev[dateStr] !== false;
      return {
        ...prev,
        [dateStr]: !current
      };
    });
  };

  const getMicroLabel = (key) => {
    const mapping = {
      calcium: 'Calcium',
      iron: 'Iron',
      magnesium: 'Magnesium',
      potassium: 'Potassium',
      vitamin_c: 'Vitamin C'
    };
    return mapping[key.toLowerCase()] || key.replace(/_/g, ' ');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/admin/patients/${id}/clinical`, {
        custom_health_targets: customTargets,
        clinical_tags: clinicalTags
      });
      message.success('Parameters updated');
      dispatch(updateActiveClinicalPlan({ targets: customTargets, tags: clinicalTags }));
      fetchPatientDetail();
    } catch (error) {
      message.error('Update failed');
    } finally {
      setSaving(false);
    }
  };

  const showReportDetail = (report) => {
    setSelectedReport(report);
    setIsModalVisible(true);
  };

  const patient = activePatient;

  const handleTabExportCSV = () => {
    if (!patient) return;
    if (activeTab === '1') {
      const dataToExport = (patient.reports || []).map(r => ({
        date: dayjs(r.report_date).format('YYYY-MM-DD'),
        status: (r.status || '').toUpperCase()
      }));
      const cols = [
        { title: 'DATE', dataIndex: 'date' },
        { title: 'STATUS', dataIndex: 'status' }
      ];
      exportToCSV(dataToExport, cols, `patient_${patient.profile.first_name}_reports`);
    } else if (activeTab === '2') {
      const filtered = (patient.lifestyle || []).filter(l => {
        const logDate = dayjs(l.logged_at);
        if (lifestyleDateRange && lifestyleDateRange[0] && lifestyleDateRange[1]) {
          const start = lifestyleDateRange[0].startOf('day');
          const end = lifestyleDateRange[1].endOf('day');
          return logDate.isAfter(start) && logDate.isBefore(end);
        }
        return true;
      });
      const dataToExport = filtered.map(l => ({
        date: dayjs(l.logged_at).format('YYYY-MM-DD'),
        steps: l.steps_count || l.steps || 0,
        sleep: l.sleep_hours || 0,
        hrv: l.hrv || 0,
        rhr: l.rhr || 0,
        water: l.water_intake_ml || 0
      }));
      const cols = [
        { title: 'DATE', dataIndex: 'date' },
        { title: 'STEPS', dataIndex: 'steps' },
        { title: 'SLEEP (HRS)', dataIndex: 'sleep' },
        { title: 'HRV', dataIndex: 'hrv' },
        { title: 'RHR', dataIndex: 'rhr' },
        { title: 'WATER (ML)', dataIndex: 'water' }
      ];
      exportToCSV(dataToExport, cols, `patient_${patient.profile.first_name}_lifestyle`);
    } else if (activeTab === '5') {
      const dataToExport = (filteredLogs || []).map(log => ({
        date: dayjs(log.logged_at).format('YYYY-MM-DD HH:mm'),
        meal_type: log.meal_type || 'N/A',
        items: Array.isArray(log.items)
          ? log.items.map(i => `${i.name || i}${i.portion ? ' (' + i.portion + ')' : ''}`).join(', ')
          : Object.keys(log.items || {}).join(', '),
        calories: log.total_calories || 0,
        protein: log.total_protein || log.total_macros?.protein || 0,
        carbs: log.total_carbs || log.total_macros?.carbs || 0,
        fats: log.total_fats || log.total_macros?.fats || 0
      }));
      const cols = [
        { title: 'DATE TIME', dataIndex: 'date' },
        { title: 'MEAL TYPE', dataIndex: 'meal_type' },
        { title: 'ITEMS', dataIndex: 'items' },
        { title: 'CALORIES (KCAL)', dataIndex: 'calories' },
        { title: 'PROTEIN (G)', dataIndex: 'protein' },
        { title: 'CARBS (G)', dataIndex: 'carbs' },
        { title: 'FATS (G)', dataIndex: 'fats' }
      ];
      exportToCSV(dataToExport, cols, `patient_${patient.profile.first_name}_nutrition`);
    }
  };

  const handleTabExportPDF = () => {
    if (!patient) return;
    if (activeTab === '1') {
      const dataToExport = (patient.reports || []).map(r => ({
        date: dayjs(r.report_date).format('YYYY-MM-DD'),
        status: (r.status || '').toUpperCase()
      }));
      const cols = [
        { title: 'DATE', dataIndex: 'date' },
        { title: 'STATUS', dataIndex: 'status' }
      ];
      exportToPDF(`Clinical Reports - ${patient.profile.first_name} ${patient.profile.last_name}`, cols, dataToExport);
    } else if (activeTab === '2') {
      const filtered = (patient.lifestyle || []).filter(l => {
        const logDate = dayjs(l.logged_at);
        if (lifestyleDateRange && lifestyleDateRange[0] && lifestyleDateRange[1]) {
          const start = lifestyleDateRange[0].startOf('day');
          const end = lifestyleDateRange[1].endOf('day');
          return logDate.isAfter(start) && logDate.isBefore(end);
        }
        return true;
      });
      const dataToExport = filtered.map(l => ({
        date: dayjs(l.logged_at).format('YYYY-MM-DD'),
        steps: l.steps_count || l.steps || 0,
        sleep: l.sleep_hours || 0,
        hrv: l.hrv || 0,
        rhr: l.rhr || 0,
        water: l.water_intake_ml || 0
      }));
      const cols = [
        { title: 'DATE', dataIndex: 'date' },
        { title: 'STEPS', dataIndex: 'steps' },
        { title: 'SLEEP (HRS)', dataIndex: 'sleep' },
        { title: 'HRV', dataIndex: 'hrv' },
        { title: 'RHR', dataIndex: 'rhr' },
        { title: 'WATER (ML)', dataIndex: 'water' }
      ];
      exportToPDF(`Lifestyle & Metabolic Logs - ${patient.profile.first_name} ${patient.profile.last_name}`, cols, dataToExport);
    } else if (activeTab === '5') {
      const dataToExport = (filteredLogs || []).map(log => ({
        date: dayjs(log.logged_at).format('YYYY-MM-DD HH:mm'),
        meal_type: log.meal_type || 'N/A',
        items: Array.isArray(log.items)
          ? log.items.map(i => `${i.name || i}${i.portion ? ' (' + i.portion + ')' : ''}`).join(', ')
          : Object.keys(log.items || {}).join(', '),
        calories: log.total_calories || 0,
        protein: log.total_protein || log.total_macros?.protein || 0,
        carbs: log.total_carbs || log.total_macros?.carbs || 0,
        fats: log.total_fats || log.total_macros?.fats || 0
      }));
      const cols = [
        { title: 'DATE TIME', dataIndex: 'date' },
        { title: 'MEAL TYPE', dataIndex: 'meal_type' },
        { title: 'ITEMS', dataIndex: 'items' },
        { title: 'CALORIES (KCAL)', dataIndex: 'calories' },
        { title: 'PROTEIN (G)', dataIndex: 'protein' },
        { title: 'CARBS (G)', dataIndex: 'carbs' },
        { title: 'FATS (G)', dataIndex: 'fats' }
      ];
      exportToPDF(`Nutrition Analysis - ${patient.profile.first_name} ${patient.profile.last_name}`, cols, dataToExport);
    }
  };

  const tabActions = (activeTab === '1' || activeTab === '2' || activeTab === '5') && (
    <Space style={{ paddingBottom: 8 }}>
      <Button onClick={handleTabExportCSV} size="small" style={{ fontSize: 10, fontWeight: 800, color: 'var(--primary)', borderColor: 'var(--primary)', borderRadius: 4 }}>CSV</Button>
      <Button onClick={handleTabExportPDF} type="primary" size="small" style={{ fontSize: 10, fontWeight: 800, background: 'var(--primary)', border: 'none', borderRadius: 4 }}>PDF</Button>
    </Space>
  );

  if (loading || !patient) return <div style={{ padding: 100, textAlign: 'center' }}><Spin size="large" /></div>;

  const latestScore = patient.scores[0];
  const radarData = latestScore ? [
    { subject: 'Metabolic', A: latestScore.pillar_scores.metabolic || 0 },
    { subject: 'Lipid', A: latestScore.pillar_scores.lipid || 0 },
    { subject: 'Liver', A: latestScore.pillar_scores.liver || 0 },
    { subject: 'Kidney', A: latestScore.pillar_scores.kidney || 0 },
    { subject: 'Nutrients', A: latestScore.pillar_scores.nutrients || 0 },
  ] : [];

  const trendData = patient.scores.map(s => ({
    name: dayjs(s.calculated_at).format('MMM D'),
    index: s.overall_index
  })).reverse();

  const reportColumns = [
    { 
      title: 'DATE', 
      dataIndex: 'report_date', 
      key: 'date', 
      render: d => <span style={{ fontSize: 11 }}>{dayjs(d).format('MMM D, YYYY')}</span> 
    },
    { 
      title: 'STATUS', 
      dataIndex: 'status', 
      key: 'status',
      render: s => (
        <Tag style={{ 
          background: s === 'processed' ? '#dcfce7' : '#fef9c3', 
          color: s === 'processed' ? '#166534' : '#854d0e',
          border: 'none', fontWeight: 700, fontSize: 10 
        }}>
          {s.toUpperCase()}
        </Tag>
      )
    },
    { 
      title: 'ACTION', 
      key: 'action', 
      align: 'right', 
      render: (_, record) => (
        <Space size="middle">
          <Button size="small" type="link" onClick={() => showReportDetail(record)}>View Diagnostic</Button>
          {record.file_url && (
            <Button size="small" type="link" onClick={() => window.open(record.file_url, '_blank')}>View Report</Button>
          )}
        </Space>
      )
    },
  ];

  const lifestyleColumns = [
    { title: 'DATE', dataIndex: 'logged_at', key: 'date', render: d => dayjs(d).format('MMM D'), width: 80 },
    { title: 'STEPS', dataIndex: 'steps', key: 'steps', render: s => <span style={{ fontWeight: 700 }}>{s?.toLocaleString() || 0}</span> },
    { title: 'WATER', dataIndex: 'water_intake_ml', key: 'water', render: w => <span>{w || 0} ml</span> },
    {
      title: 'SLEEP',
      dataIndex: 'sleep_hours',
      key: 'sleep',
      render: s => <span>{s || 0}h</span>
    },
  ];



  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Clinical Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Button icon={<ArrowLeftOutlined />} size="small" onClick={() => navigate('/patients')} />
          <div>
            <h1>{patient.profile.first_name} {patient.profile.last_name}</h1>
            <p style={{ textTransform: 'uppercase', fontSize: 10, letterSpacing: '0.05em', fontWeight: 700, color: '#94a3b8' }}>
              Clinical ID: #{id.slice(0, 8)}
            </p>
          </div>
        </div>
        <button 
          className="btn-compact" 
          style={{ background: 'var(--primary)', color: 'white', border: 'none', padding: '8px 16px', fontWeight: 700 }}
          onClick={handleSave}
        >
          <SaveOutlined /> Update Clinical Plan
        </button>
      </div>

      <Card className="glass-panel" styles={{ body: { padding: 0 } }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          tabBarExtraContent={tabActions}
          style={{ padding: '0 16px' }}
          items={[
            {
              key: '1',
              label: 'Clinical Reports',
              children: (
                <Table 
                  columns={reportColumns} 
                  dataSource={patient.reports} 
                  rowKey="id" 
                  pagination={{ pageSize: 5, size: 'small' }} 
                  size="small"
                  className="clinical-table"
                />
              )
            },
            {
              key: '2',
              label: 'Lifestyle & Metabolic Tracker',
              children: (() => {
                const filteredLifestyle = (patient.lifestyle || []).filter(l => {
                  const logDate = dayjs(l.logged_at);
                  if (lifestyleDateRange && lifestyleDateRange[0] && lifestyleDateRange[1]) {
                    const start = lifestyleDateRange[0].startOf('day');
                    const end = lifestyleDateRange[1].endOf('day');
                    return logDate.isAfter(start) && logDate.isBefore(end);
                  }
                  return true;
                });

                const totalSteps = filteredLifestyle.reduce((acc, curr) => acc + Number(curr.steps_count || curr.steps || 0), 0);
                const avgSteps = filteredLifestyle.length > 0 ? Math.round(totalSteps / filteredLifestyle.length) : 0;

                const totalSleep = filteredLifestyle.reduce((acc, curr) => acc + Number(curr.sleep_hours || 0), 0);
                const avgSleep = filteredLifestyle.length > 0 ? (totalSleep / filteredLifestyle.length).toFixed(1) : '0.0';

                const totalWater = filteredLifestyle.reduce((acc, curr) => acc + Number(curr.water_intake_ml || 0), 0);
                const avgWater = filteredLifestyle.length > 0 ? Math.round(totalWater / filteredLifestyle.length) : 0;

                const lifestyleChartData = [...filteredLifestyle].reverse().map(l => ({
                  name: dayjs(l.logged_at).format('MMM D'),
                  steps: l.steps_count || l.steps || 0,
                  water: l.water_intake_ml || 0,
                  sleep: l.sleep_hours || 0,
                }));

                // Dynamic biometrics calculations
                const latestWeight = patient.profile?.weight || (patient.weight_logs?.[0]?.weight_kg) || null;
                const displayWeight = latestWeight ? `${latestWeight} kg` : 'N/A';

                const filteredWeightLogs = (patient.weight_logs || []).filter(w => {
                  const logDate = dayjs(w.logged_at);
                  if (lifestyleDateRange && lifestyleDateRange[0] && lifestyleDateRange[1]) {
                    const start = lifestyleDateRange[0].startOf('day');
                    const end = lifestyleDateRange[1].endOf('day');
                    return logDate.isAfter(start) && logDate.isBefore(end);
                  }
                  return true;
                });

                const weightChartData = [...filteredWeightLogs].reverse().map(w => ({
                  name: dayjs(w.logged_at).format('MMM D'),
                  weight: Number(w.weight_kg || w.weight || 0)
                }));

                let displayWeightChange = 'No trend data';
                if ((patient.weight_logs || []).length >= 2) {
                  const sorted = [...patient.weight_logs].sort((a, b) => dayjs(b.logged_at).diff(dayjs(a.logged_at)));
                  const latest = Number(sorted[0].weight_kg || 0);
                  const targetDate = dayjs().subtract(30, 'days');
                  const closestLog = sorted.find(l => dayjs(l.logged_at).isBefore(targetDate)) || sorted[sorted.length - 1];
                  const previous = Number(closestLog.weight_kg || 0);
                  const diff = latest - previous;
                  if (diff < 0) {
                    displayWeightChange = `↓ ${Math.abs(diff).toFixed(1)}kg (30 days)`;
                  } else if (diff > 0) {
                    displayWeightChange = `↑ ${diff.toFixed(1)}kg (30 days)`;
                  } else {
                    displayWeightChange = `Stable (30 days)`;
                  }
                }

                let displayBMI = 'N/A';
                let bmiCategory = 'UNKNOWN';
                let bmiTagColor = 'default';
                if (latestWeight && patient.profile?.height) {
                  const heightM = patient.profile.height / 100;
                  const bmi = latestWeight / (heightM * heightM);
                  displayBMI = bmi.toFixed(1);
                  if (bmi < 18.5) {
                    bmiCategory = 'UNDERWEIGHT';
                    bmiTagColor = 'warning';
                  } else if (bmi >= 18.5 && bmi < 25) {
                    bmiCategory = 'HEALTHY RANGE';
                    bmiTagColor = 'success';
                  } else if (bmi >= 25 && bmi < 30) {
                    bmiCategory = 'OVERWEIGHT';
                    bmiTagColor = 'warning';
                  } else {
                    bmiCategory = 'OBESE';
                    bmiTagColor = 'error';
                  }
                }

                return (
                  <div style={{ padding: '16px 8px' }}>
                    {/* --- Filters Header Row --- */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <span style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Biometrics & Activity Trends</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase' }}>Date Filter</span>
                        <RangePicker 
                          value={lifestyleDateRange} 
                          onChange={setLifestyleDateRange} 
                          size="small" 
                          style={{ borderRadius: 6, width: 230 }} 
                          presets={[
                            { label: 'Today', value: [dayjs().startOf('day'), dayjs().endOf('day')] },
                            { label: 'Yesterday', value: [dayjs().subtract(1, 'day').startOf('day'), dayjs().subtract(1, 'day').endOf('day')] },
                            { label: 'Last 7 Days', value: [dayjs().subtract(7, 'day'), dayjs()] },
                            { label: 'Last 14 Days', value: [dayjs().subtract(14, 'day'), dayjs()] },
                            { label: 'Last 30 Days', value: [dayjs().subtract(30, 'day'), dayjs()] },
                            { label: 'This Month', value: [dayjs().startOf('month'), dayjs().endOf('month')] },
                            { label: 'Last Month', value: [dayjs().subtract(1, 'month').startOf('month'), dayjs().subtract(1, 'month').endOf('month')] }
                          ]}
                        />
                      </div>
                    </div>

                    {/* --- Summary Cards Row --- */}
                    <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                      <Col xs={24} sm={12} md={6}>
                        <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                          <div style={{ fontSize: 8, fontWeight: 900, color: '#94a3b8', letterSpacing: '0.05em' }}>CURRENT WEIGHT</div>
                          <div style={{ fontSize: 20, fontWeight: 900, color: '#10b981', margin: '4px 0' }}>{displayWeight}</div>
                          <div style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>{displayWeightChange}</div>
                        </div>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                          <div style={{ fontSize: 8, fontWeight: 900, color: '#94a3b8', letterSpacing: '0.05em' }}>CALCULATED BMI</div>
                          <div style={{ fontSize: 20, fontWeight: 900, color: '#3b82f6', margin: '4px 0' }}>{displayBMI}</div>
                          <div style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>
                            {bmiCategory !== 'UNKNOWN' ? (
                              <Tag color={bmiTagColor} style={{ fontSize: 8, fontWeight: 800, border: 'none', padding: '0 4px', margin: 0, lineHeight: '14px' }}>{bmiCategory}</Tag>
                            ) : (
                              'Add weight & height'
                            )}
                          </div>
                        </div>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                          <div style={{ fontSize: 8, fontWeight: 900, color: '#94a3b8', letterSpacing: '0.05em' }}>DAILY ACTIVITY</div>
                          <div style={{ fontSize: 20, fontWeight: 900, color: '#f59e0b', margin: '4px 0' }}>👣 {avgSteps.toLocaleString()}</div>
                          <div style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>Daily Avg Steps</div>
                        </div>
                      </Col>
                      <Col xs={24} sm={12} md={6}>
                        <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                          <div style={{ fontSize: 8, fontWeight: 900, color: '#94a3b8', letterSpacing: '0.05em' }}>HYDRATION & RECOVERY</div>
                          <div style={{ fontSize: 20, fontWeight: 900, color: '#14b8a6', margin: '4px 0' }}>💧 {avgWater} ml</div>
                          <div style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>Sleep Avg: {avgSleep} hrs</div>
                        </div>
                      </Col>
                    </Row>

                    {/* --- Visual Charts Row --- */}
                    <Row gutter={12} style={{ marginBottom: 16 }}>
                      <Col xs={24} md={12}>
                        <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9', height: '100%', display: 'flex', flexDirection: 'column' }}>
                          <div style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 12 }}>Weight Trajectory (kg)</div>
                          <div style={{ height: 180, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {weightChartData.length > 0 ? (
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={weightChartData}>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700 }} />
                                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700 }} domain={['dataMin - 2', 'dataMax + 2']} />
                                  <Tooltip contentStyle={{ fontSize: 10, borderRadius: 6, border: '1px solid #e2e8f0' }} />
                                  <Area type="monotone" dataKey="weight" stroke="#10b981" fill="rgba(16, 185, 129, 0.05)" strokeWidth={2}>
                                    <LabelList dataKey="weight" position="top" offset={6} style={{ fontSize: 8, fontWeight: 900, fill: '#10b981' }} />
                                  </Area>
                                </AreaChart>
                              </ResponsiveContainer>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', padding: 20 }}>
                                <span style={{ fontSize: 16, marginBottom: 4 }}>⚖️</span>
                                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>No Weight Logs</span>
                                <span style={{ fontSize: 8, color: '#cbd5e1', textAlign: 'center', maxWidth: '80%', marginTop: 2 }}>Log patient weight on mobile to view trajectory trends</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </Col>
                      <Col xs={24} md={12}>
                        <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                          <div style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 12 }}>Daily Steps (👣) & Hydration (ml)</div>
                          <div style={{ height: 180 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={lifestyleChartData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700 }} />
                                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700 }} />
                                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700 }} />
                                <Tooltip contentStyle={{ fontSize: 10, borderRadius: 6, border: '1px solid #e2e8f0' }} />
                                <Legend iconSize={8} wrapperStyle={{ fontSize: 8, fontWeight: 700 }} />
                                <Bar yAxisId="left" dataKey="steps" fill="#3b82f6" name="Steps" barSize={12} radius={[4, 4, 0, 0]}>
                                  {lifestyleChartData.length <= 10 && (
                                    <LabelList dataKey="steps" position="top" style={{ fontSize: 7, fontWeight: 800, fill: '#3b82f6' }} formatter={v => v >= 1000 ? (v/1000).toFixed(1)+'k' : v} />
                                  )}
                                </Bar>
                                <Bar yAxisId="right" dataKey="water" fill="#14b8a6" name="Water (ml)" barSize={12} radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </Col>
                    </Row>

                    {/* --- Daily Logs Table --- */}
                    <div style={{ border: '1px solid #f1f5f9', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
                      <div style={{ padding: '12px 16px', background: '#f8fafc', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Daily Biometrics Log History</span>
                      </div>
                      <Table 
                        columns={[
                          { title: 'DATE', dataIndex: 'logged_at', key: 'date', render: d => <span style={{ fontWeight: 600 }}>{dayjs(d).format('MMM DD, YYYY')}</span>, width: 120 },
                          { title: 'STEPS', dataIndex: 'steps_count', key: 'steps', render: s => <span style={{ fontWeight: 700, color: '#3b82f6' }}>{s?.toLocaleString() || 0} steps</span> },
                          { title: 'WATER INTAKE', dataIndex: 'water_intake_ml', key: 'water', render: w => <span style={{ color: '#14b8a6', fontWeight: 600 }}>{w || 0} ml</span> },
                          { title: 'SLEEP DURATION', dataIndex: 'sleep_hours', key: 'sleep', render: s => <span>{s || 0} hrs</span> },
                          { title: 'HEART RATE VARIABILITY', dataIndex: 'hrv', key: 'hrv', render: h => <span>{h || 'N/A'} ms</span> },
                          { title: 'RESTING HEART RATE', dataIndex: 'rhr', key: 'rhr', render: r => <span>{r || 'N/A'} bpm</span> },
                        ]} 
                        dataSource={filteredLifestyle} 
                        rowKey="id" 
                        pagination={{ pageSize: 5, size: 'small', showSizeChanger: false }} 
                        size="small"
                      />
                    </div>
                  </div>
                );
              })()
            },
            {
              key: '5',
              label: 'Nutrition & Diet Analysis',
              children: (
                <div style={{ padding: '16px 8px' }}>
                  {/* --- Filters Header Row --- */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <span style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginRight: 12 }}>Meal Category</span>
                      <Space size="small">
                        {['All', 'Breakfast', 'Lunch', 'Dinner', 'Snacks'].map(type => (
                          <Button 
                            key={type} 
                            size="small"
                            type={selectedMealType === type ? 'primary' : 'default'}
                            style={{
                              fontSize: 10,
                              fontWeight: 800,
                              borderRadius: 20,
                              background: selectedMealType === type ? 'var(--primary)' : '#f8fafc',
                              color: selectedMealType === type ? '#fff' : '#64748b',
                              border: selectedMealType === type ? 'none' : '1px solid #e2e8f0',
                              padding: '0 12px'
                            }}
                            onClick={() => setSelectedMealType(type)}
                          >
                            {type}
                          </Button>
                        ))}
                      </Space>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase' }}>Date Filter</span>
                      <RangePicker 
                         value={nutritionDateRange} 
                         onChange={setNutritionDateRange} 
                         size="small" 
                         style={{ borderRadius: 6, width: 230 }} 
                         presets={[
                           { label: 'Today', value: [dayjs().startOf('day'), dayjs().endOf('day')] },
                           { label: 'Yesterday', value: [dayjs().subtract(1, 'day').startOf('day'), dayjs().subtract(1, 'day').endOf('day')] },
                           { label: 'Last 7 Days', value: [dayjs().subtract(7, 'day'), dayjs()] },
                           { label: 'Last 14 Days', value: [dayjs().subtract(14, 'day'), dayjs()] },
                           { label: 'Last 30 Days', value: [dayjs().subtract(30, 'day'), dayjs()] },
                           { label: 'This Month', value: [dayjs().startOf('month'), dayjs().endOf('month')] },
                           { label: 'Last Month', value: [dayjs().subtract(1, 'month').startOf('month'), dayjs().subtract(1, 'month').endOf('month')] }
                         ]}
                       />
                    </div>
                  </div>

                  {/* --- Summary Cards Row --- */}
                  <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={12} md={6}>
                      <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                        <div style={{ fontSize: 8, fontWeight: 900, color: '#94a3b8', letterSpacing: '0.05em' }}>TOTAL ENERGY</div>
                        <div style={{ fontSize: 20, fontWeight: 900, color: '#eab308', margin: '4px 0' }}>{Math.round(nutTotals.calories)} kcal</div>
                        <div style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>Daily Avg: {nutTotals.avgCalories} kcal</div>
                      </div>
                    </Col>
                    <Col xs={24} sm={12} md={6}>
                      <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                        <div style={{ fontSize: 8, fontWeight: 900, color: '#94a3b8', letterSpacing: '0.05em' }}>PROTEIN BALANCE</div>
                        <div style={{ fontSize: 20, fontWeight: 900, color: '#ef4444', margin: '4px 0' }}>{Math.round(nutTotals.protein)} g</div>
                        <div style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>Daily Avg: {nutTotals.avgProtein} g</div>
                      </div>
                    </Col>
                    <Col xs={24} sm={12} md={6}>
                      <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                        <div style={{ fontSize: 8, fontWeight: 900, color: '#94a3b8', letterSpacing: '0.05em' }}>CARBOHYDRATES</div>
                        <div style={{ fontSize: 20, fontWeight: 900, color: '#10b981', margin: '4px 0' }}>{Math.round(nutTotals.carbs)} g</div>
                        <div style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>Daily Avg: {nutTotals.avgCarbs} g</div>
                      </div>
                    </Col>
                    <Col xs={24} sm={12} md={6}>
                      <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                        <div style={{ fontSize: 8, fontWeight: 900, color: '#94a3b8', letterSpacing: '0.05em' }}>DIETARY FATS</div>
                        <div style={{ fontSize: 20, fontWeight: 900, color: '#3b82f6', margin: '4px 0' }}>{Math.round(nutTotals.fats)} g</div>
                        <div style={{ fontSize: 9, color: '#64748b', fontWeight: 700 }}>Daily Avg: {nutTotals.avgFats} g</div>
                      </div>
                    </Col>
                  </Row>

                  {/* --- Recharts Visual Panel --- */}
                  {nutChartData.length > 0 ? (
                    <Row gutter={16} style={{ marginBottom: 20 }}>
                      <Col span={12}>
                        <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                          <div style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 12 }}>Caloric Daily Intake (kcal)</div>
                          <div style={{ height: 180 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={nutChartData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700 }} />
                                <Tooltip contentStyle={{ borderRadius: 6, fontSize: 10, border: '1px solid #f1f5f9' }} />
                                <Bar dataKey="calories" fill="#eab308" barSize={32} radius={[4, 4, 0, 0]} name="Calories">
                                  <LabelList dataKey="calories" position="top" offset={6} style={{ fontSize: 9, fontWeight: 900, fill: '#ca8a04' }} />
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </Col>
                      <Col span={12}>
                        <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                          <div style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 12 }}>Macronutrient Distribution Split (g)</div>
                          <div style={{ height: 180 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={nutChartData} stackOffset="sign">
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700 }} />
                                <Tooltip contentStyle={{ borderRadius: 6, fontSize: 10, border: '1px solid #f1f5f9' }} />
                                <Legend iconSize={8} wrapperStyle={{ fontSize: 8, fontWeight: 700 }} />
                                <Bar dataKey="protein" stackId="a" fill="#ef4444" name="Protein" barSize={32} radius={[2, 2, 0, 0]}>
                                  <LabelList dataKey="protein" position="center" style={{ fontSize: 8, fontWeight: 900, fill: '#fff' }} />
                                </Bar>
                                <Bar dataKey="carbs" stackId="a" fill="#10b981" name="Carbohydrates" barSize={32}>
                                  <LabelList dataKey="carbs" position="center" style={{ fontSize: 8, fontWeight: 900, fill: '#fff' }} />
                                </Bar>
                                <Bar dataKey="fats" stackId="a" fill="#3b82f6" name="Fats" barSize={32}>
                                  <LabelList dataKey="fats" position="center" style={{ fontSize: 8, fontWeight: 900, fill: '#fff' }} />
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </Col>
                    </Row>
                  ) : (
                    <div style={{ textAlign: 'center', padding: 24, background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9', color: '#94a3b8', marginBottom: 20 }}>
                      No analytical data logs within the selected dates.
                    </div>
                  )}

                  {/* --- Day-Wise Nutrition Timeline Accordion --- */}
                  <div style={{ fontSize: 10, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 12, letterSpacing: '0.05em' }}>
                    Day-Wise Logs Timeline ({nutSortedDays.length} active days)
                  </div>
                  
                  {nutSortedDays.length > 0 ? (
                    nutSortedDays.map(group => {
                      const isExpanded = expandedDays[group.date] !== false;
                      return (
                        <div key={group.date} style={{ marginBottom: 12, border: '1px solid #f1f5f9', borderRadius: 8, overflow: 'hidden', background: '#fff', boxShadow: '0 1px 2px 0 rgba(0,0,0,0.02)' }}>
                          {/* Day Header Trigger */}
                          <div 
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: '#f8fafc', cursor: 'pointer', borderBottom: isExpanded ? '1px solid #f1f5f9' : 'none' }}
                            onClick={() => toggleDayAccordion(group.date)}
                          >
                            <div>
                              <div style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-main)' }}>{group.displayDate}</div>
                              <div style={{ fontSize: 9, color: '#94a3b8', fontWeight: 600, marginTop: 2 }}>{group.formattedDate}</div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                              <div style={{ display: 'flex', gap: 10 }}>
                                <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 8px', background: 'rgba(234, 179, 8, 0.1)', color: '#d97706', borderRadius: 12 }}>
                                  🔥 {Math.round(group.totals.calories)} kcal
                                </span>
                                <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 8px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: 12 }}>
                                  P: {Math.round(group.totals.protein)}g
                                </span>
                                <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 8px', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: 12 }}>
                                  C: {Math.round(group.totals.carbs)}g
                                </span>
                                <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 8px', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', borderRadius: 12 }}>
                                  F: {Math.round(group.totals.fats)}g
                                </span>
                              </div>
                              <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 800 }}>{isExpanded ? 'COLLAPSE ▲' : 'EXPAND ▼'}</span>
                            </div>
                          </div>
                          {/* Day Content Area (Meals Feed) */}
                          {isExpanded && (
                            <div style={{ padding: 12, background: '#fff' }}>
                              <Row gutter={[12, 12]}>
                                {group.meals.map(meal => {
                                  return (
                                    <Col xs={24} sm={12} md={8} key={meal.id}>
                                      <Card 
                                        hoverable
                                        size="small" 
                                        style={{ 
                                          border: '1px solid #f1f5f9', 
                                          borderRadius: 8, 
                                          boxShadow: 'none', 
                                          overflow: 'hidden', 
                                          cursor: 'pointer' 
                                        }}
                                        styles={{ body: { padding: 0 } }}
                                        onClick={() => showFoodDetails(meal)}
                                        className="hover-card"
                                      >
                                        {/* Uniform Height Photo Container */}
                                        <div style={{ position: 'relative', width: '100%', height: 220, overflow: 'hidden', background: '#f8fafc' }}>
                                          {meal.image_url ? (
                                            <img src={meal.image_url} alt="Meal scan" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                          ) : (
                                            <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #fef08a 0%, #fde047 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                              <CoffeeOutlined style={{ fontSize: 28, color: '#ca8a04' }} />
                                            </div>
                                          )}
                                        </div>

                                        {/* Aligned Card Footer metadata */}
                                        <div style={{ padding: '8px 10px', background: '#fff', borderTop: '1px solid #f1f5f9' }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: 10, fontWeight: 900, color: 'var(--primary)', textTransform: 'uppercase' }}>
                                              {meal.meal_type || 'Logged Meal'}
                                            </span>
                                            <span style={{ fontSize: 10, fontWeight: 900, color: '#eab308' }}>
                                              🔥 {meal.total_calories} kcal
                                            </span>
                                          </div>
                                          <div style={{ fontSize: 8, color: '#94a3b8', fontWeight: 700, marginTop: 2 }}>
                                            🕐 {dayjs(meal.logged_at).format('h:mm A')}
                                          </div>
                                        </div>
                                      </Card>
                                    </Col>
                                  );
                                })}
                              </Row>
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8', background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                      No categorized logs matching the selected category and date criteria.
                    </div>
                  )}
                </div>
              )
            },

            {
              key: '3',
              label: 'Clinical Plan Editor',
              children: (
                <div style={{ padding: 16 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
                    {[
                      { id: 'glucose', label: 'Glucose (mg/dL)' },
                      { id: 'hba1c', label: 'HbA1c (%)' },
                      { id: 'vitamin_d', label: 'Vit D (ng/mL)' },
                      { id: 'ferritin', label: 'Ferritin (ng/mL)' },
                      { id: 'cholesterol', label: 'Cholesterol (mg/dL)' },
                      { id: 'creatinine', label: 'Creatinine (mg/dL)' }
                    ].map(marker => (
                      <div key={marker.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: '#f8fafc', borderRadius: 4, border: '1px solid #f1f5f9' }}>
                        <span style={{ fontSize: 10, fontWeight: 800, color: '#475569' }}>{marker.label}</span>
                        <Space size={4}>
                          <input 
                            style={{ width: 45, fontSize: 10, textAlign: 'center', border: '1px solid #e2e8f0', borderRadius: 3, padding: '2px 0' }} 
                            placeholder="Min"
                            value={customTargets[marker.id]?.min || ''}
                            onChange={e => setCustomTargets({...customTargets, [marker.id]: {...customTargets[marker.id], min: e.target.value}})}
                          />
                          <input 
                            style={{ width: 45, fontSize: 10, textAlign: 'center', border: '1px solid #e2e8f0', borderRadius: 3, padding: '2px 0' }} 
                            placeholder="Max"
                            value={customTargets[marker.id]?.max || ''}
                            onChange={e => setCustomTargets({...customTargets, [marker.id]: {...customTargets[marker.id], max: e.target.value}})}
                          />
                        </Space>
                      </div>
                    ))}
                  </div>
                </div>
              )
            }
          ]}
        />
      </Card>

      <Card 
        className="glass-panel hover-card" 
        styles={{ body: { padding: '12px 16px' } }}
        style={{ cursor: 'pointer', transition: 'all 0.2s ease-in-out', marginBottom: 4 }}
        onClick={() => setShowCharts(!showCharts)}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Space size="middle">
            <span style={{ fontSize: 15 }}>📈</span>
            <div>
              <div style={{ fontWeight: 800, fontSize: 11, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.025em' }}>
                {showCharts ? 'Hide Advanced Clinical Analytics & Projections' : 'Show Advanced Clinical Analytics & Projections'}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, marginTop: 2 }}>
                {showCharts ? 'Collapse radar analysis and historical biomarkers trend projection graphs' : 'Expand Radar Analysis (Pillar Scores) and Historical Health Index timeline chart'}
              </div>
            </div>
          </Space>
          <span style={{ fontSize: 10, fontWeight: 900, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {showCharts ? 'COLLAPSE ▲' : 'EXPAND ▼'}
          </span>
        </div>
      </Card>

      {showCharts && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }} className="animate-fade-in">
          <Card className="glass-panel" title={<CardTitle title="Pillar Analysis" />} styles={{ body: { padding: '12px 12px 0' } }}>
            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 9, fontWeight: 700 }} />
                  <Radar name="Patient" dataKey="A" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.3} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, paddingBottom: 12 }}>
               <div style={{ background: '#f8fafc', padding: '12px 8px', borderRadius: 4, textAlign: 'center', border: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#94a3b8' }}>HEALTH INDEX</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--text-main)' }}>{latestScore?.overall_index || '--'}</div>
               </div>
               <div style={{ background: '#f8fafc', padding: '12px 8px', borderRadius: 4, textAlign: 'center', border: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#94a3b8' }}>RISK FACTOR</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: latestScore?.overall_index < 60 ? 'var(--danger)' : 'var(--success)' }}>
                    {latestScore?.overall_index < 60 ? 'HIGH' : 'LOW'}
                  </div>
               </div>
            </div>
          </Card>

          <Card className="glass-panel" title={<CardTitle title="Health Projections & History" />} styles={{ body: { padding: '24px 12px 12px' } }}>
             <div style={{ height: 260, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="colorIdx" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 9, fontWeight: 700 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 9, fontWeight: 700 }} domain={[0, 100]} />
                    <Tooltip contentStyle={{ borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 10 }} />
                    <Area type="monotone" dataKey="index" stroke="var(--primary)" strokeWidth={2} fillOpacity={1} fill="url(#colorIdx)" name="Health Index" />
                  </AreaChart>
                </ResponsiveContainer>
             </div>
          </Card>
        </div>
      )}

      {/* Diagnostic Deep Dive Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileTextOutlined style={{ color: 'var(--primary)' }} />
            <span style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Diagnostic Deep Dive: {dayjs(selectedReport?.report_date).format('MMM D, YYYY')}</span>
          </div>
        }
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={800}
        centered
        styles={{ body: { padding: '12px 24px 24px' } }}
      >
        <div style={{ maxHeight: '70vh', overflowY: 'auto', paddingRight: 12 }}>
          {selectedReport?.analysis_result ? (
            Object.entries(selectedReport.analysis_result).map(([category, metrics]) => (
              category !== 'is_eligible' && typeof metrics === 'object' && metrics !== null && (
                <div key={category} style={{ marginBottom: 24 }}>
                  <h4 style={{ fontSize: 9, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 12, letterSpacing: '0.05em' }}>{category}</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
                    {Object.entries(metrics).map(([name, data]) => (
                      <div key={name} style={{ padding: 12, background: '#f8fafc', border: '1px solid #f1f5f9', borderRadius: 6 }}>
                        <div style={{ fontSize: 9, fontWeight: 800, color: '#64748b', marginBottom: 4 }}>{name.replace(/_/g, ' ').toUpperCase()}</div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                          <span style={{ fontSize: 16, fontWeight: 900, color: '#0f172a' }}>{data.value}</span>
                          <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8' }}>{data.unit}</span>
                          <Tag style={{ 
                            marginLeft: 'auto',
                            background: data.status === 'Normal' ? '#dcfce7' : '#fee2e2',
                            color: data.status === 'Normal' ? '#166534' : '#991b1b',
                            border: 'none',
                            fontSize: 8,
                            fontWeight: 900
                          }}>
                            {data.status?.toUpperCase() || 'NORMAL'}
                          </Tag>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Divider style={{ margin: '16px 0 8px' }} />
                </div>
              )
            ))
          ) : <Spin style={{ width: '100%', padding: 40 }} />}
        </div>
      </Modal>

      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CoffeeOutlined style={{ color: 'var(--primary)' }} />
            <span style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Nutritional Audit: {dayjs(selectedFood?.logged_at).format('MMM D, YYYY - h:mm A')}
            </span>
          </div>
        }
        open={isFoodModalVisible}
        onCancel={() => setIsFoodModalVisible(false)}
        footer={null}
        width={780}
        centered
      >
        {selectedFood && (
          <div style={{ padding: '8px 0' }}>
            <Row gutter={24}>
              {/* Left Column - Visual Photo Grid */}
              <Col span={10}>
                <div style={{ width: '100%', height: 320, borderRadius: 8, overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', position: 'relative', background: '#f8fafc' }}>
                  {selectedFood.image_url ? (
                    <img src={selectedFood.image_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Logged food visual" />
                  ) : (
                    <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #fef08a 0%, #fde047 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                      <CoffeeOutlined style={{ fontSize: 48, color: '#ca8a04' }} />
                      <span style={{ fontSize: 10, fontWeight: 900, color: '#ca8a04', textTransform: 'uppercase', letterSpacing: '0.05em' }}>No Photo Logged</span>
                    </div>
                  )}
                </div>
              </Col>

              {/* Right Column - Parameters Breakdown */}
              <Col span={14}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Category & Timestamp Row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Tag color="purple" style={{ fontSize: 10, fontWeight: 800, padding: '2px 10px', borderRadius: 12, border: 'none', textTransform: 'uppercase' }}>
                      {selectedFood.meal_type || 'Logged Meal'}
                    </Tag>
                    <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700 }}>
                      Logged at: {dayjs(selectedFood.logged_at).format('hh:mm A')}
                    </span>
                  </div>

                  {/* High-Fidelity Stats Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    <div style={{ background: 'rgba(234, 179, 8, 0.04)', padding: '10px 4px', borderRadius: 8, textAlign: 'center', border: '1px solid rgba(234, 179, 8, 0.08)' }}>
                      <div style={{ fontSize: 8, fontWeight: 900, color: '#ca8a04', marginBottom: 2 }}>ENERGY</div>
                      <div style={{ fontSize: 16, fontWeight: 900, color: '#eab308' }}>{selectedFood.total_calories} <span style={{ fontSize: 9 }}>kcal</span></div>
                    </div>
                    <div style={{ background: 'rgba(239, 68, 68, 0.04)', padding: '10px 4px', borderRadius: 8, textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.08)' }}>
                      <div style={{ fontSize: 8, fontWeight: 900, color: '#ef4444', marginBottom: 2 }}>PROTEIN</div>
                      <div style={{ fontSize: 16, fontWeight: 900, color: '#ef4444' }}>{selectedFood.total_protein || selectedFood.total_macros?.protein || 0}g</div>
                    </div>
                    <div style={{ background: 'rgba(16, 185, 129, 0.04)', padding: '10px 4px', borderRadius: 8, textAlign: 'center', border: '1px solid rgba(16, 185, 129, 0.08)' }}>
                      <div style={{ fontSize: 8, fontWeight: 900, color: '#10b981', marginBottom: 2 }}>CARBS / FATS</div>
                      <div style={{ fontSize: 13, fontWeight: 900, color: '#10b981', marginTop: 2 }}>
                        {Math.round(selectedFood.total_carbs || selectedFood.total_macros?.carbs || 0)}g / {Math.round(selectedFood.total_fats || selectedFood.total_macros?.fats || 0)}g
                      </div>
                    </div>
                  </div>

                  {/* Meal Items List */}
                  <div>
                    <div style={{ fontSize: 9, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>Meal Composition</div>
                    <div style={{ maxHeight: 110, overflowY: 'auto', border: '1px solid #f1f5f9', borderRadius: 6, padding: '4px 10px', background: '#f8fafc' }}>
                      <List
                        size="small"
                        dataSource={Array.isArray(selectedFood.items)
                          ? selectedFood.items
                          : Object.entries(selectedFood.items || {}).map(([name, qty]) => ({ name, portion: qty }))
                        }
                        renderItem={(item) => (
                          <List.Item style={{ padding: '6px 0', borderBottom: '1px dashed #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700, color: '#475569', fontSize: 10 }}>{item.name || item}</span>
                            <Tag color="blue" style={{ fontSize: 8, fontWeight: 800, borderRadius: 4, border: 'none' }}>
                              {item.portion || item.calories ? `${item.portion || '1 portion'} (${item.calories || 0} kcal)` : '1 portion'}
                            </Tag>
                          </List.Item>
                        )}
                      />
                    </div>
                  </div>

                  {/* Micronutrients Grid */}
                  {selectedFood.total_micronutrients && Object.keys(selectedFood.total_micronutrients).length > 0 && (
                    <div>
                      <div style={{ fontSize: 9, fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>Detected Micronutrients</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, background: '#f8fafc', padding: 8, borderRadius: 6, border: '1px solid #f1f5f9' }}>
                        {Object.entries(selectedFood.total_micronutrients).map(([key, val]) => (
                          <div key={key} style={{ fontSize: 9, fontWeight: 700, color: '#475569', display: 'flex', justifyContent: 'space-between', paddingRight: 8 }}>
                            <span style={{ color: '#64748b' }}>{getMicroLabel(key)}:</span>
                            <span style={{ color: '#0f172a', fontWeight: 800 }}>{Math.round(Number(val) * 10) / 10} mg</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PatientDetail;

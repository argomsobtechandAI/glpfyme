import React, { useState, useEffect } from 'react';
import { Table, Tag, Button, Space, Modal, Form, Input, InputNumber, message, Tabs, Card, List } from 'antd';
import { PlusOutlined, BookOutlined, FileDoneOutlined } from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { setCourses, setQuizResults, setCertificationsLoading } from '../store/slices/certificationsSlice';
import api from '../api/api';
import dayjs from 'dayjs';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';

const Certifications = () => {
  const dispatch = useDispatch();
  const courses = useSelector(state => state.certifications.courses);
  const quizResults = useSelector(state => state.certifications.quizResults);
  const loading = useSelector(state => state.certifications.loading);
  const [isCourseModalVisible, setIsCourseModalVisible] = useState(false);
  const [isModuleModalVisible, setIsModuleModalVisible] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [activeTab, setActiveTab] = useState('1');
  const [form] = Form.useForm();

  useEffect(() => {
    fetchCourses();
    fetchQuizResults();
  }, []);

  const fetchCourses = async () => {
    if (courses.length === 0) dispatch(setCertificationsLoading(true));
    try {
      const response = await api.get('/certifications/courses');
      dispatch(setCourses(response.data.data));
    } catch (error) {
      message.error('Failed to fetch courses');
    }
  };

  const fetchQuizResults = async () => {
    try {
      const response = await api.get('/admin/quiz-results');
      dispatch(setQuizResults(response.data.data));
    } catch (error) {
      message.error('Failed to fetch quiz results');
    } finally {
      dispatch(setCertificationsLoading(false));
    }
  };

  const handleCreateCourse = async (values) => {
    try {
      setLoading(true);
      await api.post('/admin/courses', values);
      message.success('Course created successfully');
      setIsCourseModalVisible(false);
      fetchCourses();
    } catch (error) {
      message.error('Failed to create course');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateModule = async (values) => {
    try {
      setLoading(true);
      await api.post('/admin/modules', {
        ...values,
        course_id: selectedCourseId
      });
      message.success('Module added successfully');
      setIsModuleModalVisible(false);
      fetchCourses();
    } catch (error) {
      message.error('Failed to add module');
    } finally {
      setLoading(false);
    }
  };

  const courseColumns = [
    {
      title: 'Course Title',
      dataIndex: 'title',
      key: 'title',
      render: (text) => <span className="font-semibold">{text}</span>
    },
    {
      title: 'Modules',
      dataIndex: 'modules',
      key: 'modules',
      render: (modules) => modules?.length || 0
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Button 
          icon={<PlusOutlined />} 
          type="link" 
          onClick={() => {
            setSelectedCourseId(record.id);
            setIsModuleModalVisible(true);
          }}
        >
          Add Module
        </Button>
      ),
    },
  ];

  const quizColumns = [
    {
      title: 'Patient',
      key: 'patient',
      render: (_, record) => `${record.profiles?.first_name} ${record.profiles?.last_name}`,
    },
    {
      title: 'Course',
      dataIndex: ['courses', 'title'],
      key: 'course',
    },
    {
      title: 'Score',
      dataIndex: 'score',
      key: 'score',
      render: (score) => `${score}%`
    },
    {
      title: 'Status',
      dataIndex: 'passed',
      key: 'status',
      render: (passed) => (
        <Tag color={passed ? 'green' : 'red'}>{passed ? 'PASSED' : 'FAILED'}</Tag>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'created_at',
      key: 'date',
      render: (date) => dayjs(date).format('DD MMM YYYY'),
    },
  ];

  const handleTabExportCSV = () => {
    if (activeTab === '1') {
      const dataToExport = (courses || []).map(c => ({
        title: c.title,
        modules: c.modules?.length || 0
      }));
      const cols = [
        { title: 'COURSE TITLE', dataIndex: 'title' },
        { title: 'MODULES COUNT', dataIndex: 'modules' }
      ];
      exportToCSV(dataToExport, cols, 'courses_list');
    } else if (activeTab === '2') {
      const dataToExport = (quizResults || []).map(q => ({
        patient: `${q.profiles?.first_name || ''} ${q.profiles?.last_name || ''}`,
        course: q.courses?.title || '',
        score: `${q.score || 0}%`,
        status: q.passed ? 'PASSED' : 'FAILED',
        date: dayjs(q.created_at).format('YYYY-MM-DD')
      }));
      const cols = [
        { title: 'PATIENT', dataIndex: 'patient' },
        { title: 'COURSE', dataIndex: 'course' },
        { title: 'SCORE', dataIndex: 'score' },
        { title: 'STATUS', dataIndex: 'status' },
        { title: 'DATE', dataIndex: 'date' }
      ];
      exportToCSV(dataToExport, cols, 'exam_results');
    }
  };

  const handleTabExportPDF = () => {
    if (activeTab === '1') {
      const dataToExport = (courses || []).map(c => ({
        title: c.title,
        modules: c.modules?.length || 0
      }));
      const cols = [
        { title: 'COURSE TITLE', dataIndex: 'title' },
        { title: 'MODULES COUNT', dataIndex: 'modules' }
      ];
      exportToPDF('Academy Courses', cols, dataToExport);
    } else if (activeTab === '2') {
      const dataToExport = (quizResults || []).map(q => ({
        patient: `${q.profiles?.first_name || ''} ${q.profiles?.last_name || ''}`,
        course: q.courses?.title || '',
        score: `${q.score || 0}%`,
        status: q.passed ? 'PASSED' : 'FAILED',
        date: dayjs(q.created_at).format('YYYY-MM-DD')
      }));
      const cols = [
        { title: 'PATIENT', dataIndex: 'patient' },
        { title: 'COURSE', dataIndex: 'course' },
        { title: 'SCORE', dataIndex: 'score' },
        { title: 'STATUS', dataIndex: 'status' },
        { title: 'DATE', dataIndex: 'date' }
      ];
      exportToPDF('Academy Exam Results', cols, dataToExport);
    }
  };

  const tabActions = (
    <Space style={{ paddingBottom: 8 }}>
      <Button onClick={handleTabExportCSV} size="small" style={{ fontSize: 10, fontWeight: 800, color: 'var(--primary)', borderColor: 'var(--primary)', borderRadius: 4 }}>CSV</Button>
      <Button onClick={handleTabExportPDF} type="primary" size="small" style={{ fontSize: 10, fontWeight: 800, background: 'var(--primary)', border: 'none', borderRadius: 4 }}>PDF</Button>
    </Space>
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Certification Hub</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsCourseModalVisible(true)}>
          Create New Course
        </Button>
      </div>

      <Tabs 
        activeKey={activeTab}
        onChange={setActiveTab}
        tabBarExtraContent={tabActions}
        items={[
          {
            key: '1',
            label: <span><BookOutlined />Courses & Modules</span>,
            children: (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <Table columns={courseColumns} dataSource={courses} rowKey="id" pagination={{ pageSize: 5, size: 'small' }} />
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="text-lg font-bold mb-4">Course Preview</h3>
                  <List
                    dataSource={courses}
                    renderItem={item => (
                      <Card size="small" title={item.title} className="mb-4 shadow-sm">
                        <ul className="list-disc pl-4 text-sm">
                          {item.modules?.map(m => <li key={m.id}>{m.title}</li>)}
                        </ul>
                      </Card>
                    )}
                  />
                </div>
              </div>
            ),
          },
          {
            key: '2',
            label: <span><FileDoneOutlined />Exam Results</span>,
            children: <Table columns={quizColumns} dataSource={quizResults} rowKey="id" pagination={{ pageSize: 10, size: 'small' }} />,
          },
        ]} 
      />

      <Modal
        title="Create New Course"
        open={isCourseModalVisible}
        onCancel={() => setIsCourseModalVisible(false)}
        onOk={() => form.submit()}
        confirmLoading={loading}
      >
        <Form form={form} layout="vertical" onFinish={handleCreateCourse}>
          <Form.Item name="title" label="Course Title" rules={[{ required: true }]}>
            <Input placeholder="e.g. Health Coach Certification" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea placeholder="Enter course overview..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Add Module to Course"
        open={isModuleModalVisible}
        onCancel={() => setIsModuleModalVisible(false)}
        onOk={() => form.submit()}
        confirmLoading={loading}
      >
        <Form form={form} layout="vertical" onFinish={handleCreateModule}>
          <Form.Item name="title" label="Module Title" rules={[{ required: true }]}>
            <Input placeholder="e.g. Introduction to Metabolism" />
          </Form.Item>
          <Form.Item name="video_url" label="Video URL">
            <Input placeholder="Vimeo/YouTube link" />
          </Form.Item>
          <Form.Item name="content" label="Written Content">
            <Input.TextArea placeholder="Enter module details..." />
          </Form.Item>
          <Form.Item name="order_index" label="Order Index" initialValue={1}>
            <InputNumber min={1} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Certifications;

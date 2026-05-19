import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Form, Input, InputNumber, Select, Switch, message, Tag, Card } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ShoppingOutlined } from '@ant-design/icons';
import { useDispatch, useSelector } from 'react-redux';
import { setProducts, setCategories, setProductsLoading, removeProduct } from '../store/slices/productsSlice';
import api from '../api/api';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';

const { Option } = Select;

const Products = () => {
  const dispatch = useDispatch();
  const products = useSelector(state => state.products.list);
  const categories = useSelector(state => state.products.categories);
  const loading = useSelector(state => state.products.loading);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchProducts = async () => {
    if (products.length === 0) dispatch(setProductsLoading(true));
    try {
      const response = await api.get('/admin/products');
      dispatch(setProducts(response.data.data));
    } catch (error) {
      message.error('Failed to fetch products');
    } finally {
      dispatch(setProductsLoading(false));
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get('/admin/products/categories');
      dispatch(setCategories(response.data.data));
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await api.delete(`/admin/products/${id}`);
      message.success('Product deleted successfully');
      dispatch(removeProduct(id));
    } catch (error) {
      message.error('Failed to delete product');
    }
  };

  const showModal = (product = null) => {
    setEditingProduct(product);
    if (product) {
      form.setFieldsValue(product);
    } else {
      form.resetFields();
    }
    setIsModalVisible(true);
  };

  const handleCancel = () => {
    setIsModalVisible(false);
    setEditingProduct(null);
  };

  const onFinish = async (values) => {
    try {
      setLoading(true);
      if (editingProduct) {
        await api.put(`/admin/products/${editingProduct.id}`, values);
        message.success('Product updated');
      } else {
        await api.post('/admin/products', values);
        message.success('Product created');
      }
      setIsModalVisible(false);
      fetchProducts();
    } catch (error) {
      message.error('Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'PRODUCT',
      dataIndex: 'name',
      key: 'name',
      render: (text) => <span style={{ fontWeight: 600 }}>{text}</span>
    },
    {
      title: 'CATEGORY',
      dataIndex: ['product_categories', 'name'],
      key: 'category',
      render: (text) => <Tag style={{ background: 'var(--primary-light)', color: 'var(--primary)', border: 'none', fontWeight: 700, fontSize: 10 }}>{text || 'GENERAL'}</Tag>
    },
    {
      title: 'PRICE',
      dataIndex: 'price',
      key: 'price',
      render: (price) => <span style={{ fontWeight: 800, color: 'var(--text-main)' }}>₹{price}</span>,
    },
    {
      title: 'STOCK',
      dataIndex: 'stock',
      key: 'stock',
      render: (stock) => (
        <span style={{ color: stock < 10 ? 'var(--danger)' : 'var(--text-muted)', fontWeight: 700 }}>
          {stock}
        </span>
      )
    },
    {
      title: 'STATUS',
      dataIndex: 'is_active',
      key: 'status',
      render: (isActive) => (
        <Tag style={{ 
          background: isActive ? '#dcfce7' : '#f1f5f9', 
          color: isActive ? '#166534' : '#94a3b8', 
          border: 'none', 
          fontWeight: 700, 
          fontSize: 10 
        }}>
          {isActive ? 'ACTIVE' : 'INACTIVE'}
        </Tag>
      ),
    },
    {
      title: 'ACTION',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button size="small" type="link" icon={<EditOutlined />} onClick={() => showModal(record)} />
          <Button size="small" type="link" danger icon={<DeleteOutlined />} onClick={() => handleDeleteProduct(record.id)} />
        </Space>
      ),
    },
  ];

  const handleExportCSV = () => {
    const dataToExport = (products || []).map(p => ({
      name: p.name,
      category: p.category_name || p.category_id || '',
      price: p.price,
      stock: p.stock_status,
      active: p.is_active ? 'ACTIVE' : 'INACTIVE'
    }));
    const exportCols = [
      { title: 'PRODUCT NAME', dataIndex: 'name' },
      { title: 'CATEGORY', dataIndex: 'category' },
      { title: 'PRICE', dataIndex: 'price' },
      { title: 'STOCK', dataIndex: 'stock' },
      { title: 'STATUS', dataIndex: 'active' }
    ];
    exportToCSV(dataToExport, exportCols, 'product_inventory');
  };

  const handleExportPDF = () => {
    const dataToExport = (products || []).map(p => ({
      name: p.name,
      category: p.category_name || p.category_id || '',
      price: p.price,
      stock: p.stock_status,
      active: p.is_active ? 'ACTIVE' : 'INACTIVE'
    }));
    const exportCols = [
      { title: 'PRODUCT NAME', dataIndex: 'name' },
      { title: 'CATEGORY', dataIndex: 'category' },
      { title: 'PRICE', dataIndex: 'price' },
      { title: 'STOCK', dataIndex: 'stock' },
      { title: 'STATUS', dataIndex: 'active' }
    ];
    exportToPDF('Product Inventory Catalog', exportCols, dataToExport);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-title">
          <h1>Product Management</h1>
          <p>Inventory control for clinical supplements & products</p>
        </div>
        <Space>
          <Button onClick={handleExportCSV} size="small" style={{ fontSize: 10, fontWeight: 800, color: 'var(--primary)', borderColor: 'var(--primary)', borderRadius: 6 }}>CSV</Button>
          <Button onClick={handleExportPDF} size="small" style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-main)', borderRadius: 6 }}>PDF</Button>
          <Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => showModal()}>
            Add Product
          </Button>
        </Space>
      </div>

      <Card className="glass-panel" styles={{ body: { padding: 0 } }}>
        <Table
          columns={columns}
          dataSource={products}
          rowKey="id"
          loading={loading}
          size="small"
          pagination={{ pageSize: 15, size: 'small' }}
        />
      </Card>

      <Modal
        title={<span style={{ fontSize: 14, fontWeight: 700 }}>{editingProduct ? 'Edit Product' : 'Add New Product'}</span>}
        open={isModalVisible}
        onCancel={handleCancel}
        footer={null}
        width={480}
        centered
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={{ is_active: true }}
          style={{ paddingTop: 8 }}
        >
          <Form.Item name="name" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>PRODUCT NAME</span>} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Form.Item name="category_id" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>CATEGORY</span>} rules={[{ required: true }]}>
              <Select placeholder="Select category">
                {categories.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}
              </Select>
            </Form.Item>
            <Form.Item name="price" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>PRICE (INR)</span>} rules={[{ required: true }]}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Form.Item name="stock" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>STOCK QUANTITY</span>} rules={[{ required: true }]}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
            <Form.Item name="is_active" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>LISTING STATUS</span>} valuePropName="checked">
              <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
            </Form.Item>
          </div>

          <Form.Item name="description" label={<span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>DESCRIPTION</span>}>
            <Input.TextArea rows={3} />
          </Form.Item>

          <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={handleCancel}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={loading}>
              {editingProduct ? 'Update Product' : 'Create Product'}
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default Products;

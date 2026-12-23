/* eslint-disable */
/* eslint-disable no-restricted-globals, no-undef */
import React, { useState, useEffect } from 'react';
import {
  Box,
  Heading,
  HStack,
  Button,
  IconButton,
  useToast,
  Flex,
} from '@chakra-ui/react';
import { DeleteIcon, EditIcon } from '@chakra-ui/icons';
import { Tag } from 'lucide-react';
import { Input as AntInput, Table as AntTable } from 'antd';
import axios from 'axios';
import { useModalToast } from "../../context/GlobalModalToast";
import PageHeader from "../shared/PageHeader";

const CategoryManager = () => {
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const { toast, confirm, prompt } = useModalToast();
  const token = JSON.parse(localStorage.getItem('user'))?.token || "";

  const fetchCategories = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/categories`);
      setCategories(res.data);
    } catch (err) {
      toast({ title: 'Failed to fetch categories', status: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleAdd = async () => {
    if (!newCategory.trim()) return;
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/categories`, 
        { name: newCategory },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCategories([...categories, res.data]);
      setNewCategory('');
      toast({ title: 'Category added', status: 'success' });
    } catch (err) {
      toast({ title: err.response?.data?.message || 'Failed to add category', status: 'error' });
    }
  };

  const handleDelete = async (id) => {
    { const _c = await confirm({ title: "Confirm", description: "Are you sure you want to delete this category?", status: "warning" }); if (!_c) return; }
    try {
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/categories/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCategories(categories.filter(c => c._id !== id));
      toast({ title: 'Category deleted', status: 'success' });
    } catch (err) {
      toast({ title: 'Failed to delete category', status: 'error' });
    }
  };

  const handleEdit = async (cat) => {
    const newName = await prompt({
      title: "Edit Category",
      description: "Enter the new category name:",
      placeholder: "e.g. Data Science",
    });
    if (!newName || !newName.trim() || newName.trim() === cat.name) return;

    try {
      const res = await axios.put(`${process.env.REACT_APP_API_URL}/api/categories/${cat._id}`, 
        { name: newName },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCategories(categories.map(c => c._id === cat._id ? res.data : c));
      toast({ title: 'Category updated', status: 'success' });
    } catch (err) {
      toast({ title: err.response?.data?.message || 'Failed to update category', status: 'error' });
    }
  };

  const bgMain = "transparent";
  const cardBg = "app.surface";
  const cardBorder = "app.border";
  const textMain = "app.text";
  const tableHeaderBg = "app.raised";
  const inputBg = "app.raised";
  const inputBorder = "app.borderStrong";
  const hoverBg = "app.raised";
  const emptyText = "app.textMuted";

  return (
    <Box w="100%" bg={bgMain} pb={10}>
      <Box w="100%">
        <PageHeader
          icon={<Tag size={22} />}
          title="Manage Course Categories"
          subtitle="Organize and maintain curriculum categories across departments."
          mb={6}
        />
        <Box className="glass-card" borderRadius="2xl" p={{ base: 4, md: 8 }} bg={cardBg} boxShadow="var(--shadow-premium)" border="1px solid" borderColor={cardBorder}>
          
          <Flex mb={6} gap={3} direction={{ base: "column", sm: "row" }}>
            <AntInput
              size="large"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onPressEnter={handleAdd}
              placeholder="e.g. Data Science"
            />
            <Button onClick={handleAdd} variant="crmPrimary" size="md" flexShrink={0} w={{ base: "full", sm: "auto" }}>Add Category</Button>
          </Flex>

          <Box overflowX="auto" borderRadius="xl" border="1px solid" borderColor={cardBorder}>
            <AntTable
              rowKey="_id"
              dataSource={categories}
              loading={loading}
              pagination={{ pageSize: 10, showSizeChanger: false }}
              locale={{ emptyText: 'No categories found.' }}
              columns={[
                {
                  title: 'Category Name',
                  dataIndex: 'name',
                  key: 'name',
                  sorter: (a, b) => (a.name || '').localeCompare(b.name || ''),
                  render: (name) => <span style={{ fontWeight: 600 }}>{name}</span>,
                },
                {
                  title: 'Actions',
                  key: 'actions',
                  align: 'right',
                  width: 120,
                  render: (_, cat) => (
                    <HStack justify="flex-end" spacing={2}>
                      <IconButton
                        size="sm"
                        icon={<EditIcon />}
                        colorScheme="blue"
                        variant="ghost"
                        onClick={() => handleEdit(cat)}
                        aria-label="Edit Category"
                      />
                      <IconButton
                        size="sm"
                        icon={<DeleteIcon />}
                        colorScheme="red"
                        variant="ghost"
                        onClick={() => handleDelete(cat._id)}
                        aria-label="Delete Category"
                      />
                    </HStack>
                  ),
                },
              ]}
            />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default CategoryManager;

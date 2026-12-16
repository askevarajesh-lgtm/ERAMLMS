/* eslint-disable */
import React, { useEffect, useState } from 'react';
import {
  Box, Flex, Grid, Heading, Text,
  Badge, Spinner, Button,
  Progress, Modal, ModalOverlay, ModalContent, ModalHeader, ModalCloseButton,
  ModalBody, useDisclosure, useColorModeValue
} from '@chakra-ui/react';
import { FaChartLine, FaRobot } from 'react-icons/fa';
import { Input as AntInput, Select as AntSelect, Table as AntTable } from 'antd';
import { Search } from 'lucide-react';
import axios from 'axios';

const scoreColor = (score) => {
  if (score >= 80) return 'green';
  if (score >= 50) return 'yellow';
  return 'red';
};

const ScoreCell = ({ score }) => (
  <Box minW="90px">
    <Text fontSize="xs" fontWeight="800" color={`${scoreColor(score)}.500`} mb={1}>{score}%</Text>
    <Progress value={score} size="xs" colorScheme={scoreColor(score)} borderRadius="full" />
  </Box>
);

const EmployeeInsights = () => {
  const [employees, setEmployees] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [empSummary, setEmpSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const token = JSON.parse(localStorage.getItem('user'))?.token || '';

  const cardBg = 'app.surface';
  const raisedBg = 'app.raised';
  const textDark = 'app.text';
  const textMuted = 'app.textMuted';
  const cardBorder = 'app.border';
  const summaryBoxBg = useColorModeValue('purple.50', 'rgba(157,148,248,0.12)');
  const summaryTextColor = useColorModeValue('purple.900', '#F1EEFF');

  useEffect(() => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/api/insights/all`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => {
        setEmployees(res.data);
        setFiltered(res.data);
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    let result = employees;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(e =>
        e.fullName?.toLowerCase().includes(q) || e.email?.toLowerCase().includes(q)
      );
    }
    if (deptFilter) result = result.filter(e => e.department === deptFilter);
    setFiltered(result);
  }, [search, deptFilter, employees]);

  const openSummary = async (emp) => {
    setSelectedEmp(emp);
    setEmpSummary('');
    setSummaryLoading(true);
    onOpen();
    try {
      const res = await axios.get(
        `${process.env.REACT_APP_API_URL}/api/insights/summary/${emp.userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEmpSummary(res.data.summary);
    } catch (err) {
      setEmpSummary('Unable to generate summary. Please try again.');
    } finally {
      setSummaryLoading(false);
    }
  };

  const departments = [...new Set(employees.map(e => e.department).filter(Boolean))];
  const avg = (key) =>
    employees.length
      ? Math.round(employees.reduce((s, e) => s + (e[key] || 0), 0) / employees.length)
      : 0;

  return (
    <Box pb={8}>
      <Flex align="center" gap={3.5} mb={8}>
        <Box p={3} bg="app.primaryTint" borderRadius="2xl" color="app.primary">
          <FaChartLine size={22} />
        </Box>
        <Box>
          <Heading size="lg" fontWeight="900" color={textDark}>Employee Insights</Heading>
          <Text fontSize="sm" color={textMuted} fontWeight="600">
            Company-wide performance scores across quizzes, courses, and compliance.
          </Text>
        </Box>
      </Flex>

      {/* Summary cards */}
      <Grid templateColumns={{ base: 'repeat(2,1fr)', md: 'repeat(4,1fr)' }} gap={4} mb={8}>
        {[
          { label: 'Avg Overall Score', value: avg('overallScore'), color: 'purple' },
          { label: 'Avg Quiz Score',    value: avg('quizScore'),    color: 'blue'   },
          { label: 'Avg Completion',    value: avg('completionScore'), color: 'teal' },
          { label: 'Avg Compliance',    value: avg('complianceScore'), color: 'green'},
        ].map(({ label, value, color }) => (
          <Box
            key={label}
            bg={cardBg} border="1px solid" borderColor={cardBorder}
            borderRadius="2xl" p={5} textAlign="center"
          >
            <Text fontSize="3xl" fontWeight="900" color={`${color}.500`}>{value}%</Text>
            <Text fontSize="xs" color={textMuted} fontWeight="700" mt={1}>{label}</Text>
          </Box>
        ))}
      </Grid>

      {/* Filters */}
      <Flex gap={3} mb={5} wrap="wrap" align="center">
        <AntInput
          allowClear
          prefix={<Search size={15} style={{ opacity: 0.55 }} />}
          placeholder="Search by name or email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: 280 }}
        />
        <AntSelect
          allowClear
          showSearch
          placeholder="All Departments"
          value={deptFilter || undefined}
          onChange={val => setDeptFilter(val || '')}
          style={{ width: 220 }}
          options={departments.map(d => ({ value: d, label: d }))}
        />
      </Flex>

      <Box bg={cardBg} border="1px solid" borderColor={cardBorder} borderRadius="2xl" overflow="hidden" boxShadow="sm">
        <AntTable
          rowKey="userId"
          loading={isLoading}
          dataSource={filtered}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          scroll={{ x: 800 }}
          locale={{ emptyText: 'No employees found.' }}
          columns={[
            {
              title: 'Employee',
              dataIndex: 'fullName',
              key: 'fullName',
              sorter: (a, b) => (a.fullName || '').localeCompare(b.fullName || ''),
              render: (_, emp) => (
                <Box>
                  <Text fontWeight="700" color={textDark} fontSize="sm">{emp.fullName}</Text>
                  <Text fontSize="xs" color={textMuted}>{emp.email}</Text>
                </Box>
              ),
            },
            {
              title: 'Department',
              dataIndex: 'department',
              key: 'department',
              render: (dept) => (
                <Badge borderRadius="full" px={2} fontSize="xs">
                  {dept || 'General'}
                </Badge>
              ),
            },
            {
              title: 'Quiz (30%)',
              dataIndex: 'quizScore',
              key: 'quizScore',
              sorter: (a, b) => (a.quizScore || 0) - (b.quizScore || 0),
              render: (score) => <ScoreCell score={score} />,
            },
            {
              title: 'Completion (40%)',
              dataIndex: 'completionScore',
              key: 'completionScore',
              sorter: (a, b) => (a.completionScore || 0) - (b.completionScore || 0),
              render: (score) => <ScoreCell score={score} />,
            },
            {
              title: 'Compliance (30%)',
              dataIndex: 'complianceScore',
              key: 'complianceScore',
              sorter: (a, b) => (a.complianceScore || 0) - (b.complianceScore || 0),
              render: (score) => <ScoreCell score={score} />,
            },
            {
              title: 'Overall Score',
              dataIndex: 'overallScore',
              key: 'overallScore',
              sorter: (a, b) => (a.overallScore || 0) - (b.overallScore || 0),
              render: (score) => (
                <Badge
                  colorScheme={scoreColor(score)}
                  fontSize="sm" fontWeight="900"
                  borderRadius="full" px={3} py={1}
                >
                  {score}%
                </Badge>
              ),
            },
            {
              title: 'AI Summary',
              key: 'action',
              render: (_, emp) => (
                <Button
                  size="xs"
                  variant="crmSecondary"
                  leftIcon={<FaRobot />}
                  onClick={() => openSummary(emp)}
                >
                  Summary
                </Button>
              ),
            },
          ]}
        />
      </Box>

      {/* AI Summary Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="lg" isCentered>
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="2xl" mx={4}>
          <ModalHeader>
            <Flex align="center" gap={2}>
              <FaRobot color="#7c3aed" />
              <Text fontWeight="900" fontSize="md">AI Summary — {selectedEmp?.fullName}</Text>
            </Flex>
            <Text fontSize="xs" color={textMuted} fontWeight="600" mt={1}>
              {selectedEmp?.department || 'General'} · Overall Score: {selectedEmp?.overallScore}%
            </Text>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            {summaryLoading ? (
              <Flex align="center" gap={3} py={4}>
                <Spinner color="purple.500" />
                <Text fontSize="sm" color={textMuted}>Generating summary from course and quiz data...</Text>
              </Flex>
            ) : (
              <Box bg={summaryBoxBg} borderRadius="xl" p={5}>
                <Text fontSize="sm" lineHeight={1.9} color={summaryTextColor} fontWeight="500">
                  {empSummary}
                </Text>
              </Box>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default EmployeeInsights;
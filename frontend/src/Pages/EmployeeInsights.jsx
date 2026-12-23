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
import { Search, Award, HelpCircle, BookOpen, ShieldCheck } from 'lucide-react';
import axios from 'axios';
import PageHeader from '../components/shared/PageHeader';
import KPICard from '../components/shared/KPICard';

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
  const [tablePage, setTablePage] = useState(1);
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
    setTablePage(1);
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
      <PageHeader
        icon={<FaChartLine size={22} />}
        title="Employee Insights"
        subtitle="Company-wide performance scores across quizzes, courses, and compliance."
        mb={8}
      />

      {/* Summary cards */}
      <Grid templateColumns={{ base: 'repeat(1,1fr)', sm: 'repeat(2,1fr)', xl: 'repeat(4,1fr)' }} gap={5} mb={8}>
        <KPICard
          accent="#7C6FF7"
          glowColor="#7C6FF7"
          iconBgColor="rgba(124, 111, 247, 0.14)"
          iconColor="#7C6FF7"
          icon={Award}
          title="Avg Overall Score"
          value={`${avg('overallScore')}%`}
          subtext={`${employees.length} evaluated employees`}
          ringPercent={avg('overallScore')}
        />
        <KPICard
          accent="#3B82F6"
          glowColor="#3B82F6"
          iconBgColor="rgba(59, 130, 246, 0.14)"
          iconColor="#3B82F6"
          icon={HelpCircle}
          title="Avg Quiz Score"
          value={`${avg('quizScore')}%`}
          subtext="30% weightage"
          ringPercent={avg('quizScore')}
        />
        <KPICard
          accent="#14B8A6"
          glowColor="#14B8A6"
          iconBgColor="rgba(20, 184, 166, 0.14)"
          iconColor="#14B8A6"
          icon={BookOpen}
          title="Avg Completion"
          value={`${avg('completionScore')}%`}
          subtext="40% weightage"
          ringPercent={avg('completionScore')}
        />
        <KPICard
          accent="#10B981"
          glowColor="#10B981"
          iconBgColor="rgba(16, 185, 129, 0.14)"
          iconColor="#10B981"
          icon={ShieldCheck}
          title="Avg Compliance"
          value={`${avg('complianceScore')}%`}
          subtext="30% weightage"
          ringPercent={avg('complianceScore')}
        />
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
          pagination={{
            current: tablePage,
            pageSize: 10,
            showSizeChanger: false,
            onChange: (p) => setTablePage(p),
          }}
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
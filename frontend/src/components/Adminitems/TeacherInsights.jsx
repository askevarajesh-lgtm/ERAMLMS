/* eslint-disable */
/* eslint-disable no-restricted-globals, no-undef */
import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Flex,
  Grid,
  Heading,
  Text,
  Spinner,
  SimpleGrid,
  Badge,
  Avatar,
  VStack,
  HStack,
  Button,
  IconButton,
  Progress,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  Icon,
  useColorModeValue,
} from "@chakra-ui/react";
import { RepeatIcon } from "@chakra-ui/icons";
import { Input as AntInput, Select as AntSelect, Table as AntTable } from "antd";
import axios from "axios";
import { FaChalkboardTeacher, FaGraduationCap } from "react-icons/fa";
import { FiUsers, FiClock, FiCheckCircle, FiCalendar, FiExternalLink, FiEye } from "react-icons/fi";
import { BookOpen, Mic, Search, Users, CheckCircle2, LayoutGrid, List } from "lucide-react";
import { useModalToast } from "../../context/GlobalModalToast";
import PageHeader from "../shared/PageHeader";
import KPICard from "../shared/KPICard";

const TeacherInsights = () => {
  const [insights, setInsights] = useState([]);
  const { toast, confirm } = useModalToast();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState("card"); // "card" | "list"
  const [instructorSearch, setInstructorSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [tablePage, setTablePage] = useState(1);
  const [selectedTeacherId, setSelectedTeacherId] = useState(null);
  const [detailSearch, setDetailSearch] = useState("");
  const { isOpen: isDetailOpen, onOpen: onDetailOpen, onClose: onDetailClose } = useDisclosure();

  const fetchInsights = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/reports/teacher-insights`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setInsights(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to load teacher insights", err);
      toast({
        title: "Load Error",
        description: "Failed to fetch instructor insights.",
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      if (isRefresh) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  useEffect(() => {
    setTablePage(1);
  }, [instructorSearch, deptFilter]);

  const openTeacherDetail = (teacherId) => {
    setSelectedTeacherId(teacherId);
    setDetailSearch("");
    onDetailOpen();
  };

  const textMain = "app.text";
  const textSub = "app.textMuted";
  const cardBg = "app.surface";
  const raisedBg = "app.raised";
  const cardBorder = "app.border";
  const primaryTint = "app.primaryTint";
  const primaryColor = "app.primary";
  const sessionTint = useColorModeValue("blue.50", "rgba(66, 153, 225, 0.14)");
  const sessionBorder = useColorModeValue("blue.100", "rgba(66, 153, 225, 0.28)");

  const departments = [...new Set(insights.map((t) => t.department).filter(Boolean))];

  const filteredInsights = insights.filter((t) => {
    const q = instructorSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (t.teacherName || "").toLowerCase().includes(q) ||
      (t.teacherEmail || "").toLowerCase().includes(q);
    const matchesDept = !deptFilter || t.department === deptFilter;
    return matchesQuery && matchesDept;
  });

  const selectedTeacher = insights.find((t) => t.teacherId === selectedTeacherId) || null;
  const selectedEnrollments = (selectedTeacher?.enrollmentDetails || []).filter((e) => {
    const studentName = e.userId?.fullName || "";
    const courseTitle = e.courseId?.title || "";
    const q = detailSearch.trim().toLowerCase();
    return !q || studentName.toLowerCase().includes(q) || courseTitle.toLowerCase().includes(q);
  });

  const totalInstructors = insights.length;
  const totalCourses = insights.reduce((sum, t) => sum + (t.totalCourses || 0), 0);
  const totalEmployees = insights.reduce((sum, t) => sum + (t.studentsAssigned || 0), 0);
  const avgCompliance = totalInstructors
    ? Math.round(
        insights.reduce((sum, t) => sum + (t.compliance?.completionRate || 0), 0) / totalInstructors
      )
    : 0;

  return (
    <Box w="full" pb={10} color={textMain}>
      {/* Page Header */}
      <PageHeader
        icon={<FaChalkboardTeacher size={22} />}
        title="Instructor Insights & Compliance"
        subtitle="Drill down into instructor performance, course portfolios, live sessions, and employee compliance."
        mb={8}
        actions={
          <Button
            leftIcon={<RepeatIcon />}
            size="sm"
            variant="crmSecondary"
            borderRadius="xl"
            onClick={() => fetchInsights(true)}
            isLoading={refreshing}
            loadingText="Refreshing..."
          >
            Refresh Insights
          </Button>
        }
      />

      {/* Summary KPI Strip */}
      <Grid templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", xl: "repeat(4, 1fr)" }} gap={5} mb={6}>
        <KPICard
          accent="#7C6FF7"
          glowColor="#7C6FF7"
          iconBgColor="rgba(124, 111, 247, 0.14)"
          iconColor="#7C6FF7"
          icon={FaChalkboardTeacher}
          title="Total Instructors"
          value={totalInstructors}
          subtext="Active faculty"
        />
        <KPICard
          accent="#3B82F6"
          glowColor="#3B82F6"
          iconBgColor="rgba(59, 130, 246, 0.14)"
          iconColor="#3B82F6"
          icon={BookOpen}
          title="Published Courses"
          value={totalCourses}
          subtext="Across portfolios"
        />
        <KPICard
          accent="#14B8A6"
          glowColor="#14B8A6"
          iconBgColor="rgba(20, 184, 166, 0.14)"
          iconColor="#14B8A6"
          icon={Users}
          title="Assigned Employees"
          value={totalEmployees}
          subtext="Active learners"
        />
        <KPICard
          accent="#10B981"
          glowColor="#10B981"
          iconBgColor="rgba(16, 185, 129, 0.14)"
          iconColor="#10B981"
          icon={CheckCircle2}
          title="Avg Compliance Rate"
          value={`${avgCompliance}%`}
          subtext="Completion average"
          ringPercent={avgCompliance}
        />
      </Grid>

      {/* Search, Filter & View Switcher */}
      <Flex gap={3} mb={6} wrap="wrap" align="center" justify="space-between">
        <Flex gap={3} wrap="wrap" align="center">
          <AntInput
            allowClear
            prefix={<Search size={15} style={{ opacity: 0.55 }} />}
            placeholder="Search instructor name or email..."
            value={instructorSearch}
            onChange={(e) => setInstructorSearch(e.target.value)}
            style={{ width: 280 }}
          />
          <AntSelect
            allowClear
            showSearch
            placeholder="All Departments"
            value={deptFilter || undefined}
            onChange={(val) => setDeptFilter(val || "")}
            style={{ width: 220 }}
            options={departments.map((d) => ({ value: d, label: d }))}
          />
        </Flex>

        <HStack spacing={3}>
          <Text fontSize="xs" fontWeight="700" color={textSub}>
            Showing {filteredInsights.length} of {insights.length}
          </Text>
          <HStack
            bg={cardBg}
            p={1}
            borderRadius="xl"
            border="1px solid"
            borderColor={cardBorder}
            spacing={1}
          >
            <IconButton
              aria-label="Card view"
              icon={<LayoutGrid size={15} />}
              size="xs"
              borderRadius="lg"
              variant={viewMode === "card" ? "crmPrimary" : "ghost"}
              onClick={() => setViewMode("card")}
            />
            <IconButton
              aria-label="List view"
              icon={<List size={15} />}
              size="xs"
              borderRadius="lg"
              variant={viewMode === "list" ? "crmPrimary" : "ghost"}
              onClick={() => setViewMode("list")}
            />
          </HStack>
        </HStack>
      </Flex>

      {loading ? (
        <Flex justify="center" align="center" minH="320px" direction="column" gap={3}>
          <Spinner size="xl" color="purple.500" thickness="4px" />
          <Text fontSize="xs" fontWeight="700" color={textSub} letterSpacing="0.5px">
            LOADING INSTRUCTOR TELEMETRY...
          </Text>
        </Flex>
      ) : filteredInsights.length === 0 ? (
        <Flex
          justify="center"
          align="center"
          minH="240px"
          bg={cardBg}
          borderRadius="3xl"
          border="1px dashed"
          borderColor={cardBorder}
          p={8}
          direction="column"
          gap={2}
        >
          <Box p={3} borderRadius="2xl" bg={primaryTint} color={primaryColor}>
            <FaChalkboardTeacher size={24} />
          </Box>
          <Text fontWeight="800" color={textMain} fontSize="sm">
            No Instructors Found
          </Text>
          <Text fontSize="xs" color={textSub}>
            {insights.length === 0
              ? "No instructor insights data is available yet."
              : "Try adjusting your search query or department filter."}
          </Text>
        </Flex>
      ) : viewMode === "card" ? (
        /* 2-COLUMN COMPACT CARD VIEW */
        <SimpleGrid columns={{ base: 1, xl: 2 }} spacing={5}>
          {filteredInsights.map((teacher, idx) => {
            const complianceRate = teacher.compliance?.completionRate || 0;
            const accents = [
              { color: "#7C6FF7", glow: "rgba(124, 111, 247, 0.32)", tint: "rgba(124, 111, 247, 0.16)" },
              { color: "#3B82F6", glow: "rgba(59, 130, 246, 0.32)", tint: "rgba(59, 130, 246, 0.16)" },
              { color: "#10B981", glow: "rgba(16, 185, 129, 0.32)", tint: "rgba(16, 185, 129, 0.16)" },
              { color: "#F59E0B", glow: "rgba(245, 158, 11, 0.32)", tint: "rgba(245, 158, 11, 0.16)" },
            ];
            const theme = accents[idx % accents.length];
            return (
              <Box
                key={teacher.teacherId}
                bg={cardBg}
                p={5}
                borderRadius="2xl"
                boxShadow="0 4px 20px rgba(15, 23, 42, 0.04)"
                border="1px solid"
                borderColor={cardBorder}
                position="relative"
                overflow="hidden"
                transition="all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
                _hover={{ transform: "translateY(-3px)", boxShadow: "0 14px 30px rgba(15, 23, 42, 0.08)", borderColor: theme.color }}
              >
                <Box
                  position="absolute"
                  top="-35px"
                  right="-35px"
                  w="120px"
                  h="120px"
                  borderRadius="full"
                  bg={theme.glow}
                  filter="blur(24px)"
                  opacity={0.38}
                  pointerEvents="none"
                />

                <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={3} mb={4} position="relative" zIndex={1}>
                  <HStack spacing={3.5} minW={0} flex={1}>
                    <Avatar
                      size="md"
                      name={teacher.teacherName}
                      bg={`linear-gradient(135deg, ${theme.color} 0%, #5B52D6 100%)`}
                      color="white"
                      fontWeight="800"
                      boxShadow={`0 0 0 3px ${theme.tint}`}
                    />
                    <Box minW={0} flex={1}>
                      <HStack spacing={2} align="center" wrap="wrap">
                        <Heading size="sm" fontWeight="800" color={textMain} isTruncated>
                          {teacher.teacherName}
                        </Heading>
                        <Badge
                          colorScheme="purple"
                          variant="subtle"
                          borderRadius="full"
                          px={2.5}
                          py={0.5}
                          fontSize="9px"
                          fontWeight="800"
                        >
                          {teacher.department || "Global"}
                        </Badge>
                      </HStack>
                      <Text fontSize="xs" fontWeight="600" color={textSub} isTruncated mt={0.5}>
                        {teacher.teacherEmail}
                      </Text>
                    </Box>
                  </HStack>

                  <Button
                    size="xs"
                    variant="crmPrimary"
                    leftIcon={<FiEye size={13} />}
                    borderRadius="xl"
                    px={3.5}
                    h="30px"
                    flexShrink={0}
                    onClick={() => openTeacherDetail(teacher.teacherId)}
                  >
                    View Details
                  </Button>
                </Flex>

                <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3} position="relative" zIndex={1}>
                  <Box bg={raisedBg} border="1px solid" borderColor={cardBorder} borderRadius="xl" px={3.5} py={2.5}>
                    <Text fontSize="9px" color={textSub} fontWeight="800" letterSpacing="0.6px">
                      COURSES
                    </Text>
                    <HStack spacing={2} mt={1.5}>
                      <Flex w="24px" h="24px" borderRadius="lg" bg="rgba(124, 111, 247, 0.14)" color="#7C6FF7" align="center" justify="center">
                        <Icon as={FaGraduationCap} boxSize={3} />
                      </Flex>
                      <Text fontWeight="800" fontSize="md" lineHeight="1" color={textMain}>
                        {teacher.totalCourses}
                      </Text>
                    </HStack>
                  </Box>

                  <Box bg={raisedBg} border="1px solid" borderColor={cardBorder} borderRadius="xl" px={3.5} py={2.5}>
                    <Text fontSize="9px" color={textSub} fontWeight="800" letterSpacing="0.6px">
                      EMPLOYEES
                    </Text>
                    <HStack spacing={2} mt={1.5}>
                      <Flex w="24px" h="24px" borderRadius="lg" bg="rgba(59, 130, 246, 0.14)" color="#3B82F6" align="center" justify="center">
                        <Icon as={FiUsers} boxSize={3} />
                      </Flex>
                      <Text fontWeight="800" fontSize="md" lineHeight="1" color={textMain}>
                        {teacher.studentsAssigned}
                      </Text>
                    </HStack>
                  </Box>

                  <Box bg={raisedBg} border="1px solid" borderColor={cardBorder} borderRadius="xl" px={3.5} py={2.5}>
                    <Text fontSize="9px" color={textSub} fontWeight="800" letterSpacing="0.6px">
                      COMPLIANCE
                    </Text>
                    <HStack spacing={2} mt={1.5}>
                      <Flex w="24px" h="24px" borderRadius="lg" bg="rgba(16, 185, 129, 0.14)" color="#10B981" align="center" justify="center">
                        <Icon as={FiCheckCircle} boxSize={3} />
                      </Flex>
                      <Text fontWeight="800" fontSize="md" lineHeight="1" color={textMain}>
                        {complianceRate}%
                      </Text>
                    </HStack>
                    <Progress
                      value={complianceRate}
                      size="xs"
                      colorScheme={complianceRate >= 80 ? "green" : complianceRate >= 40 ? "orange" : "purple"}
                      borderRadius="full"
                      mt={2}
                    />
                  </Box>
                </SimpleGrid>

                <Flex justify="space-between" align="center" mt={4} pt={3} borderTop="1px solid" borderColor={cardBorder} position="relative" zIndex={1} wrap="wrap" gap={2}>
                  <Flex align="center" gap={1.5} bg={theme.tint} color={theme.color} px={2.5} py={1} borderRadius="lg" fontSize="11px" fontWeight="700">
                    <Mic size={12} />
                    <Text>{teacher.activeLiveSessions} Live Sessions</Text>
                  </Flex>
                  <Text fontSize="xs" color={textSub} fontWeight="600">
                    {teacher.enrollmentDetails?.length || 0} Enrollment Records
                  </Text>
                </Flex>
              </Box>
            );
          })}
        </SimpleGrid>
      ) : (
        /* LIST VIEW (ANT DESIGN TABLE) */
        <Box bg={cardBg} border="1px solid" borderColor={cardBorder} borderRadius="2xl" overflow="hidden" boxShadow="sm">
          <AntTable
            rowKey="teacherId"
            dataSource={filteredInsights}
            pagination={{
              current: tablePage,
              pageSize: 10,
              showSizeChanger: false,
              onChange: (p) => setTablePage(p),
            }}
            scroll={{ x: 850 }}
            locale={{ emptyText: "No instructors found." }}
            columns={[
              {
                title: "Instructor",
                dataIndex: "teacherName",
                key: "teacherName",
                sorter: (a, b) => (a.teacherName || "").localeCompare(b.teacherName || ""),
                render: (_, t) => (
                  <HStack spacing={3}>
                    <Avatar
                      size="sm"
                      name={t.teacherName}
                      bgGradient="linear(to-br, purple.500, blue.500)"
                      color="white"
                    />
                    <Box>
                      <Text fontWeight="700" fontSize="sm" color={textMain}>
                        {t.teacherName}
                      </Text>
                      <Text fontSize="xs" color={textSub}>
                        {t.teacherEmail}
                      </Text>
                    </Box>
                  </HStack>
                ),
              },
              {
                title: "Department",
                dataIndex: "department",
                key: "department",
                render: (dept) => (
                  <Badge colorScheme="purple" variant="subtle" borderRadius="full" px={2.5} fontSize="10px">
                    {dept || "Global"}
                  </Badge>
                ),
              },
              {
                title: "Courses",
                dataIndex: "totalCourses",
                key: "totalCourses",
                sorter: (a, b) => (a.totalCourses || 0) - (b.totalCourses || 0),
                render: (val) => (
                  <Text fontWeight="800" fontSize="sm" color={textMain}>
                    {val}
                  </Text>
                ),
              },
              {
                title: "Employees",
                dataIndex: "studentsAssigned",
                key: "studentsAssigned",
                sorter: (a, b) => (a.studentsAssigned || 0) - (b.studentsAssigned || 0),
                render: (val) => (
                  <Text fontWeight="800" fontSize="sm" color={textMain}>
                    {val}
                  </Text>
                ),
              },
              {
                title: "Live Sessions",
                dataIndex: "activeLiveSessions",
                key: "activeLiveSessions",
                render: (val) => (
                  <Badge colorScheme="blue" variant="subtle" borderRadius="full" px={2.5} fontSize="10px">
                    {val} Scheduled
                  </Badge>
                ),
              },
              {
                title: "Compliance",
                key: "compliance",
                sorter: (a, b) => (a.compliance?.completionRate || 0) - (b.compliance?.completionRate || 0),
                render: (_, t) => {
                  const rate = t.compliance?.completionRate || 0;
                  return (
                    <Box minW="110px">
                      <Text fontSize="xs" fontWeight="800" color={textMain} mb={1}>
                        {rate}%
                      </Text>
                      <Progress
                        value={rate}
                        size="xs"
                        colorScheme={rate >= 80 ? "green" : rate >= 40 ? "orange" : "purple"}
                        borderRadius="full"
                      />
                    </Box>
                  );
                },
              },
              {
                title: "Actions",
                key: "actions",
                align: "right",
                render: (_, t) => (
                  <Button
                    size="xs"
                    variant="crmPrimary"
                    leftIcon={<FiEye size={13} />}
                    borderRadius="lg"
                    onClick={() => openTeacherDetail(t.teacherId)}
                  >
                    View Details
                  </Button>
                ),
              },
            ]}
          />
        </Box>
      )}

      {/* INSTRUCTOR DETAIL MODAL */}
      <Modal isOpen={isDetailOpen} onClose={onDetailClose} size="6xl" scrollBehavior="inside">
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="3xl" bg={cardBg} color={textMain} p={2}>
          <ModalHeader pb={3} borderBottom="1px solid" borderColor={cardBorder}>
            {selectedTeacher && (
              <Flex justify="space-between" align="center" wrap="wrap" gap={4} pr={8}>
                <HStack spacing={4}>
                  <Avatar
                    size="md"
                    name={selectedTeacher.teacherName}
                    bgGradient="linear(to-br, purple.500, blue.500)"
                    color="white"
                    fontWeight="800"
                  />
                  <Box>
                    <HStack spacing={2}>
                      <Heading size="md" fontWeight="850" color={textMain}>
                        {selectedTeacher.teacherName}
                      </Heading>
                      <Badge colorScheme="purple" variant="subtle" borderRadius="full" px={2.5} fontSize="10px">
                        {selectedTeacher.department || "Global"}
                      </Badge>
                    </HStack>
                    <Text fontSize="xs" fontWeight="600" color={textSub}>
                      {selectedTeacher.teacherEmail}
                    </Text>
                  </Box>
                </HStack>

                <HStack spacing={3} wrap="wrap">
                  <Badge colorScheme="purple" variant="subtle" borderRadius="xl" px={3} py={1.5} fontSize="xs">
                    {selectedTeacher.totalCourses} Courses
                  </Badge>
                  <Badge colorScheme="blue" variant="subtle" borderRadius="xl" px={3} py={1.5} fontSize="xs">
                    {selectedTeacher.studentsAssigned} Employees
                  </Badge>
                  <Badge colorScheme="green" variant="subtle" borderRadius="xl" px={3} py={1.5} fontSize="xs">
                    {selectedTeacher.compliance?.completionRate || 0}% Compliance
                  </Badge>
                </HStack>
              </Flex>
            )}
          </ModalHeader>
          <ModalCloseButton mt={2} mr={2} />

          <ModalBody py={6}>
            {selectedTeacher && (
              <VStack spacing={6} align="stretch">
                {/* Course Portfolio & Student Compliance */}
                <Flex direction={{ base: "column", lg: "row" }} gap={6}>
                  {/* Courses List */}
                  <Box flex={1} minW={{ lg: "260px" }}>
                    <Text fontWeight="800" fontSize="10px" color={textSub} mb={3} letterSpacing="0.5px" textTransform="uppercase">
                      Active Courses ({selectedTeacher.courses.length})
                    </Text>
                    <VStack align="stretch" spacing={2.5}>
                      {selectedTeacher.courses.length > 0 ? (
                        selectedTeacher.courses.map((c) => (
                          <Flex
                            key={c._id}
                            p={3.5}
                            bg={raisedBg}
                            border="1px solid"
                            borderColor={cardBorder}
                            borderRadius="xl"
                            justify="space-between"
                            align="center"
                            gap={2}
                          >
                            <Text fontWeight="750" fontSize="xs" color={textMain} noOfLines={1}>
                              {c.title}
                            </Text>
                            <Badge
                              colorScheme={c.isInviteOnly ? "orange" : "green"}
                              variant="subtle"
                              borderRadius="full"
                              px={2.5}
                              fontSize="9px"
                              fontWeight="800"
                              flexShrink={0}
                            >
                              {c.isInviteOnly ? "Private" : "Public"}
                            </Badge>
                          </Flex>
                        ))
                      ) : (
                        <Box p={4} bg={raisedBg} borderRadius="xl" border="1px dashed" borderColor={cardBorder}>
                          <Text fontSize="xs" color={textSub} fontStyle="italic">
                            No courses published yet.
                          </Text>
                        </Box>
                      )}
                    </VStack>
                  </Box>

                  {/* Student Compliance Data Table */}
                  <Box flex={2}>
                    <Flex justify="space-between" align="center" mb={3} wrap="wrap" gap={2}>
                      <Text fontWeight="800" fontSize="10px" color={textSub} letterSpacing="0.5px" textTransform="uppercase">
                        Enrolled Employee Compliance ({selectedTeacher.studentsAssigned} employees · {selectedTeacher.enrollmentDetails.length} records)
                      </Text>
                      <AntInput
                        allowClear
                        size="small"
                        prefix={<Search size={13} style={{ opacity: 0.55 }} />}
                        placeholder="Search name or course..."
                        value={detailSearch}
                        onChange={(e) => setDetailSearch(e.target.value)}
                        style={{ width: 210 }}
                      />
                    </Flex>
                    <Box overflowX="auto" border="1px solid" borderColor={cardBorder} borderRadius="2xl" bg={cardBg}>
                      <AntTable
                        rowKey="_id"
                        size="small"
                        dataSource={selectedEnrollments}
                        pagination={{ pageSize: 10, showSizeChanger: false }}
                        locale={{ emptyText: "No student enrollments found." }}
                        columns={[
                          {
                            title: "Employee",
                            key: "employee",
                            render: (_, e) => (
                              <Text fontWeight="750" fontSize="xs" color={textMain}>
                                {e.userId?.fullName || "Unknown"}
                              </Text>
                            ),
                          },
                          {
                            title: "Course",
                            key: "course",
                            render: (_, e) => (
                              <Text fontSize="xs" color={textSub}>
                                {e.courseId?.title}
                              </Text>
                            ),
                          },
                          {
                            title: "Status",
                            key: "status",
                            render: (_, e) => (
                              <Badge
                                borderRadius="full"
                                px={2.5}
                                py={0.5}
                                fontSize="9px"
                                fontWeight="800"
                                colorScheme={
                                  e.status === "Completed"
                                    ? "green"
                                    : e.status === "In Progress"
                                    ? "orange"
                                    : "gray"
                                }
                              >
                                {e.status}
                              </Badge>
                            ),
                          },
                          {
                            title: "Due Date",
                            key: "dueDate",
                            render: (_, e) => {
                              const isOverdue =
                                e.dueDate && new Date() > new Date(e.dueDate) && e.status !== "Completed";
                              return (
                                <Text
                                  fontSize="xs"
                                  color={isOverdue ? "red.500" : textSub}
                                  fontWeight={isOverdue ? "700" : "500"}
                                >
                                  {e.dueDate ? new Date(e.dueDate).toLocaleDateString() : "None"}
                                </Text>
                              );
                            },
                          },
                        ]}
                      />
                    </Box>
                  </Box>
                </Flex>

                {/* Live Training Sessions */}
                <Box pt={4} borderTop="1px solid" borderColor={cardBorder}>
                  <Flex align="center" justify="space-between" mb={3}>
                    <HStack spacing={2}>
                      <Box p={1.5} borderRadius="lg" bg={sessionTint} border="1px solid" borderColor={sessionBorder} color="blue.500" display="flex">
                        <Mic size={14} />
                      </Box>
                      <Text fontWeight="800" fontSize="xs" color={textMain} textTransform="uppercase" letterSpacing="0.5px">
                        Live Training Sessions ({selectedTeacher.activeLiveSessions})
                      </Text>
                    </HStack>
                  </Flex>

                  {selectedTeacher.liveSessions.length > 0 ? (
                    <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                      {selectedTeacher.liveSessions.map((ls) => (
                        <Box
                          key={ls._id}
                          p={4}
                          border="1px solid"
                          borderColor={cardBorder}
                          borderRadius="2xl"
                          bg={raisedBg}
                        >
                          <Flex justify="space-between" align="center" mb={2.5}>
                            <Badge colorScheme="blue" borderRadius="full" px={2.5} fontSize="9px" fontWeight="800">
                              {ls.targetSector}
                            </Badge>
                            <HStack color={textSub} fontSize="xs" fontWeight="600">
                              <Icon as={FiClock} />
                              <Text>{ls.duration}m</Text>
                            </HStack>
                          </Flex>
                          <Heading size="sm" fontWeight="800" color={textMain} mb={1}>
                            {ls.title}
                          </Heading>
                          <HStack color={textSub} fontSize="xs" mb={3}>
                            <Icon as={FiCalendar} />
                            <Text>{new Date(ls.scheduledAt).toLocaleString()}</Text>
                          </HStack>
                          <HStack spacing={2} mt={3}>
                            <Button
                              size="xs"
                              colorScheme="blue"
                              variant="outline"
                              borderRadius="lg"
                              rightIcon={<FiExternalLink />}
                              as="a"
                              href={ls.meetingLink.startsWith("http") ? ls.meetingLink : `https://${ls.meetingLink}`}
                              target="_blank"
                            >
                              Join Meeting
                            </Button>
                            <Button
                              size="xs"
                              colorScheme="red"
                              variant="ghost"
                              borderRadius="lg"
                              onClick={async () => {
                                const _c = await confirm({
                                  title: "Confirm",
                                  description: "Are you sure you want to cancel this live session?",
                                  status: "warning",
                                });
                                if (!_c) return;
                                try {
                                  const token = JSON.parse(localStorage.getItem("user"))?.token || "";
                                  await axios.delete(`${process.env.REACT_APP_API_URL}/api/livesessions/${ls._id}`, {
                                    headers: { Authorization: `Bearer ${token}` },
                                  });
                                  fetchInsights(true);
                                } catch (err) {
                                  toast({
                                    title: err.response?.data?.message || "Failed to cancel live session",
                                    status: "info",
                                  });
                                }
                              }}
                            >
                              Cancel Session
                            </Button>
                          </HStack>
                        </Box>
                      ))}
                    </SimpleGrid>
                  ) : (
                    <Box p={4} bg={raisedBg} borderRadius="2xl" border="1px dashed" borderColor={cardBorder}>
                      <Text fontSize="xs" color={textSub} fontStyle="italic">
                        No active live sessions scheduled.
                      </Text>
                    </Box>
                  )}
                </Box>
              </VStack>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default TeacherInsights;

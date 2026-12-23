/* eslint-disable no-restricted-globals, no-undef */
import React, { useEffect, useState } from "react";
import { Select as AntSelect, DatePicker, Table as AntTable, Tag as AntTag } from "antd";
import dayjs from "dayjs";
import {
  Box,
  Button,
  IconButton,
  Flex,
  Grid,
  Heading,
  Text,
  VStack,
  HStack,
  Avatar,
  Badge,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  FormControl,
  FormLabel,
  Input,
  InputGroup,
  InputLeftElement,
  Textarea,
  useDisclosure,
  Progress,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Checkbox,
  CheckboxGroup,
  Stack,
  Spinner,
  Icon,
  SimpleGrid
} from "@chakra-ui/react";
import { RepeatIcon, AddIcon } from "@chakra-ui/icons";
import { FaClock, FaUsers } from "react-icons/fa";
import { Users, BarChart3, BookOpen, ClipboardList, UserCheck, Trash2, Layers, CheckCircle2, Award, Search } from "lucide-react";
import KPICard from "../shared/KPICard";

import axios from "axios";
import { useModalToast } from "../../context/GlobalModalToast";
import PageHeader from "../shared/PageHeader";

const ProjectGroups = () => {
  const [groups, setGroups] = useState([]);
  const [courses, setCourses] = useState([]);
  const [bundles, setBundles] = useState([]);

  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  
  // Modals state
  const { isOpen: isCreateOpen, onOpen: onCreateOpen, onClose: onCreateClose } = useDisclosure();
  const { isOpen: isAssignOpen, onOpen: onAssignOpen, onClose: onAssignClose } = useDisclosure();
  const { isOpen: isMembersOpen, onOpen: onMembersOpen, onClose: onMembersClose } = useDisclosure();
  
  // Active selected Group for action modals
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [activeGroupProgress, setActiveGroupProgress] = useState(null);
  
  // Forms state
  const [newGroupForm, setNewGroupForm] = useState({ name: "", description: "" });
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);
  const [selectedBundleIds, setSelectedBundleIds] = useState([]);
  const [dueDate, setDueDate] = useState("");
  
  const [selectedMemberPairs, setSelectedMemberPairs] = useState([]);
  const [searchUser, setSearchUser] = useState("");
  const [complianceSearch, setComplianceSearch] = useState("");

  const { toast } = useModalToast();

  useEffect(() => {
    fetchInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchInitialData = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      const [groupsRes, coursesRes, bundlesRes, usersRes] = await Promise.all([
        axios.get(`${process.env.REACT_APP_API_URL}/api/project-groups`, config),
        axios.get(`${process.env.REACT_APP_API_URL}/api/courses`, config),
        axios.get(`${process.env.REACT_APP_API_URL}/api/courses/bundles`, config),
        axios.get(`${process.env.REACT_APP_API_URL}/api/auth`, config)
      ]);

      const fetchedGroups = Array.isArray(groupsRes.data) ? groupsRes.data : (groupsRes.data?.groups || []);
      setGroups(fetchedGroups);
      setCourses(coursesRes.data?.course || coursesRes.data?.courses || (Array.isArray(coursesRes.data) ? coursesRes.data : []));
      setBundles(Array.isArray(bundlesRes.data) ? bundlesRes.data : (bundlesRes.data?.bundles || []));
      // Filter to only display employees/students/users
      const allFetchedUsers = usersRes.data.users || usersRes.data || [];
      setAllUsers(allFetchedUsers);
      
      // Preserve currently selected group on refresh, or default to first group
      setActiveGroupProgress(prev => {
        if (fetchedGroups.length === 0) return null;
        if (prev?._id) {
          const updated = fetchedGroups.find(g => g._id === prev._id);
          if (updated) return updated;
        }
        return fetchedGroups[0];
      });
    } catch (err) {
      console.error("Failed to load project groups core data", err);
      toast({
        title: "Load Error",
        description: "Failed to fetch corporate registry data.",
        status: "error",
        duration: 4000,
        isClosable: true
      });
    } finally {
      if (isRefresh) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroupForm.name) {
      toast({ title: "Name is required", status: "warning" });
      return;
    }
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(`${process.env.REACT_APP_API_URL}/api/project-groups`, newGroupForm, config);
      toast({ title: "Group Created Successfully", status: "success", duration: 3000 });
      setNewGroupForm({ name: "", description: "" });
      onCreateClose();
      fetchInitialData();
    } catch (err) {
      toast({ title: "Failed to create group", description: err.response?.data?.message, status: "error" });
    }
  };

  const handleDeleteGroup = async (groupId) => {
    if (!window.confirm("Are you sure you want to delete this group? All user enrollments and progress logs will be permanently preserved for corporate compliance auditing.")) {
      return;
    }
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/project-groups/${groupId}`, config);
      toast({ title: "Group Deleted Successfully", description: "Audit trail and employee enrollments preserved.", status: "success" });
      fetchInitialData();
    } catch (err) {
      toast({ title: "Failed to delete group", status: "error" });
    }
  };

  const handleOpenMembersModal = (group) => {
    setSelectedGroup(group);
    const pairs = group.members ? group.members.map(m => ({
      userId: m.user?._id || m.user,
      mentorId: m.mentor?._id || m.mentor || ""
    })) : [];
    setSelectedMemberPairs(pairs);
    setSearchUser("");
    onMembersOpen();
  };

  const handleSaveMembers = async () => {
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(
        `${process.env.REACT_APP_API_URL}/api/project-groups/${selectedGroup._id}/members`,
        { memberPairs: selectedMemberPairs },
        config
      );
      toast({ title: "Group Roster updated successfully", description: "Enrolled in active courses.", status: "success" });
      onMembersClose();
      fetchInitialData();
    } catch (err) {
      toast({ title: "Failed to update members", status: "error" });
    }
  };

  const handleOpenAssignModal = (group) => {
    setSelectedGroup(group);
    
    // Pre-populate already assigned courses
    const assignedIds = group.assignedCourses ? group.assignedCourses.map(c => typeof c.courseId === 'object' ? c.courseId._id : c.courseId) : [];
    setSelectedCourseIds(assignedIds);
    setSelectedBundleIds([]);
    
    // Pre-populate due date if available on the first assigned course
    const upcomingDueDate = group.assignedCourses && group.assignedCourses.length > 0 && group.assignedCourses[0].dueDate 
      ? new Date(group.assignedCourses[0].dueDate).toISOString().split('T')[0] 
      : "";
    setDueDate(upcomingDueDate);
    
    onAssignOpen();
  };

  const handleAssignCurriculum = async () => {
    if (selectedCourseIds.length === 0 && selectedBundleIds.length === 0) {
      toast({ title: "Please select at least one course or bundle", status: "warning" });
      return;
    }
    setSyncing(true);
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const config = { headers: { Authorization: `Bearer ${token}` } };

      // Resolve bundles into course IDs
      let bundleCourseIds = [];
      selectedBundleIds.forEach(bundleId => {
        const bundle = bundles.find(b => b._id === bundleId);
        if (bundle && bundle.courses) {
          bundleCourseIds = [...bundleCourseIds, ...bundle.courses.map(c => c._id || c)];
        }
      });
      
      const allCourseIds = [...new Set([...selectedCourseIds, ...bundleCourseIds])];

      await axios.post(
        `${process.env.REACT_APP_API_URL}/api/project-groups/${selectedGroup._id}/courses`,
        { courseIds: allCourseIds, dueDate: dueDate || undefined },
        config
      );

      toast({ 
        title: "Curriculum Assigned Successfully", 
        description: `Bulk enrollments generated for all members.`, 
        status: "success" 
      });
      onAssignClose();
      fetchInitialData();
    } catch (err) {
      toast({ title: "Assignment Failed", description: err.response?.data?.message || "Internal server error", status: "error" });
    } finally {
      setSyncing(false);
    }
  };

  

  

  const employeesList = allUsers.filter(u => 
    (u.role === "employee" || u.role === "student" || u.role === "user" || u.role === "candidate") &&
    (u.fullName?.toLowerCase().includes(searchUser.toLowerCase()) || u.email?.toLowerCase().includes(searchUser.toLowerCase()))
  );

  const mentorsList = allUsers.filter(u => 
    (u.role === "instructor" || u.role === "teacher" || u.role === "admin" || u.role === "super_admin")
  );

  // Compute metrics for active progress group
  const getGroupMetrics = (group) => {
    const total = group?.members?.length || 0;
    if (total === 0) {
      return { total: 0, completed: 0, percentage: 0 };
    }
    if (!group.enrollments || group.enrollments.length === 0) {
      return { total, completed: 0, percentage: 0 };
    }
    
    // Count completed members (a member is completed if all their enrollments are 100% complete)
    let completedCount = 0;
    const totalCourses = group.assignedCourses?.length || 0;
    
    group.members.forEach(member => {
      const memberUser = member.user || member;
      const memberId = String(memberUser?._id || memberUser || '');
      const userEnrolls = (group.enrollments || []).filter(e => String(e.userId) === memberId);
      if (totalCourses > 0 && userEnrolls.length === totalCourses && userEnrolls.every(e => e.status === "Completed" || e.progress === 100)) {
        completedCount++;
      }
    });

    const totalProgress = group.enrollments.reduce((acc, curr) => acc + (curr.progress || 0), 0);
    const avgProgress = Math.round(totalProgress / group.enrollments.length);
    
    return { total, completed: completedCount, percentage: avgProgress };
  };

  const metrics = activeGroupProgress ? getGroupMetrics(activeGroupProgress) : { total: 0, completed: 0, percentage: 0 };

  const bgMain = "transparent";
  const textMain = "app.text";
  const textSub = "app.textMuted";
  const cardBg = "app.surface";
  const cardBorder = "app.border";
  const tableHeaderBg = "app.raised";
  const inputBg = "app.raised";
  const modalBg = "app.surface";

  if (loading) {
    return (
    <Flex mx="auto" w="full" justify="center" align="center" minH="100vh" direction="column" gap={4}>
        <Spinner size="xl" color="purple.500" thickness="4px" />
        <Text fontSize="xs" fontWeight="700" color="gray.500" letterSpacing="0.5px">LOADING ENTERPRISE GROUPS...</Text>
      </Flex>
    );
  }

  return (
    <Box bg={bgMain} pb={10} color={textMain}>
      <Box>
        

        <Tabs index={tabIndex} onChange={setTabIndex} variant="soft-rounded" colorScheme="purple">
          <PageHeader
            icon={<Users size={22} />}
            title="Corporate Project Groups"
            subtitle="Deploy and track targeted training curricula across specialized business squads"
            mb={6}
            actions={
              <TabList bg="app.surface" p={1.5} borderRadius="2xl" border="1px solid" borderColor="app.border" boxShadow="sm">
                <Tab fontSize="xs" fontWeight="800" px={5} py={2.5} borderRadius="xl" gap={1.5}>
                  <Users size={14} /> Manage Groups
                </Tab>
                <Tab fontSize="xs" fontWeight="800" px={5} py={2.5} borderRadius="xl" gap={1.5}>
                  <BarChart3 size={14} /> Compliance & Progress
                </Tab>
              </TabList>
            }
          />

          <TabPanels>
            {/* TAB 1: MANAGE GROUPS */}
            <TabPanel p={0}>
              <Flex justify="flex-end" mb={6}>
                <Button
                  leftIcon={<AddIcon />}
                  bgGradient="linear(to-r, purple.500, blue.500)"
                  color="white"
                  borderRadius="xl"
                  fontWeight="800"
                  fontSize="xs"
                  h="44px"
                  _hover={{ bgGradient: "linear(to-r, purple.600, blue.600)" }}
                  boxShadow="md"
                  onClick={onCreateOpen}
                >
                  Create Project Group
                </Button>
              </Flex>

              {groups.length === 0 ? (
                <Flex justify="center" align="center" minH="300px" bg={cardBg} borderRadius="3xl" border="1px dashed" borderColor={cardBorder} p={6}>
                  <VStack spacing={3}>
                    <Icon as={FaUsers} boxSize={10} color="purple.300" />
                    <Text fontWeight="bold" color={textMain}>No Project Groups Established</Text>
                    <Text fontSize="xs" color={textSub}>Establish your first group to bulk-assign courses to employees.</Text>
                  </VStack>
                </Flex>
              ) : (
                <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={6}>
                  {groups.map((group, idx) => {
                    const accents = [
                      { color: "#7C6FF7", glow: "rgba(124, 111, 247, 0.35)", tint: "rgba(124, 111, 247, 0.14)" },
                      { color: "#3B82F6", glow: "rgba(59, 130, 246, 0.35)", tint: "rgba(59, 130, 246, 0.14)" },
                      { color: "#10B981", glow: "rgba(16, 185, 129, 0.35)", tint: "rgba(16, 185, 129, 0.14)" },
                      { color: "#F59E0B", glow: "rgba(245, 158, 11, 0.35)", tint: "rgba(245, 158, 11, 0.14)" },
                    ];
                    const theme = accents[idx % accents.length];
                    return (
                    <Box
                      key={group._id}
                      bg={cardBg}
                      p={6}
                      borderRadius="2xl"
                      border="1px solid"
                      borderColor={cardBorder}
                      boxShadow="0 4px 20px rgba(15, 23, 42, 0.04)"
                      transition="all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
                      _hover={{ transform: "translateY(-4px)", boxShadow: "0 16px 32px rgba(15, 23, 42, 0.09)", borderColor: theme.color }}
                      position="relative"
                      overflow="hidden"
                      display="flex"
                      flexDirection="column"
                      justifyContent="space-between"
                    >
                      {/* Soft radial corner glow */}
                      <Box
                        position="absolute"
                        top="-35px"
                        right="-35px"
                        w="130px"
                        h="130px"
                        borderRadius="full"
                        bg={theme.glow}
                        filter="blur(24px)"
                        opacity={0.4}
                        pointerEvents="none"
                      />

                      <Box position="relative" zIndex={1}>
                        <Flex justify="space-between" align="flex-start" gap={3} mb={3.5}>
                          <Flex align="center" gap={3} minW={0} flex={1}>
                            <Flex
                              w="42px"
                              h="42px"
                              borderRadius="xl"
                              bg={theme.tint}
                              color={theme.color}
                              align="center"
                              justify="center"
                              flexShrink={0}
                            >
                              <Layers size={20} />
                            </Flex>
                            <Box minW={0} flex={1}>
                              <Heading size="sm" fontWeight="800" color={textMain} letterSpacing="-0.3px" noOfLines={1}>
                                {group.name}
                              </Heading>
                              <Text fontSize="11px" color={textSub} fontWeight="600" noOfLines={1} mt={0.5}>
                                By {group.createdBy?.fullName || "HCM System"}
                              </Text>
                            </Box>
                          </Flex>
                          <IconButton
                            icon={<Trash2 size={15} />}
                            aria-label="Delete project group"
                            variant="ghost"
                            colorScheme="red"
                            size="sm"
                            borderRadius="xl"
                            flexShrink={0}
                            onClick={() => handleDeleteGroup(group._id)}
                          />
                        </Flex>

                        <Text fontSize="xs" color={textSub} noOfLines={2} minH="36px" mb={5} lineHeight="1.5">
                          {group.description || "No description provided for this business training group."}
                        </Text>

                        <SimpleGrid columns={2} spacing={3} mb={5}>
                          <Flex
                            align="center"
                            gap={2.5}
                            p={3}
                            borderRadius="xl"
                            bg={tableHeaderBg}
                            border="1px solid"
                            borderColor={cardBorder}
                          >
                            <Flex w="30px" h="30px" borderRadius="lg" bg="rgba(59, 130, 246, 0.12)" color="#3B82F6" align="center" justify="center" flexShrink={0}>
                              <Users size={14} />
                            </Flex>
                            <Box minW={0}>
                              <Text fontSize="9px" color={textSub} fontWeight="700" letterSpacing="0.5px">MEMBERS</Text>
                              <Text fontWeight="800" fontSize="xs" color={textMain} noOfLines={1}>{group.members?.length || 0} Employees</Text>
                            </Box>
                          </Flex>

                          <Flex
                            align="center"
                            gap={2.5}
                            p={3}
                            borderRadius="xl"
                            bg={tableHeaderBg}
                            border="1px solid"
                            borderColor={cardBorder}
                          >
                            <Flex w="30px" h="30px" borderRadius="lg" bg={theme.tint} color={theme.color} align="center" justify="center" flexShrink={0}>
                              <BookOpen size={14} />
                            </Flex>
                            <Box minW={0}>
                              <Text fontSize="9px" color={textSub} fontWeight="700" letterSpacing="0.5px">CURRICULUM</Text>
                              <Text fontWeight="800" fontSize="xs" color={textMain} noOfLines={1}>{group.assignedCourses?.length || 0} Courses</Text>
                            </Box>
                          </Flex>
                        </SimpleGrid>
                      </Box>

                      <Flex gap={2.5} direction={{ base: "column", sm: "row" }} position="relative" zIndex={1}>
                        <Button
                          flex={1}
                          size="sm"
                          borderRadius="xl"
                          variant="crmSecondary"
                          leftIcon={<Users size={13} />}
                          onClick={() => handleOpenMembersModal(group)}
                        >
                          Members
                        </Button>
                        <Button
                          flex={1}
                          size="sm"
                          borderRadius="xl"
                          variant="crmPrimary"
                          leftIcon={<BookOpen size={13} />}
                          onClick={() => handleOpenAssignModal(group)}
                        >
                          Assign Courses
                        </Button>
                      </Flex>
                    </Box>
                    );
                  })}
                </SimpleGrid>
              )}
            </TabPanel>

            {/* TAB 2: COMPLIANCE & PROGRESS */}
            <TabPanel p={0}>
              {groups.length === 0 ? (
                <Flex justify="center" align="center" minH="300px" bg={cardBg} borderRadius="3xl" border="1px dashed" borderColor={cardBorder} p={6}>
                  <VStack spacing={3}>
                    <Icon as={FaUsers} boxSize={10} color="purple.300" />
                    <Text fontWeight="bold" color={textMain}>No Training Telemetry Available</Text>
                  </VStack>
                </Flex>
              ) : (
                <VStack spacing={8} align="stretch">
                  <Grid templateColumns={{ base: "1fr", lg: "1fr 2fr" }} gap={8} alignItems="start">
                    <Box bg={cardBg} p={6} borderRadius="3xl" border="1px solid" borderColor={cardBorder} boxShadow="sm">
                      <FormLabel fontSize="xs" fontWeight="bold" color={textSub} mb={2}>SELECT PROJECT GROUP FOR ROSTER</FormLabel>
                      <AntSelect
                        showSearch
                        optionFilterProp="label"
                        style={{ width: "100%" }}
                        placeholder="Choose training group..."
                        value={activeGroupProgress?._id || undefined}
                        onChange={(val) => {
                          const grp = groups.find(g => g._id === val);
                          if (grp) setActiveGroupProgress(grp);
                        }}
                        options={groups.map(g => ({ value: g._id, label: g.name }))}
                      />

                      {activeGroupProgress && (
                        <VStack mt={6} align="start" spacing={4}>
                          <Badge colorScheme="purple" variant="subtle" px={3} py={1} borderRadius="full">
                            <Flex align="center" gap={1.5}><ClipboardList size={15} /><span>Roster Summary</span></Flex>
                          </Badge>
                          <Text fontSize="xs" color={textSub}>
                            {activeGroupProgress.description || "Active corporate training squad for specialized operations and curriculum onboarding."}
                          </Text>
                          <HStack spacing={2} fontSize="xs" fontWeight="bold" color={textSub}>
                            <Icon as={FaClock} />
                            <Text>Sync Status: Live Active Telemetry</Text>
                          </HStack>
                        </VStack>
                      )}
                    </Box>

                    {activeGroupProgress && (
                      <SimpleGrid columns={{ base: 1, md: 3 }} gap={5}>
                        <KPICard
                          accent="#3B82F6"
                          glowColor="#3B82F6"
                          iconBgColor="rgba(59, 130, 246, 0.14)"
                          iconColor="#3B82F6"
                          icon={Users}
                          title="Total Group Enrollments"
                          value={metrics.total}
                          subtext="Enrolled employees"
                        />
                        <KPICard
                          accent="#10B981"
                          glowColor="#10B981"
                          iconBgColor="rgba(16, 185, 129, 0.14)"
                          iconColor="#10B981"
                          icon={CheckCircle2}
                          title="Completed Curricula"
                          value={metrics.completed}
                          subtext="100% full completions"
                        />
                        <KPICard
                          accent="#7C6FF7"
                          glowColor="#7C6FF7"
                          iconBgColor="rgba(124, 111, 247, 0.14)"
                          iconColor="#7C6FF7"
                          icon={Award}
                          title="Compliance Ratio"
                          value={`${metrics.percentage}%`}
                          subtext="Squad completion average"
                          ringPercent={metrics.percentage}
                        />
                      </SimpleGrid>
                    )}
                  </Grid>

                  {activeGroupProgress && (
                    <Box
                      borderRadius="2xl"
                      bg={cardBg}
                      border="1px solid"
                      borderColor={cardBorder}
                      boxShadow="0 4px 20px rgba(15, 23, 42, 0.04)"
                      overflow="hidden"
                    >
                      <Flex
                        justify="space-between"
                        align={{ base: "flex-start", md: "center" }}
                        direction={{ base: "column", md: "row" }}
                        p={{ base: 4, md: 5 }}
                        borderBottom="1px solid"
                        borderColor={cardBorder}
                        gap={3}
                      >
                        <Flex align="center" gap={3} minW={0}>
                          <Flex
                            w="38px"
                            h="38px"
                            borderRadius="xl"
                            bg="app.primaryTint"
                            color="app.primary"
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Users size={18} />
                          </Flex>
                          <Box minW={0}>
                            <Heading size="sm" fontWeight="800" color={textMain} noOfLines={1}>
                              {activeGroupProgress.name} Training Compliance Table
                            </Heading>
                            <Text fontSize="xs" color={textSub} mt={0.5}>
                              Real-time tracking of squad member progress, course syllabus, and designated instructors
                            </Text>
                          </Box>
                        </Flex>

                        <Flex gap={2.5} w={{ base: "100%", md: "auto" }} align="center" flexWrap="wrap">
                          <InputGroup size="sm" maxW={{ base: "100%", sm: "250px" }} flex={1}>
                            <InputLeftElement pointerEvents="none">
                              <Search size={14} color="gray" />
                            </InputLeftElement>
                            <Input
                              placeholder="Search employee name or email..."
                              value={complianceSearch}
                              onChange={(e) => setComplianceSearch(e.target.value)}
                              borderRadius="xl"
                              bg={inputBg}
                              borderColor={cardBorder}
                            />
                          </InputGroup>
                          <Button
                            variant="crmPrimary"
                            leftIcon={<RepeatIcon />}
                            size="sm"
                            borderRadius="xl"
                            flexShrink={0}
                            onClick={() => fetchInitialData(true)}
                            isLoading={refreshing}
                            loadingText="Refreshing..."
                          >
                            Refresh Progress
                          </Button>
                        </Flex>
                      </Flex>

                      <Box w="100%" minW={0} overflowX="auto">
                        {(() => {
                          const q = complianceSearch.trim().toLowerCase();
                          const filteredMembers = (activeGroupProgress.members || []).filter((member) => {
                            const memberUser = member.user || member;
                            if (!memberUser) return false;
                            if (!q) return true;
                            const name = memberUser.fullName || "";
                            const email = memberUser.email || "";
                            return name.toLowerCase().includes(q) || email.toLowerCase().includes(q);
                          });

                          return (
                            <AntTable
                              rowKey={(member, idx) => String((member.user || member)?._id || idx)}
                              dataSource={filteredMembers}
                              pagination={{ pageSize: 10, showSizeChanger: false }}
                              scroll={{ x: 960 }}
                              locale={{
                                emptyText:
                                  !activeGroupProgress.members || activeGroupProgress.members.length === 0
                                    ? "No members enrolled in this group. Click 'Members' to add employees."
                                    : `No employees found matching "${complianceSearch}"`,
                              }}
                              columns={[
                                {
                                  title: "Employee",
                                  key: "employee",
                                  width: 220,
                                  render: (_, member) => {
                                    const memberUser = member.user || member;
                                    return (
                                      <Flex align="center" gap={3}>
                                        <Avatar
                                          size="sm"
                                          name={memberUser?.fullName}
                                          bg="linear-gradient(135deg, #7C6FF7 0%, #5B52D6 100%)"
                                          color="white"
                                          flexShrink={0}
                                        />
                                        <Box minW={0}>
                                          <Text fontWeight="700" color={textMain} fontSize="xs" noOfLines={1}>
                                            {memberUser?.fullName || "Unknown"}
                                          </Text>
                                          <Text fontSize="11px" color={textSub} noOfLines={1}>
                                            {memberUser?.email}
                                          </Text>
                                        </Box>
                                      </Flex>
                                    );
                                  },
                                },
                                {
                                  title: "Department",
                                  key: "department",
                                  width: 140,
                                  render: (_, member) => {
                                    const memberUser = member.user || member;
                                    return (
                                      <AntTag
                                        color="blue"
                                        style={{ borderRadius: 6, fontSize: 11, fontWeight: 600, margin: 0, padding: "2px 8px" }}
                                      >
                                        {memberUser?.department || "Operations"}
                                      </AntTag>
                                    );
                                  },
                                },
                                {
                                  title: "Curriculum Syllabus",
                                  key: "syllabus",
                                  width: 290,
                                  render: (_, member) => {
                                    const memberUser = member.user || member;
                                    const memberId = String(memberUser?._id || memberUser || "");
                                    const userEnrolls = (activeGroupProgress.enrollments || []).filter(
                                      (e) => String(e.userId) === memberId
                                    );
                                    const assignedList = activeGroupProgress.assignedCourses || [];
                                    if (assignedList.length === 0) {
                                      return <Text fontSize="xs" color={textSub}>No courses assigned</Text>;
                                    }
                                    return (
                                      <VStack align="stretch" spacing={2.5} py={1}>
                                        {assignedList.map((assigned) => {
                                          const course = assigned.courseId;
                                          if (!course) return null;
                                          const enroll = userEnrolls.find(
                                            (e) => String(e.courseId) === String(course._id)
                                          );
                                          const progress = enroll ? enroll.progress || 0 : 0;
                                          const isComplete = progress === 100;
                                          return (
                                            <Box key={course._id} w="full">
                                              <Flex justify="space-between" mb={1} fontSize="11px" fontWeight="600" color={textMain} gap={2}>
                                                <Text noOfLines={1}>{course.title}</Text>
                                                <Text flexShrink={0} color={isComplete ? "green.500" : textSub}>
                                                  {progress}%
                                                </Text>
                                              </Flex>
                                              <Progress
                                                value={progress}
                                                size="xs"
                                                colorScheme={isComplete ? "green" : progress > 0 ? "orange" : "purple"}
                                                borderRadius="full"
                                              />
                                            </Box>
                                          );
                                        })}
                                      </VStack>
                                    );
                                  },
                                },
                                {
                                  title: "Compliance Metric",
                                  key: "metric",
                                  width: 170,
                                  render: (_, member) => {
                                    const memberUser = member.user || member;
                                    const memberId = String(memberUser?._id || memberUser || "");
                                    const userEnrolls = (activeGroupProgress.enrollments || []).filter(
                                      (e) => String(e.userId) === memberId
                                    );
                                    const totalCourses = activeGroupProgress.assignedCourses?.length || 0;
                                    const avgProgress =
                                      totalCourses > 0
                                        ? Math.round(userEnrolls.reduce((sum, e) => sum + (e.progress || 0), 0) / totalCourses)
                                        : 0;
                                    const isCompleted =
                                      avgProgress === 100 && userEnrolls.length === totalCourses && totalCourses > 0;
                                    return (
                                      <Box w="full">
                                        <Flex justify="space-between" mb={1} fontSize="11px" fontWeight="700" color={textMain}>
                                          <Text color={textSub}>Overall Avg</Text>
                                          <Text color={isCompleted ? "green.500" : textMain}>{avgProgress}%</Text>
                                        </Flex>
                                        <Progress
                                          value={avgProgress}
                                          size="xs"
                                          colorScheme={isCompleted ? "green" : "purple"}
                                          borderRadius="full"
                                        />
                                      </Box>
                                    );
                                  },
                                },
                                {
                                  title: "Designated Instructor",
                                  key: "instructor",
                                  width: 170,
                                  render: (_, member) => {
                                    const mentorObj = member.mentor;
                                    return (
                                      <AntTag
                                        color="purple"
                                        icon={<UserCheck size={11} />}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: 5,
                                          borderRadius: 6,
                                          fontSize: 11,
                                          fontWeight: 600,
                                          margin: 0,
                                          padding: "2px 8px",
                                        }}
                                      >
                                        {mentorObj ? mentorObj.fullName || mentorObj : "Not Assigned"}
                                      </AntTag>
                                    );
                                  },
                                },
                                {
                                  title: "Status",
                                  key: "status",
                                  width: 130,
                                  render: (_, member) => {
                                    const memberUser = member.user || member;
                                    const memberId = String(memberUser?._id || memberUser || "");
                                    const userEnrolls = (activeGroupProgress.enrollments || []).filter(
                                      (e) => String(e.userId) === memberId
                                    );
                                    const totalCourses = activeGroupProgress.assignedCourses?.length || 0;
                                    const avgProgress =
                                      totalCourses > 0
                                        ? Math.round(userEnrolls.reduce((sum, e) => sum + (e.progress || 0), 0) / totalCourses)
                                        : 0;
                                    const isCompleted =
                                      avgProgress === 100 && userEnrolls.length === totalCourses && totalCourses > 0;
                                    const color = isCompleted ? "green" : avgProgress > 0 ? "orange" : "default";
                                    const label = isCompleted ? "Completed" : avgProgress > 0 ? "In Progress" : "Not Started";
                                    return (
                                      <AntTag
                                        color={color}
                                        style={{ borderRadius: 6, fontSize: 11, fontWeight: 700, margin: 0, padding: "2px 10px" }}
                                      >
                                        {label}
                                      </AntTag>
                                    );
                                  },
                                },
                              ]}
                            />
                          );
                        })()}
                      </Box>
                    </Box>
                  )}
                </VStack>
              )}
            </TabPanel>
          </TabPanels>
        </Tabs>
      </Box>

      {/* CREATE GROUP MODAL */}
      <Modal isOpen={isCreateOpen} onClose={onCreateClose} size="md">
        <ModalOverlay />
        <ModalContent borderRadius="2xl" p={2} bg={modalBg} color={textMain}>
          <ModalHeader fontWeight="900" letterSpacing="-0.5px">Create Training Group</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4}>
              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="bold" color={textSub}>Group Name</FormLabel>
                <Input
                  placeholder="e.g. Accounting Compliance Squad"
                  value={newGroupForm.name}
                  onChange={(e) => setNewGroupForm(prev => ({ ...prev, name: e.target.value }))}
                  borderRadius="xl"
                  bg={inputBg}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm" fontWeight="bold" color={textSub}>Description</FormLabel>
                <Textarea
                  placeholder="Provide details about the squad, sectors, or business division..."
                  value={newGroupForm.description}
                  onChange={(e) => setNewGroupForm(prev => ({ ...prev, description: e.target.value }))}
                  borderRadius="xl"
                  rows={3}
                  bg={inputBg}
                />
              </FormControl>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onCreateClose} borderRadius="xl">Cancel</Button>
            <Button
              bgGradient="linear(to-r, purple.500, blue.500)"
              color="white"
              _hover={{ bgGradient: "linear(to-r, purple.600, blue.600)" }}
              onClick={handleCreateGroup}
              borderRadius="xl"
            >
              Establish Group
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* ASSIGN CURRICULUM MODAL */}
      <Modal isOpen={isAssignOpen} onClose={onAssignClose} size="lg">
        <ModalOverlay />
        <ModalContent borderRadius="2xl" p={2} bg={modalBg} color={textMain}>
          <ModalHeader fontWeight="900" letterSpacing="-0.5px">
            <Flex align="center" gap={2}><BookOpen size={18} /><span>Assign Training to {selectedGroup?.name}</span></Flex>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={6} align="stretch">
              <FormControl>
                <FormLabel fontSize="sm" fontWeight="bold" color={textSub}>Courses</FormLabel>
                <Box border="1px solid" borderColor={cardBorder} borderRadius="xl" p={3} maxH="200px" overflowY="auto" bg={inputBg}>
                  <CheckboxGroup colorScheme="purple" value={selectedCourseIds} onChange={setSelectedCourseIds}>
                    <Stack spacing={2}>
                      {courses.map(c => (
                        <Checkbox key={c._id} value={c._id}>
                          <Text fontSize="sm">{c.title}</Text>
                        </Checkbox>
                      ))}
                    </Stack>
                  </CheckboxGroup>
                </Box>
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm" fontWeight="bold" color={textSub}>Bundles (Multiple)</FormLabel>
                <AntSelect
                  mode="multiple"
                  showSearch
                  optionFilterProp="label"
                  style={{ width: "100%" }}
                  placeholder="Select bundles..."
                  value={selectedBundleIds}
                  onChange={(vals) => setSelectedBundleIds(vals)}
                  options={bundles.map(b => ({
                    value: b._id,
                    label: `${b.title} (${b.courses?.length || 0} Courses)`,
                  }))}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm" fontWeight="bold" color={textSub}>Completion Due Date (Optional)</FormLabel>
                <DatePicker
                  format="DD-MM-YYYY"
                  style={{ width: "100%" }}
                  placeholder="Select due date"
                  value={dueDate ? dayjs(dueDate, "YYYY-MM-DD") : null}
                  onChange={(d) => setDueDate(d ? d.format("YYYY-MM-DD") : "")}
                />
              </FormControl>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onAssignClose} borderRadius="xl" isDisabled={syncing}>Cancel</Button>
            <Button
              bgGradient="linear(to-r, purple.500, blue.500)"
              color="white"
              _hover={{ bgGradient: "linear(to-r, purple.600, blue.600)" }}
              onClick={handleAssignCurriculum}
              borderRadius="xl"
              isLoading={syncing}
              loadingText="Enrolling..."
            >
              Assign & Enroll
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* MANAGE MEMBERS MODAL */}
      <Modal isOpen={isMembersOpen} onClose={onMembersClose} size="lg">
        <ModalOverlay />
        <ModalContent borderRadius="2xl" p={2} maxH="85vh" bg={modalBg} color={textMain}>
          <ModalHeader fontWeight="900" letterSpacing="-0.5px">
            <Flex align="center" gap={2}><Users size={18} /><span>Manage Roster: {selectedGroup?.name}</span></Flex>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody overflowY="auto">
            <VStack spacing={4} align="stretch">
              <Input
                placeholder="Search employees or mentors by name..."
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                borderRadius="xl"
                bg={inputBg}
              />

              <Box border="1px solid" borderColor={cardBorder} borderRadius="xl" p={3} maxH="350px" overflowY="auto" bg={inputBg}>
                {employeesList.length === 0 ? (
                  <Text py={4} align="center" fontSize="xs" color={textSub}>No active employees found matching criteria</Text>
                ) : (
                  <Stack spacing={3}>
                    {employeesList.map((u) => {
                      const pair = selectedMemberPairs.find(p => p.userId === u._id);
                      const isChecked = !!pair;
                      return (
                        <Flex key={u._id} justify="space-between" align="center" p={2} borderRadius="lg" bg={isChecked ? "purple.50" : "transparent"} _hover={{ bg: cardBorder }} transition="background 0.2s" wrap="wrap" gap={2}>
                          <Flex align="center" gap={3}>
                            <Checkbox 
                              colorScheme="purple" 
                              isChecked={isChecked} 
                              onChange={() => {
                                if (isChecked) {
                                  setSelectedMemberPairs(prev => prev.filter(p => p.userId !== u._id));
                                } else {
                                  setSelectedMemberPairs(prev => [...prev, { userId: u._id, mentorId: "" }]);
                                }
                              }} 
                            />
                            <VStack align="start" spacing={0}>
                              <Text fontWeight="bold" fontSize="xs">{u.fullName}</Text>
                              <Text fontSize="10px" color={textSub}>{u.email} • {u.department || "Operations"}</Text>
                            </VStack>
                          </Flex>
                          {isChecked && (
                            <AntSelect
                              size="small"
                              showSearch
                              optionFilterProp="label"
                              style={{ width: 180 }}
                              value={pair.mentorId || ""}
                              onChange={(val) => {
                                setSelectedMemberPairs(prev => prev.map(p => p.userId === u._id ? { ...p, mentorId: val } : p));
                              }}
                              options={[
                                { value: "", label: "Unassigned" },
                                ...mentorsList.map(m => ({ value: m._id, label: m.fullName })),
                              ]}
                            />
                          )}
                        </Flex>
                      );
                    })}
                  </Stack>
                )}
              </Box>

            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onMembersClose} borderRadius="xl">Cancel</Button>
            <Button
              bgGradient="linear(to-r, purple.500, blue.500)"
              color="white"
              _hover={{ bgGradient: "linear(to-r, purple.600, blue.600)" }}
              onClick={handleSaveMembers}
              borderRadius="xl"
            >
              Save Members list
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default ProjectGroups;

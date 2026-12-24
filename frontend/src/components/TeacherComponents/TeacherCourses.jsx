/* eslint-disable */
import {
    Box,
    Button,
    Flex,
    IconButton,
    Text,
    useBreakpointValue,
    HStack,
    VStack,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalFooter,
    ModalBody,
    ModalCloseButton,
    useDisclosure,
    FormControl,
    FormLabel,
    Input,
    InputGroup,
    InputLeftElement,
    RadioGroup,
    Radio,
    Progress,
    Badge,
    Heading,
    Spinner,
    useColorModeValue,
} from "@chakra-ui/react";
import React, { useEffect, useState, useMemo } from "react";
import { Select as AntSelect, DatePicker, Table as AntTable, Dropdown as AntDropdown, Tag as AntTag } from "antd";
import dayjs from "dayjs";
import { Link } from "react-router-dom";
import { Table, Thead, Tbody, Tr, Th, Td } from "@chakra-ui/react";
import {
  BookOpen,
  Ban,
  Lock,
  Unlock,
  CheckCircle2,
  BarChart2,
  BarChart3,
  Target,
  Globe,
  User,
  Users as UsersIcon,
  Download,
  Clock,
  MoreVertical,
  Edit3,
  Trash2,
  UserPlus,
  Search,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import convertDateFormat, {
  deleteProduct,
  getTeacherCourses,
} from "../../Redux/TeacherReducer/action";
import axios from "axios";
import { DEPARTMENTS } from "../../constants/departments";
import { useModalToast } from "../../context/GlobalModalToast";
import PageHeader from "../shared/PageHeader";


export default function TeacherCourses() {
    const store = useSelector((store) => store.TeacherReducer.data);
    const dispatch = useDispatch();
  const { toast, confirm } = useModalToast();
    const [coursesList, setCoursesList] = useState([]);
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [sortOrder, setSortOrder] = useState("createdAt_desc");
    const courseSize = useBreakpointValue({ base: "md", sm: "lg", md: "xl" });
    const headingColor = useColorModeValue("gray.800", "white");
  
    const { isOpen: isAssignOpen, onOpen: onAssignOpen, onClose: onAssignClose } = useDisclosure();
    const { isOpen: isReportOpen, onOpen: onReportOpen, onClose: onReportClose } = useDisclosure();
    const [activeCourseId, setActiveCourseId] = useState("");
    const [activeCourseTitle, setActiveCourseTitle] = useState("");
    const [assignMode, setAssignMode] = useState("individual");
    const [assignEmail, setAssignEmail] = useState("");
    const [assignDept, setAssignDept] = useState("All");
    const [assignDueDate, setAssignDueDate] = useState("");
    const [isAssigning, setIsAssigning] = useState(false);
    const [enrollmentReport, setEnrollmentReport] = useState([]);
    const [isReportLoading, setIsReportLoading] = useState(false);

    useEffect(() => {
      dispatch(getTeacherCourses());
    }, [dispatch]);

    useEffect(() => {
      if (store) {
        setCoursesList(store);
      }
    }, [store]);
  
    const handleDelete = (id, title) => {
      dispatch(deleteProduct(id));
      setCoursesList(prev => prev.filter(c => c._id !== id));
      toast({ title: `${title} is Deleted`, status: "success", duration: 2000 });
    };

    const handleToggleInviteOnly = async (courseId) => {
      try {
        const token = JSON.parse(localStorage.getItem('user'))?.token || "";
        const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/${courseId}/toggle-invite-only`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        setCoursesList(prev => prev.map(c => c._id === courseId ? { ...c, isInviteOnly: res.data.isInviteOnly } : c));
        toast({ title: res.data.message, status: "info" });
      } catch (err) {
        toast({ title: "Error toggling invite-only status: " + (err.response?.data?.message || err.message), status: "info" });
      }
    };

    const handleToggleStatus = async (courseId) => {
      try {
        const token = JSON.parse(localStorage.getItem('user'))?.token || "";
        const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/${courseId}/toggle-status`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        setCoursesList(prev => prev.map(c => c._id === courseId ? { ...c, isDisabled: res.data.isDisabled } : c));
        toast({ title: "Status Updated", description: res.data.message, status: "success", duration: 2000 });
      } catch (err) {
        toast({ title: "Error", description: err.response?.data?.message || "Failed to update course status", status: "error" });
      }
    };

    const handleOpenAssignModal = (courseId, courseTitle) => {
      setActiveCourseId(courseId);
      setActiveCourseTitle(courseTitle);
      onAssignOpen();
    };

    const handleOpenProgressReport = async (courseId, courseTitle) => {
      setActiveCourseId(courseId);
      setActiveCourseTitle(courseTitle);
      onReportOpen();
      setIsReportLoading(true);
      try {
        const token = JSON.parse(localStorage.getItem('user'))?.token || "";
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/enrollments/course/${courseId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setEnrollmentReport(res.data);
      } catch (err) {
        console.error("Failed to load course progress report", err);
      } finally {
        setIsReportLoading(false);
      }
    };

    const handleAssignSubmit = async () => {
      if (assignMode === 'individual') {
        const trimmedEmail = assignEmail.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
          toast({ title: "Please enter a valid employee email address.", status: "warning" });
          return;
        }
        setIsAssigning(true);
        try {
          const token = JSON.parse(localStorage.getItem('user'))?.token || "";
          const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/${activeCourseId}/invite`, {
            email: trimmedEmail,
            dueDate: assignDueDate || undefined
          }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          toast({
            title: res.data.message || `Successfully assigned ${trimmedEmail} to this course!`,
            status: res.data.smtpSuccess ? "success" : "warning",
            duration: 3500
          });
          onAssignClose();
          setAssignEmail("");
          setAssignDueDate("");
        } catch (err) {
          toast({ title: "Failed to send invite: " + (err.response?.data?.message || err.message), status: "info" });
        } finally {
          setIsAssigning(false);
        }
      } else {
        setIsAssigning(true);
        try {
          const token = JSON.parse(localStorage.getItem('user'))?.token || "";
          const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/bulk-assign`, {
            courseId: activeCourseId,
            department: assignDept,
            dueDate: assignDueDate || undefined
          }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          toast({ title: res.data.message, status: "info" });
          onAssignClose();
          setAssignDueDate("");
        } catch (err) {
          toast({ title: "Failed to complete group assignment: " + (err.response?.data?.message || err.message), status: "info" });
        } finally {
          setIsAssigning(false);
        }
      }
    };
  
    const filteredCourses = useMemo(() => {
      const q = search.trim().toLowerCase();
      let list = (coursesList || []).filter((c) => {
        if (selectedCategory && c.category !== selectedCategory) return false;
        if (!q) return true;
        return (
          (c.title || "").toLowerCase().includes(q) ||
          (c.category || "").toLowerCase().includes(q) ||
          (c.description || "").toLowerCase().includes(q) ||
          (c.teacher || "").toLowerCase().includes(q)
        );
      });
      list = [...list].sort((a, b) => {
        if (sortOrder === "createdAt_asc") return new Date(a.createdAt) - new Date(b.createdAt);
        if (sortOrder === "title_asc") return (a.title || "").localeCompare(b.title || "");
        if (sortOrder === "title_desc") return (b.title || "").localeCompare(a.title || "");
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
      return list;
    }, [coursesList, search, selectedCategory, sortOrder]);

    return (
      <Box w="100%">
        <PageHeader
          icon={<BookOpen size={22} />}
          title="Course Management"
          subtitle="Create, organize, and assign your training courses."
          mb={5}
        />

        <Box className={`course ${courseSize}`}>
          <Flex
            align="center"
            justify="space-between"
            flexWrap="wrap"
            gap={3}
            mb={4}
          >
            <InputGroup maxW={{ base: "100%", md: "300px" }} size="sm">
              <InputLeftElement pointerEvents="none">
                <Search size={14} color="gray" />
              </InputLeftElement>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses..."
                borderRadius="xl"
                bg="app.surface"
                borderColor="app.border"
              />
            </InputGroup>

            <Flex gap={3} flexWrap="wrap" align="center">
              <AntSelect
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="All Departments"
                style={{ width: 175 }}
                value={selectedCategory || undefined}
                onChange={(val) => setSelectedCategory(val || "")}
                options={DEPARTMENTS.map((dept) => ({ value: dept, label: dept }))}
              />
              <AntSelect
                style={{ width: 195 }}
                value={sortOrder}
                onChange={(val) => setSortOrder(val)}
                options={[
                  { value: "createdAt_desc", label: "Latest First (Default)" },
                  { value: "createdAt_asc", label: "Oldest First" },
                  { value: "title_asc", label: "Title A → Z" },
                  { value: "title_desc", label: "Title Z → A" },
                ]}
              />
              <Button
                variant="crmSecondary"
                size="sm"
                leftIcon={<Download size={14} />}
                whiteSpace="nowrap"
                onClick={() => {
                  const token = JSON.parse(localStorage.getItem('user'))?.token || "";
                  window.open(`${process.env.REACT_APP_API_URL}/api/reports/progress/excel?token=${token}`, '_blank');
                }}
              >
                All Courses Excel
              </Button>
              <Link to="/Teacher/addCourse">
                <Button variant="crmPrimary" size="sm" whiteSpace="nowrap">
                  + Create Course
                </Button>
              </Link>
            </Flex>
          </Flex>

          <Box
            w="100%"
            minW={0}
            bg="app.surface"
            border="1px solid"
            borderColor="app.border"
            borderRadius="2xl"
            overflowX="auto"
            boxShadow="sm"
            mb={4}
          >
            <AntTable
              rowKey="_id"
              dataSource={filteredCourses}
              pagination={{
                pageSize: 10,
                showSizeChanger: false,
              }}
              scroll={{ x: 900 }}
              locale={{ emptyText: "No courses found." }}
              columns={[
                {
                  title: "Title",
                  dataIndex: "title",
                  key: "title",
                  render: (_, el) => (
                    <VStack align="flex-start" spacing={1.5}>
                      <Text fontWeight="700" fontSize="sm" color={headingColor}>{el?.title}</Text>
                      <Flex gap={1.5} wrap="wrap" align="center">
                        {el?.isInviteOnly ? (
                          <AntTag
                            color="orange"
                            icon={<Lock size={11} />}
                            style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 6, fontSize: 11, fontWeight: 600, margin: 0, padding: "2px 8px" }}
                          >
                            Private
                          </AntTag>
                        ) : (
                          <AntTag
                            color="green"
                            icon={<Unlock size={11} />}
                            style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 6, fontSize: 11, fontWeight: 600, margin: 0, padding: "2px 8px" }}
                          >
                            Public
                          </AntTag>
                        )}
                        {el?.isInviteOnly ? (
                          <AntTag
                            color="purple"
                            icon={<Target size={11} />}
                            style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 6, fontSize: 11, fontWeight: 600, margin: 0, padding: "2px 8px" }}
                          >
                            Compliance
                          </AntTag>
                        ) : (
                          <AntTag
                            color="default"
                            icon={<Globe size={11} />}
                            style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 6, fontSize: 11, fontWeight: 600, margin: 0, padding: "2px 8px" }}
                          >
                            Standard
                          </AntTag>
                        )}
                        {el?.isDisabled && (
                          <AntTag
                            color="red"
                            icon={<Ban size={11} />}
                            style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 6, fontSize: 11, fontWeight: 600, margin: 0, padding: "2px 8px" }}
                          >
                            Disabled
                          </AntTag>
                        )}
                        {el?.targetSectors?.length > 0 && (
                          <AntTag
                            color="geekblue"
                            icon={<UsersIcon size={11} />}
                            style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 6, fontSize: 11, fontWeight: 600, margin: 0, padding: "2px 8px" }}
                          >
                            {el.targetSectors.join(", ")}
                          </AntTag>
                        )}
                      </Flex>
                    </VStack>
                  ),
                },
                {
                  title: "Date",
                  dataIndex: "createdAt",
                  key: "createdAt",
                  width: 120,
                  render: (val) => convertDateFormat(val),
                },
                {
                  title: "Category",
                  dataIndex: "category",
                  key: "category",
                  width: 140,
                  render: (val) => val || "N/A",
                },
                {
                  title: "Description",
                  dataIndex: "description",
                  key: "description",
                  ellipsis: true,
                  render: (val) => <Text maxW="220px" isTruncated fontSize="sm">{val}</Text>,
                },
                {
                  title: "Instructor",
                  key: "instructor",
                  width: 160,
                  render: (_, el) => el?.teacher || el?.createdBy?.fullName || "Instructor",
                },
                {
                  title: "Actions",
                  key: "actions",
                  align: "right",
                  width: 80,
                  render: (_, el) => {
                    const items = [
                      {
                        key: "edit",
                        icon: <Edit3 size={14} />,
                        label: <Link to={`/Teacher/edit/${el?._id}`}>Edit Course</Link>,
                      },
                      {
                        key: "privacy",
                        icon: el.isInviteOnly ? <Unlock size={14} /> : <Lock size={14} />,
                        label: el.isInviteOnly ? "Make Public" : "Make Private",
                        onClick: () => handleToggleInviteOnly(el._id),
                      },
                      {
                        key: "status",
                        icon: el.isDisabled ? <CheckCircle2 size={14} /> : <Ban size={14} />,
                        label: el.isDisabled ? "Enable Course" : "Disable Course",
                        onClick: () => handleToggleStatus(el._id),
                      },
                      {
                        key: "assign",
                        icon: <UserPlus size={14} />,
                        label: "Assign Training",
                        onClick: () => handleOpenAssignModal(el._id, el.title),
                      },
                      {
                        key: "compliance",
                        icon: <BarChart3 size={14} />,
                        label: "Compliance Report",
                        onClick: () => handleOpenProgressReport(el._id, el.title),
                      },
                      { type: "divider" },
                      {
                        key: "delete",
                        danger: true,
                        icon: <Trash2 size={14} />,
                        label: "Delete Course",
                        onClick: () => handleDelete(el?._id, el?.title),
                      },
                    ];
                    return (
                      <AntDropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
                        <IconButton
                          icon={<MoreVertical size={16} />}
                          variant="ghost"
                          size="sm"
                          aria-label="Course actions"
                          color="app.textMuted"
                          _hover={{ bg: "app.raised", color: "app.text" }}
                        />
                      </AntDropdown>
                    );
                  },
                },
              ]}
            />
          </Box>
        </Box>

        {/* ASSIGN TRAINING MODAL */}
        <Modal isOpen={isAssignOpen} onClose={onAssignClose} size="lg">
          <ModalOverlay backdropFilter="blur(8px)" />
          <ModalContent borderRadius="2xl" overflow="hidden" boxShadow="2xl">
            <ModalHeader className="premium-gradient" color="white" py={5}>
              <VStack align="flex-start" spacing={1}>
                <HStack spacing={2}><Target size={18} /><Text fontSize="lg" fontWeight="800">Assign Corporate Training</Text></HStack>
                <Text fontSize="xs" opacity={0.9} fontWeight="semibold">Course: {activeCourseTitle}</Text>
              </VStack>
            </ModalHeader>
            <ModalCloseButton color="white" top={4} />
            <ModalBody p={6} bg="gray.50">
              <VStack spacing={5} align="stretch">
                <FormControl>
                  <FormLabel fontWeight="700" color="gray.700" fontSize="sm">Assignment Mode</FormLabel>
                  <RadioGroup value={assignMode} onChange={setAssignMode} colorScheme="purple">
                    <HStack spacing={6}>
                      <Radio value="individual"><HStack spacing={1.5}><User size={14} /><Text>Individual Employee</Text></HStack></Radio>
                      <Radio value="group"><HStack spacing={1.5}><UsersIcon size={14} /><Text>Group / Department</Text></HStack></Radio>
                    </HStack>
                  </RadioGroup>
                </FormControl>

                {assignMode === 'individual' ? (
                  <FormControl isRequired>
                    <FormLabel fontWeight="700" color="gray.700" fontSize="sm">Employee Corporate Email</FormLabel>
                    <Input 
                      placeholder="employee@company.com" 
                      bg="white" 
                      borderRadius="xl"
                      value={assignEmail} 
                      onChange={(e) => setAssignEmail(e.target.value)} 
                    />
                  </FormControl>
                ) : (
                  <FormControl isRequired>
                    <FormLabel fontWeight="700" color="gray.700" fontSize="sm">Select Target Department / Sector</FormLabel>
                    <AntSelect
                      showSearch
                      optionFilterProp="label"
                      style={{ width: "100%" }}
                      value={assignDept}
                      onChange={(val) => setAssignDept(val)}
                      options={[
                        { value: "All", label: "All Corporate Departments" },
                        ...DEPARTMENTS.map((dept) => ({ value: dept, label: dept })),
                      ]}
                    />
                  </FormControl>
                )}

                <FormControl>
                  <FormLabel fontWeight="700" color="gray.700" fontSize="sm">Set Training Due Date (Optional)</FormLabel>
                  <DatePicker
                    format="DD-MM-YYYY"
                    style={{ width: "100%" }}
                    placeholder="Select due date"
                    value={assignDueDate ? dayjs(assignDueDate, "YYYY-MM-DD") : null}
                    onChange={(d) => setAssignDueDate(d ? d.format("YYYY-MM-DD") : "")}
                  />
                  <Text fontSize="xs" color="gray.500" mt={1}>
                    Leave empty if there is no deadline. Overdue indicators will trigger automatically after this date.
                  </Text>
                </FormControl>
              </VStack>
            </ModalBody>
            <ModalFooter bg="gray.100" borderTop="1px solid" borderColor="gray.200" py={4}>
              <Button variant="ghost" borderRadius="xl" onClick={onAssignClose} mr={3}>
                Cancel
              </Button>
              <Button 
                className="premium-gradient hover-lift" 
                color="white" 
                borderRadius="xl" 
                onClick={handleAssignSubmit}
                isLoading={isAssigning}
                loadingText="Assigning..."
              >
                Confirm Assignment
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>

        {/* LIVE COMPLIANCE & PROGRESS REPORT MODAL */}
        <Modal isOpen={isReportOpen} onClose={onReportClose} size="full">
          <ModalOverlay backdropFilter="blur(8px)" />
          <ModalContent m={6} borderRadius="3xl" overflow="hidden" boxShadow="2xl">
            <ModalHeader className="premium-gradient" color="white" py={6}>
              <Flex align="center" justify="space-between" wrap="wrap" gap={4}>
                <VStack align="flex-start" spacing={1}>
                  <Heading size="md" fontWeight="800" display="flex" alignItems="center" gap={2}><BarChart2 size={20} /> Compliance & Progress Dashboard</Heading>
                  <Text fontSize="sm" opacity={0.9} fontWeight="semibold">Real-time status for course: {activeCourseTitle}</Text>
                </VStack>
                
                <HStack spacing={3}>
                  <Button 
                    size="sm" 
                    colorScheme="whiteAlpha" 
                    leftIcon={<Download size={14} />}
                    onClick={() => {
                      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
                      window.open(`${process.env.REACT_APP_API_URL}/api/reports/progress/csv/${activeCourseId}?token=${token}`, '_blank');
                    }}
                  >
                    Download CSV Report
                  </Button>
                  <Button 
                    size="sm" 
                    colorScheme="whiteAlpha"
                    bg="white"
                    color="purple.700"
                    _hover={{ bg: 'gray.100' }}
                    leftIcon={<Download size={14} />}
                    onClick={() => {
                      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
                      window.open(`${process.env.REACT_APP_API_URL}/api/reports/progress/excel/${activeCourseId}?token=${token}`, '_blank');
                    }}
                  >
                    Download styled XLSX Excel
                  </Button>
                </HStack>
              </Flex>
            </ModalHeader>
            <ModalCloseButton color="white" top={6} />
            <ModalBody p={8} overflowY="auto" bg="gray.50">
              {isReportLoading ? (
                <VStack py={20} spacing={4}>
                  <Spinner size="xl" color="purple.500" />
                  <Text color="gray.500" fontWeight="600">Generating compliance report...</Text>
                </VStack>
              ) : enrollmentReport.length === 0 ? (
                <VStack py={20} spacing={2} textAlign="center">
                  <Text fontSize="xl" fontWeight="700" color="gray.700">No Assignments Yet</Text>
                  <Text color="gray.500">This course has not been assigned or enrolled by any corporate employee yet.</Text>
                </VStack>
              ) : (
                <Box overflowX="auto" bg="white" borderRadius="2xl" boxShadow="sm" p={4} border="1px solid" borderColor="gray.100">
                  <Table variant="simple" size="md">
                    <Thead bg="gray.50">
                      <Tr>
                        <Th fontWeight="800">Employee</Th>
                        <Th fontWeight="800">Department</Th>
                        <Th fontWeight="800">Sector</Th>
                        <Th fontWeight="800" textAlign="center">Compliance Status</Th>
                        <Th fontWeight="800">Course Progress</Th>
                        <Th fontWeight="800">Due Date</Th>
                        <Th fontWeight="800" textAlign="center">Overdue</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {enrollmentReport.map((item, idx) => {
                        const isOverdue = item.dueDate && new Date() > new Date(item.dueDate) && item.status !== 'Completed';
                        let badgeColor = "gray";
                        let statusText = item.status || "Not Started";

                        if (item.status === 'Completed') badgeColor = "green";
                        else if (item.status === 'In Progress') badgeColor = "orange";
                        else if (item.status === 'Not Started') badgeColor = "yellow";

                        if (isOverdue) {
                          badgeColor = "red";
                          statusText = "Overdue";
                        }

                        return (
                          <Tr key={idx} _hover={{ bg: 'gray.50/50' }}>
                            <Td>
                              <Box>
                                <Text fontWeight="700" color="gray.800">{item.userId?.fullName || 'N/A'}</Text>
                                <Text fontSize="xs" color="gray.500">{item.userId?.email || 'N/A'}</Text>
                              </Box>
                            </Td>
                            <Td fontWeight="semibold" color="gray.600">{item.userId?.department || 'N/A'}</Td>
                            <Td color="gray.500">{item.userId?.sector || 'N/A'}</Td>
                            <Td textAlign="center">
                              <Badge 
                                colorScheme={badgeColor} 
                                variant="solid" 
                                borderRadius="full" 
                                px={3.5} 
                                py={1} 
                                fontSize="xs"
                                fontWeight="800"
                              >
                                {statusText}
                              </Badge>
                            </Td>
                            <Td minW="150px">
                              <VStack align="stretch" spacing={1}>
                                <Text fontSize="xs" fontWeight="700" textAlign="right" color="purple.700">
                                  {item.progress}%
                                </Text>
                                <Progress 
                                  value={item.progress} 
                                  size="xs" 
                                  colorScheme={item.status === 'Completed' ? 'green' : 'purple'} 
                                  borderRadius="full" 
                                />
                              </VStack>
                            </Td>
                            <Td fontWeight="semibold" color={isOverdue ? 'red.600' : 'gray.600'}>
                              {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : 'N/A'}
                            </Td>
                            <Td textAlign="center">
                              {isOverdue ? (
                                <Badge colorScheme="red" variant="subtle" borderRadius="xl" px={2.5} display="inline-flex" alignItems="center" gap={1}>Yes <Clock size={11} /></Badge>
                              ) : (
                                <Text color="gray.400" fontSize="sm">-</Text>
                              )}
                            </Td>
                          </Tr>
                        );
                      })}
                    </Tbody>
                  </Table>
                </Box>
              )}
            </ModalBody>
          </ModalContent>
        </Modal>
      </Box>
    );
}

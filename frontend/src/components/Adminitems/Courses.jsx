/* eslint-disable */
/* eslint-disable no-restricted-globals, no-undef */
import {
  Box,
  Button,
  ButtonGroup,
  Flex,
  Grid,
  IconButton,
  Select,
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
  RadioGroup,
  Radio,
  CheckboxGroup,
  Checkbox,
  Stack,
  Progress,
  Badge,
  Heading,
  Spinner,
  Divider,
  Textarea,
  useColorModeValue
} from "@chakra-ui/react";
import React, { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DEPARTMENTS } from "../../constants/departments";
import { Table, Thead, Tbody, Tr, Th, Td } from "@chakra-ui/react";
import { AddIcon, EditIcon } from "@chakra-ui/icons";
import AddCourse from "./AddCourse";
import { Select as AntSelect, DatePicker, Table as AntTable, Dropdown as AntDropdown, Tag as AntTag } from "antd";
import {
  MoreVertical,
  Edit3,
  Trash2,
  UserPlus,
} from "lucide-react";
import dayjs from "dayjs";
import {
  BookOpen,
  Package,
  Building2,
  Lock,
  Unlock,
  Target,
  Globe,
  Ban,
  Users,
  CheckCircle2,
  BarChart3,
  Send,
  User,
  Download,
  Clock,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import convertDateFormat, {
  deleteProduct,
  getProduct,
} from "../../Redux/AdminReducer/action";
import AdminNavTop from "../AdminNavTop";
import Navbar from "../UserComponents/UserNavbar";
import axios from "axios";
import { useModalToast } from "../../context/GlobalModalToast";
import PageHeader from "../shared/PageHeader";

const Courses = () => {
  const store = useSelector((store) => store.AdminReducer.data);
  const dispatch = useDispatch();
  const { toast, confirm } = useModalToast();
  const [coursesList, setCoursesList] = useState([]);
  const [page, setPage] = useState(1);
  const [tablePage, setTablePage] = useState(1);
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState("desc");
  const [sortBy, setSortBy] = useState("createdAt");
  const [companies, setCompanies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const limit = 10;
  const userRole = useSelector(state => state.UserReducer.role);
  const { isOpen: isCreateCourseOpen, onOpen: onCreateCourseOpen, onClose: onCreateCourseClose } = useDisclosure();
  const fileInputRef = useRef(null);
  const bundleContainerBg = useColorModeValue("white", "rgba(15, 23, 42, 0.7)");
  const bundleContainerBorder = useColorModeValue("purple.100", "rgba(255, 255, 255, 0.08)");
  const bundleCardBg = useColorModeValue("purple.50", "rgba(15, 23, 42, 0.5)");
  const bundleCardBorder = useColorModeValue("purple.200", "rgba(255, 255, 255, 0.08)");
  const emptyBundleBg = useColorModeValue("purple.50", "rgba(15, 23, 42, 0.4)");
  const emptyBundleBorder = useColorModeValue("purple.200", "rgba(255, 255, 255, 0.1)");
  const headingColor = useColorModeValue("gray.800", "white");
  const textColor = useColorModeValue("gray.500", "gray.300");
  const creatorTextColor = useColorModeValue("gray.400", "gray.400");
  const courseSize = useBreakpointValue({ base: "md", sm: "lg", md: "xl" });
  const tableSize = useBreakpointValue({ base: "sm", sm: "md", md: "lg" });

  const { isOpen: isAssignOpen, onOpen: onAssignOpen, onClose: onAssignClose } = useDisclosure();
  const { isOpen: isReportOpen, onOpen: onReportOpen, onClose: onReportClose } = useDisclosure();
  const [activeCourseId, setActiveCourseId] = useState("");
  const [activeCourseTitle, setActiveCourseTitle] = useState("");
  const [assignMode, setAssignMode] = useState("individual");
  const [assignEmail, setAssignEmail] = useState("");
  const [assignDept, setAssignDept] = useState("All");
  const [assignCompany, setAssignCompany] = useState("All");
  const [assignDueDate, setAssignDueDate] = useState("");
  const [isAssigning, setIsAssigning] = useState(false);
  const [enrollmentReport, setEnrollmentReport] = useState([]);
  const [isReportLoading, setIsReportLoading] = useState(false);
  const [reportStartDate, setReportStartDate] = useState("");
  const [reportEndDate, setReportEndDate] = useState("");

  // Course Bundles features
  const [activeTab, setActiveTab] = useState("courses");
  const [bundles, setBundles] = useState([]);
  const [isBundlesLoading, setIsBundlesLoading] = useState(false);
  const { isOpen: isCreateBundleOpen, onOpen: onCreateBundleOpen, onClose: onCreateBundleClose } = useDisclosure();
  const { isOpen: isBundleInviteOpen, onOpen: onBundleInviteOpen, onClose: onBundleInviteClose } = useDisclosure();
  const [bundleTitle, setBundleTitle] = useState("");
  const [bundleDesc, setBundleDesc] = useState("");
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [activeBundleId, setActiveBundleId] = useState("");
  const [activeBundleTitle, setActiveBundleTitle] = useState("");
  const [bundleInviteEmail, setBundleInviteEmail] = useState("");
  const [bundleInviteDueDate, setBundleInviteDueDate] = useState("");
  const [isInviteSubmitting, setIsInviteSubmitting] = useState(false);
  const [isBundleCreating, setIsBundleCreating] = useState(false);
  const [isBundleEditMode, setIsBundleEditMode] = useState(false);
  const [allCoursesRaw, setAllCoursesRaw] = useState([]);

  const fetchBundles = async () => {
    setIsBundlesLoading(true);
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/courses/bundles`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBundles(res.data);
    } catch (err) {
      console.error("Failed to load course bundles", err);
    } finally {
      setIsBundlesLoading(false);
    }
  };

  const fetchAllCoursesRaw = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      // Fetch all courses without pagination for selection list
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/courses?limit=100`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAllCoursesRaw(res.data.course || res.data.courses || (Array.isArray(res.data) ? res.data : []));
    } catch (err) {
      console.error("Failed to load all courses raw list", err);
    }
  };

  useEffect(() => {
    axios.get(`${process.env.REACT_APP_API_URL}/api/categories`)
      .then((res) => setCategories(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activeTab === "bundles") {
      fetchBundles();
      fetchAllCoursesRaw();
    }
  }, [activeTab]);

  const handleOpenCreateBundle = () => {
    fetchAllCoursesRaw();
    setIsBundleEditMode(false);
    setSelectedCourses([]);
    setBundleTitle("");
    setBundleDesc("");
    onCreateBundleOpen();
  };

  const handleOpenEditBundle = (bundle) => {
    fetchAllCoursesRaw();
    setIsBundleEditMode(true);
    setActiveBundleId(bundle._id);
    setBundleTitle(bundle.title);
    setBundleDesc(bundle.description || "");
    setSelectedCourses(bundle.courses?.map(c => c._id || c) || []);
    onCreateBundleOpen();
  };

  const handleCreateBundleSubmit = async () => {
    if (!bundleTitle.trim()) {
      toast({ title: "Missing Title", description: "Please enter a bundle title.", status: "warning" });
      return;
    }
    if (selectedCourses.length === 0) {
      toast({ title: "No Courses", description: "Please select at least one course for the bundle.", status: "warning" });
      return;
    }
    setIsBundleCreating(true);
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      if (isBundleEditMode) {
        await axios.put(`${process.env.REACT_APP_API_URL}/api/courses/bundles/${activeBundleId}`, {
          title: bundleTitle,
          description: bundleDesc,
          courses: selectedCourses
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast({ title: "Bundle Updated", status: "success", duration: 2000 });
      } else {
        await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/bundles/add`, {
          title: bundleTitle,
          description: bundleDesc,
          courses: selectedCourses
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast({ title: "Bundle Created", status: "success", duration: 2000 });
      }
      onCreateBundleClose();
      setBundleTitle("");
      setBundleDesc("");
      setSelectedCourses([]);
      fetchBundles();
    } catch (err) {
      toast({ title: "Error", description: "Failed to save bundle: " + (err.response?.data?.message || err.message), status: "error" });
    } finally {
      setIsBundleCreating(false);
    }
  };

  const handleBundleInviteSubmit = async () => {
    const trimmedEmail = bundleInviteEmail.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      toast({ title: "Valid Email Required", description: "Please enter a valid employee email address.", status: "warning" });
      return;
    }
    setIsInviteSubmitting(true);
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/bundles/${activeBundleId}/invite`, {
        email: trimmedEmail,
        dueDate: bundleInviteDueDate || undefined
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({
        title: res.data.smtpSuccess ? "Email Notification Sent" : "Assigned (Email Pending)",
        description: res.data.message,
        status: res.data.smtpSuccess ? "success" : "warning",
        duration: 3500
      });
      onBundleInviteClose();
      setBundleInviteEmail("");
      setBundleInviteDueDate("");
    } catch (err) {
      toast({ title: "Error", description: "Failed to send bundle invite: " + (err.response?.data?.message || err.message), status: "error" });
    } finally {
      setIsInviteSubmitting(false);
    }
  };

  const handleDeleteBundle = async (bundleId, bundleTitle) => {
    const confirmed = await confirm({ title: "Delete Bundle", description: `Are you sure you want to delete the bundle "${bundleTitle}"? This will not delete the individual courses.`, confirmText: "Delete", status: "warning" });
    if (!confirmed) return;
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/courses/bundles/${bundleId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ title: "Bundle Deleted", description: `"${bundleTitle}" has been removed.`, status: "success", duration: 2000 });
      fetchBundles();
    } catch (err) {
      toast({ title: "Error", description: "Failed to delete bundle: " + (err.response?.data?.message || err.message), status: "error" });
    }
  };

  const handleDownloadCSV = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      let endpoint = activeCourseId
        ? `${process.env.REACT_APP_API_URL}/api/reports/progress/csv/${activeCourseId}`
        : `${process.env.REACT_APP_API_URL}/api/reports/progress/csv`;
      
      const queryParams = new URLSearchParams();
      if (reportStartDate) queryParams.append('startDate', reportStartDate);
      if (reportEndDate) queryParams.append('endDate', reportEndDate);
      const queryString = queryParams.toString();
      if (queryString) endpoint += `?${queryString}`;
      const res = await axios.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      
      const blob = new Blob([res.data], { type: 'text/csv' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `SkillUp_Progress_${activeCourseTitle || 'All'}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      toast({ title: "Download Error", description: "Failed to download CSV: " + (err.response?.data?.message || err.message), status: "error" });
    }
  };

  const handleDownloadExcel = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      let endpoint = activeCourseId
        ? `${process.env.REACT_APP_API_URL}/api/reports/progress/excel/${activeCourseId}`
        : `${process.env.REACT_APP_API_URL}/api/reports/progress/excel`;
      
      const queryParams = new URLSearchParams();
      if (reportStartDate) queryParams.append('startDate', reportStartDate);
      if (reportEndDate) queryParams.append('endDate', reportEndDate);
      const queryString = queryParams.toString();
      if (queryString) endpoint += `?${queryString}`;
      const res = await axios.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `SkillUp_Progress_${activeCourseTitle || 'All'}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      toast({ title: "Download Error", description: "Failed to download Excel: " + (err.response?.data?.message || err.message), status: "error" });
    }
  };


  const handleSearch = (e) => {
    setSearch(e.target.value);
  };
  const handleSelect = (e) => {
    const { value } = e.target;
    // value is like "createdAt_desc", "createdAt_asc", "title_asc", "title_desc"
    const [field, dir] = value.split('_');
    setSortBy(field);
    setOrder(dir);
  };

  useEffect(() => {
    setTablePage(1);
    dispatch(getProduct(page, limit, search, order, sortBy, selectedCompany, selectedCategory));
  }, [page, search, order, sortBy, limit, selectedCompany, selectedCategory, dispatch]);

  useEffect(() => {
    if (userRole === "super_admin") {
      const fetchCompanies = async () => {
        try {
          const token = JSON.parse(localStorage.getItem("user"))?.token || "";
          const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/auth/companies`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setCompanies(res.data);
        } catch (err) {
          console.error("Failed to fetch companies", err);
        }
      };
      fetchCompanies();
    }
  }, [userRole]);

  useEffect(() => {
    if (store) {
      setCoursesList(store);
    }
  }, [store]);

  const handleDelete = (id, title) => {
    dispatch(deleteProduct(id));
    setCoursesList(prev => prev.filter(c => c._id !== id));
    toast({ title: `${title} Deleted`, status: "success", duration: 2000 });
  };

  const handleToggleInviteOnly = async (courseId) => {
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/${courseId}/toggle-invite-only`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setCoursesList(prev => prev.map(c => c._id === courseId ? { ...c, isInviteOnly: res.data.isInviteOnly } : c));
      toast({ title: "Status Updated", description: res.data.message, status: "success", duration: 2000 });
    } catch (err) {
      toast({ title: "Error", description: "Failed to update course status", status: "error" });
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

  const handleOpenAssignModal = (courseId, title) => {
    setActiveCourseId(courseId);
    setActiveCourseTitle(title);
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
        toast({ title: "Valid Email Required", description: "Please enter a valid employee email address.", status: "warning" });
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
          title: res.data.smtpSuccess ? "Course Assigned & Email Sent" : "Course Assigned (Email Failed)",
          description: res.data.message || `Successfully assigned ${trimmedEmail} to this course!`,
          status: res.data.smtpSuccess ? "success" : "warning",
          duration: 3500
        });
        onAssignClose();
        setAssignEmail("");
        setAssignDueDate("");
      } catch (err) {
        toast({ title: "Error", description: "Failed to send invite: " + (err.response?.data?.message || err.message), status: "error" });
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
          companyId: assignCompany,
          dueDate: assignDueDate || undefined
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast({ title: "Assignment Complete", description: res.data.message, status: "success", duration: 2000 });
        onAssignClose();
        setAssignDueDate("");
      } catch (err) {
        toast({ title: "Error", description: "Failed to complete group assignment: " + (err.response?.data?.message || err.message), status: "error" });
      } finally {
        setIsAssigning(false);
      }
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/courses/bulk-template`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = 'Course_Bulk_Upload_Template.xlsx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      toast({ title: "Error", description: "Failed to download template", status: "error" });
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      toast({ title: "Uploading...", description: "Please wait while we process the Excel file.", status: "info" });
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/bulk-upload`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      toast({ title: "Success", description: res.data.message, status: "success", duration: 3000 });
      dispatch(getProduct(page, limit, search, order, sortBy, selectedCompany, selectedCategory)); // refresh list
    } catch (err) {
      toast({ title: "Upload Failed", description: err.response?.data?.message || err.message, status: "error" });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Pagination is handled client-side by AntTable (default pageSize: 10)

  return (
    <Box w="100%">
      <Box>
        <PageHeader
          icon={<BookOpen size={22} />}
          title="Course Management"
          subtitle="Create, organize, and assign training courses and curriculum bundles."
          mb={5}
        />
        <AdminNavTop handleSearch={handleSearch} placeholder="Search courses..." />

        {/* PREMIUM SUB-TAB BAR */}
        <Flex gap={3} my={6} borderBottom="1px solid" borderColor="app.border" pb={4}>
          <Button
            variant={activeTab === "courses" ? "crmPrimary" : "crmSecondary"}
            size="sm"
            leftIcon={<BookOpen size={15} />}
            onClick={() => setActiveTab("courses")}
            px={5}
          >
            Active Courses
          </Button>
          <Button
            variant={activeTab === "bundles" ? "crmPrimary" : "crmSecondary"}
            size="sm"
            leftIcon={<Package size={15} />}
            onClick={() => setActiveTab("bundles")}
            px={5}
          >
            Course Bundles
          </Button>
        </Flex>

        {activeTab === "courses" ? (
          <Box className={`course ${courseSize}`}>
            <Flex
              align="center"
              justify="end"
              flexWrap="wrap"
              gap={4}
              mb={4}
            >
              <Flex gap={3} flexWrap="wrap" align="center">
                {userRole === "super_admin" && (
                  <AntSelect
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    placeholder="All Branches"
                    style={{ width: 170 }}
                    value={selectedCompany || undefined}
                    onChange={(val) => setSelectedCompany(val || "")}
                    options={companies.map(c => ({ value: c.companyId, label: c.companyName }))}
                  />
                )}
                <AntSelect
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="All Departments"
                  style={{ width: 175 }}
                  value={selectedCategory || undefined}
                  onChange={(val) => setSelectedCategory(val || "")}
                  options={[...new Set([...categories.map(c => c.name).filter(Boolean), ...DEPARTMENTS])].map((dept) => ({ value: dept, label: dept }))}
                />
                <AntSelect
                  style={{ width: 195 }}
                  defaultValue="createdAt_desc"
                  onChange={(val) => handleSelect({ target: { value: val } })}
                  options={[
                    { value: "createdAt_desc", label: "Latest First (Default)" },
                    { value: "createdAt_asc", label: "Oldest First" },
                    { value: "title_asc", label: "Title A → Z" },
                    { value: "title_desc", label: "Title Z → A" },
                  ]}
                />
                <Button onClick={onCreateCourseOpen} variant="crmPrimary" size="sm" whiteSpace="nowrap">
                  + Create Course
                </Button>
                <Button variant="crmSecondary" size="sm" whiteSpace="nowrap" onClick={handleDownloadTemplate}>
                  Download Template
                </Button>
                <Button variant="crmSecondary" size="sm" whiteSpace="nowrap" onClick={() => fileInputRef.current?.click()}>
                  Excel Upload
                </Button>
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: "none" }}
                  accept=".xlsx, .xls, .zip"
                  onChange={handleFileUpload}
                />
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
                dataSource={coursesList || []}
                pagination={{
                  current: tablePage,
                  pageSize: 10,
                  showSizeChanger: false,
                  onChange: (p) => setTablePage(p),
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
                        {userRole === "super_admin" && el?.companyId && (
                          <AntTag
                            color="purple"
                            icon={<Building2 size={11} />}
                            style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 6, fontSize: 11, fontWeight: 600, margin: 0, padding: "2px 8px" }}
                          >
                            {companies.find(c => c.companyId === el.companyId)?.companyName || "Unknown"}
                          </AntTag>
                        )}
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
                              icon={<Users size={11} />}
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
                    render: (_, el) => el?.teacher || el?.createdBy?.fullName || "Admin",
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
                          label: <Link to={`/admin/edit/${el?._id}`}>Edit Course</Link>,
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
        ) : (
          /* PREMIUM COURSE BUNDLES SUB-VIEW */
          <Box bg={bundleContainerBg} borderRadius="3xl" p={6} border="1px solid" borderColor={bundleContainerBorder} boxShadow="sm" mx={4}>
            <Flex justify="space-between" align="center" mb={6} wrap="wrap" gap={4}>
              <VStack align="flex-start" spacing={1}>
                <Flex align="center" gap={2}>
                  <Package size={20} />
                  <Heading size="md" color={headingColor} fontWeight="800">Course Bundles Dashboard</Heading>
                </Flex>
                <Text fontSize="xs" color={textColor} fontWeight="600">Combine multiple courses together as unified compliance-tracked bundles.</Text>
              </VStack>
              <Button 
                bgGradient="linear(to-r, purple.500, purple.600)"
                color="white" 
                borderRadius="xl" 
                onClick={handleOpenCreateBundle}
                _hover={{ bgGradient: "linear(to-r, purple.600, purple.700)", transform: "translateY(-2px)" }}
                _active={{ bgGradient: "linear(to-r, purple.600, purple.700)" }}
                transition="all 0.2s"
              >
                + Create Course Bundle
              </Button>
            </Flex>

            {isBundlesLoading ? (
              <VStack py={20}>
                <Spinner size="xl" color="purple.500" />
                <Text color={textColor} mt={4} fontWeight="semibold">Loading course bundles...</Text>
              </VStack>
            ) : bundles.length === 0 ? (
              <VStack py={20} spacing={2} textAlign="center" bg={emptyBundleBg} borderRadius="2xl" border="1px dashed" borderColor={emptyBundleBorder}>
                <Text fontSize="lg" fontWeight="700" color={headingColor}>No Bundles Created Yet</Text>
                <Text color={textColor} fontSize="sm">Combine your SkillUp training modules to assign curated multi-course cohorts with unified deadlines.</Text>
              </VStack>
            ) : (
              <Grid templateColumns={{ base: "1fr", lg: "repeat(2, 1fr)" }} gap={6}>
                {bundles.map((bundle) => (
                  <Box 
                    key={bundle._id} 
                    border="1px solid" 
                    borderColor={bundleCardBorder} 
                    borderRadius="2xl" 
                    p={5} 
                    bg={bundleCardBg} 
                    boxShadow="sm"
                    _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
                    transition="all 0.2s"
                  >
                    <VStack align="stretch" spacing={4}>
                      <Box>
                        <Heading size="sm" color={headingColor} fontWeight="800">{bundle.title}</Heading>
                        <Text fontSize="xs" color={textColor} mt={1}>{bundle.description || "No description provided."}</Text>
                      </Box>
                      
                      <Divider />

                      <Box>
                        <Text fontSize="xs" fontWeight="700" color="purple.700" mb={2} textTransform="uppercase" letterSpacing="0.5px">
                          Included Courses ({bundle.courses?.length || 0})
                        </Text>
                        <Flex wrap="wrap" gap={2}>
                          {bundle.courses?.map((course) => (
                            <Badge 
                              key={course._id} 
                              colorScheme="purple" 
                              variant="subtle" 
                              borderRadius="lg" 
                              px={3} 
                              py={1} 
                              fontSize="xs"
                              fontWeight="600"
                            >
                              <Flex align="center" gap={1.5}><BookOpen size={13} /><span>{course.title}</span></Flex>
                            </Badge>
                          ))}
                        </Flex>
                      </Box>

                      <Divider />

                      <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
                        <Text fontSize="xs" color={creatorTextColor}>Created by: {bundle.createdBy?.fullName || "Admin"}</Text>
                        <HStack spacing={2}>
                          <Button 
                            size="sm" 
                            colorScheme="red" 
                            variant="ghost"
                            borderRadius="xl"
                            onClick={() => handleDeleteBundle(bundle._id, bundle.title)}
                          >
                            Delete
                          </Button>
                          <Button 
                            size="sm" 
                            colorScheme="purple" 
                            variant="outline"
                            borderRadius="xl"
                            onClick={() => handleOpenEditBundle(bundle)}
                          >
                            Edit
                          </Button>
                          <Button 
                            size="sm" 
                            bgGradient="linear(to-r, purple.500, purple.600)"
                            color="white" 
                            borderRadius="xl"
                            onClick={() => {
                              setActiveBundleId(bundle._id);
                              setActiveBundleTitle(bundle.title);
                              onBundleInviteOpen();
                            }}
                            _hover={{ bgGradient: "linear(to-r, purple.600, purple.700)", transform: "translateY(-1px)" }}
                            _active={{ bgGradient: "linear(to-r, purple.600, purple.700)" }}
                            transition="all 0.2s"
                          >
                            <Flex align="center" gap={1.5}><Send size={13} /><span>Invite Employee</span></Flex>
                          </Button>
                        </HStack>
                      </Flex>
                    </VStack>
                  </Box>
                ))}
              </Grid>
            )}
          </Box>
        )}
      </Box>

      {/* ASSIGN TRAINING MODAL */}
      <Modal isOpen={isAssignOpen} onClose={onAssignClose} size="lg">
        <ModalOverlay backdropFilter="blur(8px)" />
        <ModalContent borderRadius="2xl" overflow="hidden" boxShadow="2xl" bg={bundleContainerBg} color={headingColor}>
          <ModalHeader className="premium-gradient" color="white" py={5}>
            <VStack align="flex-start" spacing={1}>
              <Flex align="center" gap={2}>
                <Target size={18} />
                <Text fontSize="lg" fontWeight="800">Assign Corporate Training</Text>
              </Flex>
              <Text fontSize="xs" opacity={0.9} fontWeight="semibold">Course: {activeCourseTitle}</Text>
            </VStack>
          </ModalHeader>
          <ModalCloseButton color="white" top={4} />
          <ModalBody p={6} bg={emptyBundleBg}>
            <VStack spacing={5} align="stretch">
              <FormControl>
                <FormLabel fontWeight="700" color={headingColor} fontSize="sm">Assignment Mode</FormLabel>
                <RadioGroup value={assignMode} onChange={setAssignMode} colorScheme="purple">
                  <HStack spacing={6}>
                    <Radio value="individual"><Flex align="center" gap={1.5}><User size={14} /><span>Individual Employee</span></Flex></Radio>
                    <Radio value="group"><Flex align="center" gap={1.5}><Users size={14} /><span>Group / Department</span></Flex></Radio>
                  </HStack>
                </RadioGroup>
              </FormControl>

              {assignMode === 'individual' ? (
                <FormControl isRequired>
                  <FormLabel fontWeight="700" color={headingColor} fontSize="sm">Employee Corporate Email</FormLabel>
                  <Input 
                    placeholder="employee@company.com" 
                    bg={bundleContainerBg} 
                    borderRadius="xl"
                    value={assignEmail} 
                    onChange={(e) => setAssignEmail(e.target.value)} 
                  />
                </FormControl>
              ) : (
                <>
                  {userRole === "super_admin" && (
                    <FormControl isRequired mb={4}>
                      <FormLabel fontWeight="700" color={headingColor} fontSize="sm">Select Target Branch / Company</FormLabel>
                      <AntSelect
                        showSearch
                        optionFilterProp="label"
                        style={{ width: "100%" }}
                        value={assignCompany}
                        onChange={(val) => setAssignCompany(val)}
                        options={[
                          { value: "All", label: "All Branches" },
                          ...companies.map((c) => ({ value: c.companyId, label: c.companyName })),
                        ]}
                      />
                    </FormControl>
                  )}
                  <FormControl isRequired>
                    <FormLabel fontWeight="700" color={headingColor} fontSize="sm">Select Target Department / Sector</FormLabel>
                    <AntSelect
                      showSearch
                      optionFilterProp="label"
                      style={{ width: "100%" }}
                      value={assignDept}
                      onChange={(val) => setAssignDept(val)}
                      options={[
                        { value: "All", label: "All Corporate Departments" },
                        ...DEPARTMENTS.map((d) => ({ value: d, label: d })),
                      ]}
                    />
                  </FormControl>
                </>
              )}

              <FormControl>
                <FormLabel fontWeight="700" color={headingColor} fontSize="sm">Set Training Due Date (Optional)</FormLabel>
                <DatePicker
                  format="DD-MM-YYYY"
                  style={{ width: "100%" }}
                  placeholder="Select due date"
                  value={assignDueDate ? dayjs(assignDueDate, "YYYY-MM-DD") : null}
                  onChange={(d) => setAssignDueDate(d ? d.format("YYYY-MM-DD") : "")}
                />
                <Text fontSize="xs" color={textColor} mt={1}>
                  Leave empty if there is no deadline. Overdue indicators will trigger automatically after this date.
                </Text>
              </FormControl>
            </VStack>
          </ModalBody>
          <ModalFooter py={4}>
            <Button variant="ghost" borderRadius="xl" onClick={onAssignClose} mr={3}>
              Cancel
            </Button>
            <Button 
              bgGradient="linear(to-r, purple.500, purple.600)"
              color="white" 
              borderRadius="xl" 
              onClick={handleAssignSubmit}
              isLoading={isAssigning}
              loadingText="Assigning..."
              _hover={{ bgGradient: "linear(to-r, purple.600, purple.700)", transform: "translateY(-2px)" }}
              _active={{ bgGradient: "linear(to-r, purple.600, purple.700)" }}
              transition="all 0.2s"
            >
              Confirm Assignment
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* LIVE COMPLIANCE & PROGRESS REPORT MODAL */}
      <Modal isOpen={isReportOpen} onClose={onReportClose} size="5xl" scrollBehavior="inside" isCentered>
        <ModalOverlay backdropFilter="blur(6px)" />
        <ModalContent maxW="1080px" w="92vw" h="80vh" maxH="82vh" borderRadius="2xl" overflow="hidden" boxShadow="2xl" bg="app.surface" color="app.text">
          <ModalHeader
            bgGradient="linear(to-r, #5546CC, #7C6FF7)"
            color="white"
            py={5}
            px={6}
            pr={14}
            borderBottom="none"
          >
            <Flex align="center" justify="space-between" wrap="wrap" gap={4}>
              <VStack align="flex-start" spacing={0.5}>
                <Flex align="center" gap={2} color="white">
                  <BarChart3 size={20} />
                  <Heading size="md" fontWeight="800" color="white">Compliance & Progress Dashboard</Heading>
                </Flex>
                <Text fontSize="xs" color="whiteAlpha.900" fontWeight="500">
                  Real-time status for course: {activeCourseTitle}
                </Text>
              </VStack>

              <HStack spacing={3} wrap="wrap" align="flex-end">
                <FormControl w="155px">
                  <FormLabel fontSize="11px" mb={1} color="whiteAlpha.900" fontWeight="600">Start Date (From)</FormLabel>
                  <DatePicker
                    size="small"
                    format="DD-MM-YYYY"
                    style={{ width: "100%" }}
                    value={reportStartDate ? dayjs(reportStartDate, "YYYY-MM-DD") : null}
                    onChange={(d) => setReportStartDate(d ? d.format("YYYY-MM-DD") : "")}
                  />
                </FormControl>
                <FormControl w="155px">
                  <FormLabel fontSize="11px" mb={1} color="whiteAlpha.900" fontWeight="600">End Date (To)</FormLabel>
                  <DatePicker
                    size="small"
                    format="DD-MM-YYYY"
                    style={{ width: "100%" }}
                    value={reportEndDate ? dayjs(reportEndDate, "YYYY-MM-DD") : null}
                    onChange={(d) => setReportEndDate(d ? d.format("YYYY-MM-DD") : "")}
                  />
                </FormControl>
                <Button
                  size="sm"
                  variant="crmSecondary"
                  onClick={handleDownloadCSV}
                >
                  <Flex align="center" gap={1.5}><Download size={14} /><span>Export CSV</span></Flex>
                </Button>
                <Button
                  size="sm"
                  variant="crmSecondary"
                  onClick={handleDownloadExcel}
                >
                  <Flex align="center" gap={1.5}><Download size={14} /><span>Export Excel</span></Flex>
                </Button>
              </HStack>
            </Flex>
          </ModalHeader>
          <ModalCloseButton color="white" top={5} right={5} />
          <ModalBody p={6} overflowY="auto" bg="app.bg">
            {isReportLoading ? (
              <VStack py={20} spacing={4}>
                <Spinner size="xl" color="purple.500" />
                <Text color="app.textMuted" fontWeight="600">Generating compliance report...</Text>
              </VStack>
            ) : enrollmentReport.length === 0 ? (
              <VStack py={20} spacing={2} textAlign="center">
                <Text fontSize="xl" fontWeight="700" color="app.text">No Assignments Yet</Text>
                <Text color="app.textMuted" fontSize="sm">This course has not been assigned or enrolled by any corporate employee yet.</Text>
              </VStack>
            ) : (
              <Box overflowX="auto" bg="app.surface" borderRadius="2xl" boxShadow="sm" p={4} border="1px solid" borderColor="app.border">
                <Table variant="simple" size="md">
                  <Thead bg="app.raised">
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
                              <Text fontWeight="700" color={headingColor}>{item.userId?.fullName || 'N/A'}</Text>
                              <Text fontSize="xs" color={textColor}>{item.userId?.email || 'N/A'}</Text>
                            </Box>
                          </Td>
                          <Td fontWeight="semibold" color="gray.600">{item.userId?.department || 'N/A'}</Td>
                          <Td color={textColor}>{item.userId?.sector || 'N/A'}</Td>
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
                              <Badge colorScheme="red" variant="subtle" borderRadius="xl" px={2.5}>
                                <Flex align="center" gap={1}><Clock size={11} /><span>Yes</span></Flex>
                              </Badge>
                            ) : (
                              <Text color={creatorTextColor} fontSize="sm">-</Text>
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

      {/* CREATE COURSE BUNDLE MODAL */}
      <Modal isOpen={isCreateBundleOpen} onClose={onCreateBundleClose} size="lg">
        <ModalOverlay backdropFilter="blur(8px)" />
        <ModalContent borderRadius="2xl" overflow="hidden" boxShadow="2xl" bg={bundleContainerBg} color={headingColor}>
          <ModalHeader className="premium-gradient" color="white" py={5}>
            <VStack align="flex-start" spacing={1}>
              <Flex align="center" gap={2}>
              <Package size={18} />
              <Text fontSize="lg" fontWeight="800">{isBundleEditMode ? "Edit Course Bundle" : "Create Course Bundle"}</Text>
            </Flex>
              <Text fontSize="xs" opacity={0.9} fontWeight="semibold">{isBundleEditMode ? "Modify bundle details and select which courses to include or exclude." : "Combine multiple training modules into a single cohort target."}</Text>
            </VStack>
          </ModalHeader>
          <ModalCloseButton color="white" top={5} />
          
          <ModalBody py={6} px={8}>
            <VStack spacing={6}>
              <FormControl isRequired>
                <FormLabel fontWeight="700" color={headingColor} fontSize="sm">Bundle Title</FormLabel>
                <Input 
                  placeholder="e.g. Core Accounting & Finance Roster" 
                  value={bundleTitle} 
                  onChange={(e) => setBundleTitle(e.target.value)} 
                  borderRadius="xl"
                  bg={bundleContainerBg}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontWeight="700" color={headingColor} fontSize="sm">Description / Scope</FormLabel>
                <Textarea 
                  placeholder="Briefly describe the purpose of this learning bundle..." 
                  value={bundleDesc} 
                  onChange={(e) => setBundleDesc(e.target.value)} 
                  borderRadius="xl"
                  bg={bundleContainerBg}
                  rows={3}
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontWeight="700" color={headingColor} fontSize="sm" mb={3}>
                  Select Courses to Include ({selectedCourses.length} selected)
                </FormLabel>
                <Box 
                  maxH="200px" 
                  overflowY="auto" 
                  border="1px solid" 
                  borderColor="gray.200" 
                  borderRadius="xl" 
                  p={4} 
                  bg={emptyBundleBg}
                >
                  {allCoursesRaw.length === 0 ? (
                    <Text fontSize="xs" color={textColor}>No active courses available to bundle.</Text>
                  ) : (
                    <Stack spacing={2.5}>
                      {allCoursesRaw.map(course => (
                        <Checkbox 
                          key={course._id} 
                          value={course._id}
                          colorScheme="purple"
                          isChecked={selectedCourses.includes(course._id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCourses(prev => [...prev, course._id]);
                            } else {
                              setSelectedCourses(prev => prev.filter(id => id !== course._id));
                            }
                          }}
                        >
                          <Text fontSize="sm" fontWeight="600" color={headingColor}>{course.title}</Text>
                        </Checkbox>
                      ))}
                    </Stack>
                  )}
                </Box>
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter bg={emptyBundleBg} borderTop="1px solid" borderColor={bundleContainerBorder} py={4}>
            <Button variant="ghost" borderRadius="xl" onClick={onCreateBundleClose} mr={3}>
              Cancel
            </Button>
            <Button 
              bgGradient="linear(to-r, purple.500, purple.600)"
              color="white" 
              borderRadius="xl" 
              onClick={handleCreateBundleSubmit}
              isLoading={isBundleCreating}
              loadingText={isBundleEditMode ? "Saving..." : "Creating..."}
              _hover={{ bgGradient: "linear(to-r, purple.600, purple.700)", transform: "translateY(-2px)" }}
              _active={{ bgGradient: "linear(to-r, purple.600, purple.700)" }}
              transition="all 0.2s"
            >
              {isBundleEditMode ? "Save Changes" : "Create Bundle"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* INVITE EMPLOYEE TO BUNDLE MODAL */}
      <Modal isOpen={isBundleInviteOpen} onClose={onBundleInviteClose} size="md">
        <ModalOverlay backdropFilter="blur(8px)" />
        <ModalContent borderRadius="2xl" overflow="hidden" boxShadow="2xl" bg={bundleContainerBg} color={headingColor}>
          <ModalHeader className="premium-gradient" color="white" py={5}>
            <VStack align="flex-start" spacing={1}>
              <Flex align="center" gap={2}>
              <Send size={18} />
              <Text fontSize="lg" fontWeight="800">Invite Employee to Bundle</Text>
            </Flex>
              <Text fontSize="xs" opacity={0.9} fontWeight="semibold">Bundle: {activeBundleTitle}</Text>
            </VStack>
          </ModalHeader>
          <ModalCloseButton color="white" top={5} />
          
          <ModalBody py={6} px={8}>
            <VStack spacing={6}>
              <FormControl isRequired>
                <FormLabel fontWeight="700" color={headingColor} fontSize="sm">Employee Corporate Email</FormLabel>
                <Input 
                  placeholder="employee@company.com" 
                  value={bundleInviteEmail} 
                  onChange={(e) => setBundleInviteEmail(e.target.value)} 
                  borderRadius="xl"
                  bg={bundleContainerBg}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontWeight="700" color={headingColor} fontSize="sm">Set Unified Due Date</FormLabel>
                <DatePicker
                  format="DD-MM-YYYY"
                  style={{ width: "100%" }}
                  placeholder="Select due date"
                  value={bundleInviteDueDate ? dayjs(bundleInviteDueDate, "YYYY-MM-DD") : null}
                  onChange={(d) => setBundleInviteDueDate(d ? d.format("YYYY-MM-DD") : "")}
                />
                <Text fontSize="xs" color={textColor} mt={1}>
                  Leave empty if there is no deadline. Overdue indicators will trigger automatically for all bundled courses after this date.
                </Text>
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter bg={emptyBundleBg} borderTop="1px solid" borderColor={bundleContainerBorder} py={4}>
            <Button variant="ghost" borderRadius="xl" onClick={onBundleInviteClose} mr={3}>
              Cancel
            </Button>
            <Button 
              bgGradient="linear(to-r, purple.500, purple.600)"
              color="white" 
              borderRadius="xl" 
              onClick={handleBundleInviteSubmit}
              isLoading={isInviteSubmitting}
              loadingText="Sending Invite..."
              _hover={{ bgGradient: "linear(to-r, purple.600, purple.700)", transform: "translateY(-2px)" }}
              _active={{ bgGradient: "linear(to-r, purple.600, purple.700)" }}
              transition="all 0.2s"
            >
              Verify & Send Invite
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
      {/* Create Course Modal */}
      <Modal isOpen={isCreateCourseOpen} onClose={onCreateCourseClose} size="2xl" scrollBehavior="inside" isCentered>
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent h="80vh" maxH="82vh">
          <ModalHeader>Create New Course</ModalHeader>
          <ModalCloseButton />
          <ModalBody py={5}>
            <AddCourse
              isModal
              onClose={onCreateCourseClose}
              onSuccess={() => dispatch(getProduct(page, limit, search, order, sortBy, selectedCompany))}
            />
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default Courses;

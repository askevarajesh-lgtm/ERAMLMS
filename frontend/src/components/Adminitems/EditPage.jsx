/* eslint-disable */
/* eslint-disable no-restricted-globals, no-undef */
import BackButton from "../shared/BackButton";
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  Input,
  Textarea,
  useToast,
  Switch,
  Checkbox,
  CheckboxGroup,
  Stack,
  Text,
  VStack,
  HStack,
  Heading,
  Card,
  CardBody,
  IconButton,
  Badge,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Spinner,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Icon,
  useColorModeValue
} from "@chakra-ui/react";
import { FaPlayCircle, FaFilePdf, FaBrain } from "react-icons/fa";
import React, { useState, useEffect } from "react";
import { Select as AntSelect, Upload as AntUpload } from "antd";
import { DEPARTMENTS } from "../../constants/departments";
import { ArrowUpIcon, ArrowDownIcon, DeleteIcon, EditIcon, AddIcon } from "@chakra-ui/icons";
import { Settings, Sparkles, Upload, Link2, FileText, HelpCircle, Presentation } from "lucide-react";
import ModuleFilePreview from "../common/ModuleFilePreview";
import axios from "axios";
import "./edit.css";
import AdminNavTop from "../AdminNavTop";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { patchProduct, getProduct } from "../../Redux/AdminReducer/action";
import { useModalToast } from "../../context/GlobalModalToast";

const EditPage = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const store = useSelector((store) => store.AdminReducer.data) || [];
  const { toast, confirm } = useModalToast();
  const navigate = useNavigate();

  const existedUser = Array.isArray(store) ? store.filter((el) => el && el._id == id) : [];

  let obj = {
    title: existedUser[0]?.title || "",
    description: existedUser[0]?.description || "",
    category: existedUser[0]?.category || "",
    teacher: existedUser[0]?.teacher || "",
    teacherId: existedUser[0]?.teacherId || "",
    isGlobal: existedUser[0]?.isGlobal !== undefined ? existedUser[0]?.isGlobal : true,
    targetSectors: existedUser[0]?.targetSectors || [],
    img: existedUser[0]?.img || existedUser[0]?.thumbnail || "",
    allowComments: existedUser[0]?.allowComments !== undefined ? existedUser[0]?.allowComments : true
  };

  const [detail, setDetail] = useState(obj);
  const [sections, setSections] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customCategory, setCustomCategory] = useState("");
  const [teachers, setTeachers] = useState([]);

  // Section Modal State
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [editingIndex, setEditingIndex] = useState(-1); // -1 means adding new
  const [sectionForm, setSectionForm] = useState({
    title: "",
    type: "video",
    content: "",
    transcript: "",
    isVideoUpload: false});
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);

  const getDisplayFileName = (url) => {
    if (!url || typeof url !== "string") return "";
    if (!url.startsWith("http") && !url.startsWith("/")) return url;
    try {
      const raw = decodeURIComponent(url.split("/").pop().split("?")[0]);
      return raw.replace(/^\d+-/, "").replace(/_[a-z0-9]{6}(?=\.[^.]+$)/i, "");
    } catch {
      return "Uploaded file";
    }
  };
  const [isSaving, setIsSaving] = useState(false);

  // Fetch course details, sections, categories, and teachers on mount
  useEffect(() => {
    const fetchCourseData = async () => {
      setIsLoading(true);
      try {
        const token = JSON.parse(localStorage.getItem("user"))?.token || "";
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/courses/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        setDetail({
          title: res.data.title || "",
          description: res.data.description || "",
          category: res.data.category || "",
          department: res.data.department || "",
          teacher: res.data.teacher || "",
          teacherId: res.data.teacherId || "",
          isGlobal: res.data.isGlobal !== undefined ? res.data.isGlobal : true,
          targetSectors: res.data.targetSectors || [],
          img: res.data.img || res.data.thumbnail || "",
          allowComments: res.data.allowComments !== undefined ? res.data.allowComments : true
        });
        setSections(res.data.sections || []);
      } catch (err) {
        console.error(err);
        toast({ title: "Failed to load course details", status: "error", duration: 3000 });
      } finally {
        setIsLoading(false);
      }
    };

    const fetchCategories = async () => {
      try {
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/categories`);
        setCategories(res.data);
      } catch (err) {
        console.error(err);
      }
    };

    const fetchTeachers = async () => {
      try {
        const token = JSON.parse(localStorage.getItem("user"))?.token || "";
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/auth/teachers`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTeachers(res.data);
      } catch (err) {
        console.error(err);
      }
    };

    fetchCourseData();
    fetchCategories();
    fetchTeachers();
  }, [id, toast]);

  const handleAddCustomCategory = async () => {
    if (!customCategory.trim()) {
      toast({ title: "Please enter category name", status: "warning", duration: 3000 });
      return;
    }
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/categories`, {
        name: customCategory.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ title: "Category added successfully", status: "success", duration: 3000 });
      setDetail(prev => ({ ...prev, category: res.data.name }));
      setCustomCategory("");
      setShowCustomInput(false);
      // fetchCategories();
    } catch (err) {
      toast({ title: err.response?.data?.message || "Failed to add category", status: "error", duration: 3000 });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setDetail((prev) => ({ ...prev, [name]: value }));
  };

  const handleSectionFormChange = (e) => {
    const { name, value } = e.target;
    setSectionForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setIsUploadingThumbnail(true);
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setDetail((prev) => ({
        ...prev,
        img: res.data.url,
        thumbnail: res.data.url
      }));
      toast({ title: "Thumbnail uploaded successfully!", status: "success", duration: 3000 });
    } catch (err) {
      console.error(err);
      toast({ title: "Thumbnail upload failed. Please try again.", status: "error", duration: 3000 });
    } finally {
      setIsUploadingThumbnail(false);
      e.target.value = "";
    }
  };

  // Upload handler for replacement video/PDFs/PPTX (supports AntD Upload customRequest & standard input)
  const handleFileUpload = async (inputOrOptions) => {
    const file = inputOrOptions?.file || inputOrOptions?.target?.files?.[0];
    if (!file) return;

    const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
    if (file.type.startsWith('video/') && file.size > MAX_VIDEO_BYTES) {
      toast({
        title: "Video file too large",
        description: "Maximum allowed video size is 100 MB.",
        status: "warning",
        duration: 4000
      });
      inputOrOptions?.onError?.(new Error("Video exceeds 100 MB limit"));
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setIsUploading(true);
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" }});
      
      const fileName = file.name.toLowerCase();
      const isPdf = file.type === 'application/pdf' || fileName.endsWith('.pdf');
      const isPpt = fileName.endsWith('.pptx') || fileName.endsWith('.ppt') || file.type.includes('presentation') || file.type.includes('powerpoint');
      const isVideo = file.type.startsWith('video/');

      setUploadedFileName(file.name);
      setSectionForm((prev) => ({
        ...prev,
        content: res.data.url,
        transcript: res.data.transcript || prev.transcript || "",
        type: isPpt ? 'powerpoint' : (isPdf ? 'documentation' : (isVideo ? 'video' : prev.type)),
        isVideoUpload: isVideo
      }));
      inputOrOptions?.onSuccess?.(res.data);
      if (isVideo && !res.data.transcript) {
        toast({
          title: "Video uploaded, but no transcript was generated",
          description: "Quiz generation and AI chat won't cover this video. You can paste a transcript in the Video Transcript box before saving.",
          status: "warning",
          duration: 8000
        });
      } else {
        toast({ title: "File uploaded successfully!", status: "success", duration: 3000 });
      }
    } catch (err) {
      console.error(err);
      inputOrOptions?.onError?.(err);
      toast({ title: "Upload failed. Please try again.", status: "error", duration: 3000 });
    } finally {
      setIsUploading(false);
    }
  };

  // Section CRUD Actions
  const openEditSection = (index) => {
    setEditingIndex(index);
    if (index >= 0) {
      setSectionForm({ ...sections[index] });
      setUploadedFileName(getDisplayFileName(sections[index]?.content));
    } else {
      setSectionForm({
        title: "",
        type: "video",
        content: "",
        transcript: "",
        isVideoUpload: false});
      setUploadedFileName("");
    }
    onOpen();
  };

  const saveSection = () => {
    if (!sectionForm.title.trim() || !sectionForm.content.trim()) {
      toast({ title: "Please fill all fields", status: "warning", duration: 3000 });
      return;
    }

    const isDuplicate = sections.some((sec, idx) => 
      sec.title.toLowerCase() === sectionForm.title.toLowerCase() && idx !== editingIndex
    );
    if (isDuplicate) {
      toast({ title: "Module with this name already exists in this course", status: "error", duration: 3000 });
      return;
    }

    const updatedForm = { ...sectionForm };
    const contentLower = updatedForm.content.toLowerCase();
    
    // Auto-detect file types based on URL if not already set by upload handler
    if (!updatedForm.isVideoUpload && updatedForm.type !== 'documentation') {
      if (contentLower.endsWith('.pdf') || contentLower.includes('.pdf?') || updatedForm.content.includes('/api/uploads/pdf')) {
        updatedForm.type = 'documentation';
        updatedForm.isVideoUpload = false;
      } else if (
        updatedForm.content.includes('/api/uploads/') ||
        updatedForm.content.includes('res.cloudinary.com/') ||
        updatedForm.content.includes('digitaloceanspaces.com/') ||
        /\.(mp4|webm|mov|m4v)(\?|$)/i.test(contentLower)
      ) {
        // If it's a hosted upload link (Spaces, Cloudinary, or local) and not a PDF/image, assume video upload
        if (!contentLower.endsWith('.jpg') && !contentLower.endsWith('.jpeg') && !contentLower.endsWith('.png') && !contentLower.endsWith('.webp')) {
           updatedForm.type = 'video';
           updatedForm.isVideoUpload = true;
        }
      } else if (updatedForm.type === 'video') {
        updatedForm.isVideoUpload = false; // YouTube embed
      }
    }

    const updatedSections = [...sections];
    if (editingIndex >= 0) {
      updatedSections[editingIndex] = updatedForm;
      toast({ title: "Module updated in list", status: "info", duration: 2000 });
    } else {
      updatedSections.push(updatedForm);
      toast({ title: "New module added to list", status: "success", duration: 2000 });
    }

    setSections(updatedSections);
    onClose();
  };

  const deleteSection = async (index) => {
    const _c = await confirm({ title: "Confirm", description: "Are you sure you want to delete this module from the course?", status: "warning" }); 
    if (_c) {
      const updated = sections.filter((_, idx) => idx !== index);
      setSections(updated);
      toast({ title: "Module removed", status: "warning", duration: 2000 });
    }
  };

  const moveUp = (index) => {
    if (index === 0) return;
    const updated = [...sections];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    setSections(updated);
  };

  const moveDown = (index) => {
    if (index === sections.length - 1) return;
    const updated = [...sections];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    setSections(updated);
  };

  const handleGenerateFinalQuiz = async () => {
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token;
      toast({ title: "Generating AI Quiz...", description: "Analyzing course material. This may take a minute.", status: "info", duration: 5000 });
      const res = await axios.post(
        `${process.env.REACT_APP_API_URL}/api/courses/${id}/generate-full-quiz`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast({ title: "Success", description: "Final quiz generated and appended!", status: "success", duration: 3000 });
      if (res.data && res.data.course && res.data.course.sections) {
        setSections(res.data.course.sections);
      }
    } catch (err) {
      toast({ title: "Failed to generate quiz", description: err.response?.data?.message || err.message, status: "error", duration: 3000 });
    }
  };

  const handleSubmit = async () => {
    if (isSaving) return; // ignore repeat clicks while a save is in progress
    if (!detail.title.trim()) {
      toast({ title: "Title is required", status: "error", duration: 3000 });
      return;
    }

    const payload = {
      ...detail,
      sections: sections};

    setIsSaving(true);
    try {
      await dispatch(patchProduct(id, payload));
      toast({ title: "Course saved successfully!", status: "success", duration: 3000 });
      setTimeout(() => {
        navigate("/admin/courses");
      }, 1000);
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to save course", description: err.message, status: "error", duration: 5000 });
      setIsSaving(false);
    }
  };

  const bgMain = "transparent";
  const textMain = "app.text";
  const textSub = "app.textMuted";
  const cardBg = "app.surface";
  const cardBorder = "app.border";
  const headerText = useColorModeValue("purple.800", "purple.200");
  const modalBg = "app.surface";
  const inputBg = "app.raised";
  const hoverBg = "app.raised";
  const sectionBg = useColorModeValue("gray.50", "gray.700");
  const activeSectionBg = useColorModeValue("purple.50", "purple.900");
  const blueBg1 = useColorModeValue("blue.50", "blue.900");
  const blueBg2 = useColorModeValue("blue.50", "blue.800");

  if (isLoading) {
    return (
      <Flex h="100vh" align="center" justify="center">
        <Spinner size="xl" color="purple.500" thickness="4px" />
      </Flex>
    );
  }

  return (
    <Box bg={bgMain} pb={10} w="100%">
      <Box w="100%">
        <BackButton mb={4} />
        <Flex align="center" gap={2.5} mb={6}>
          <Box p={2} borderRadius="xl" bg="app.primaryTint" color="app.primary" display="flex">
            <Settings size={20} />
          </Box>
          <Heading size="lg" color={headerText} fontWeight="800">
            Edit Corporate Course Settings (Admin Mode)
          </Heading>
        </Flex>

        <Grid templateColumns={{ base: "1fr", xl: "1fr 1fr" }} gap={{ base: 5, md: 8 }} alignItems="start">
          {/* Metadata Card */}
          <Card borderRadius="2xl" border="1px solid" borderColor={cardBorder} boxShadow="sm" bg={cardBg}>
            <CardBody p={6}>
              <Heading size="sm" mb={4} color={textMain}>Course Metadata</Heading>
              
              <VStack spacing={4} align="stretch">
                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="bold">Course Title</FormLabel>
                  <Input
                    type="text"
                    name="title"
                    value={detail.title}
                    onChange={handleChange}
                    placeholder="Enter Course Title"
                  />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="bold">Course Description</FormLabel>
                  <Textarea
                    name="description"
                    value={detail.description}
                    onChange={handleChange}
                    placeholder="Enter course details, key learning goals..."
                    rows={4}
                  />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="bold">Category</FormLabel>
                  <AntSelect
                    showSearch
                    optionFilterProp="label"
                    style={{ width: "100%" }}
                    placeholder="Select Course Category"
                    value={showCustomInput ? "custom" : (detail.category || undefined)}
                    onChange={(val) => {
                      if (val === "custom") {
                        setShowCustomInput(true);
                        setDetail(prev => ({ ...prev, category: "" }));
                      } else {
                        setShowCustomInput(false);
                        setDetail(prev => ({ ...prev, category: val || "" }));
                      }
                    }}
                    options={[
                      ...categories.map((cat) => ({ value: cat.name, label: cat.name })),
                      { value: "custom", label: "+ Add Custom Category..." },
                    ]}
                  />

                  {showCustomInput && (
                    <Flex mt={2} gap={2}>
                      <Input
                        placeholder="New Category Name"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                      />
                      <Button colorScheme="green" onClick={handleAddCustomCategory}>Add</Button>
                    </Flex>
                  )}
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="bold">Department</FormLabel>
                  <AntSelect
                    showSearch
                    optionFilterProp="label"
                    style={{ width: "100%" }}
                    placeholder="Select Department"
                    value={detail.department || undefined}
                    onChange={(val) => setDetail(prev => ({ ...prev, department: val || "" }))}
                    options={DEPARTMENTS.map((dept) => ({ value: dept, label: dept }))}
                  />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="bold">Instructor</FormLabel>
                  <AntSelect
                    showSearch
                    optionFilterProp="label"
                    style={{ width: "100%" }}
                    placeholder="Select Instructor"
                    value={detail.teacherId || undefined}
                    onChange={(val) => {
                      const selected = teachers.find(t => t._id === val);
                      setDetail(prev => ({
                        ...prev,
                        teacherId: val || "",
                        teacher: selected ? selected.fullName : ""
                      }));
                    }}
                    options={teachers.map((t) => ({ value: t._id, label: `${t.fullName} (${t.email})` }))}
                  />
                </FormControl>

                <FormControl display="flex" alignItems="center">
                  <FormLabel mb="0" fontSize="sm" fontWeight="bold">Enable Discussion & Comments?</FormLabel>
                  <Switch
                    isChecked={detail.allowComments}
                    onChange={(e) => setDetail(prev => ({ ...prev, allowComments: e.target.checked }))}
                    colorScheme="purple"
                  />
                </FormControl>

                <FormControl display="flex" alignItems="center">
                  <FormLabel mb="0" fontSize="sm" fontWeight="bold">Global Training Module (Available to all departments)?</FormLabel>
                  <Switch
                    isChecked={detail.isGlobal}
                    onChange={(e) => setDetail(prev => ({ ...prev, isGlobal: e.target.checked }))}
                  />
                </FormControl>

                {!detail.isGlobal && (
                  <FormControl>
                    <FormLabel fontSize="sm" fontWeight="bold">Select Target Departments / Sectors</FormLabel>
                    <CheckboxGroup
                      colorScheme="purple"
                      value={detail.targetSectors}
                      onChange={(values) => setDetail(prev => ({ ...prev, targetSectors: values }))}
                    >
                      <Stack spacing={2} direction="row" wrap="wrap">
                        {DEPARTMENTS.map((dept) => (
                          <Checkbox key={dept} value={dept}>{dept}</Checkbox>
                        ))}
                      </Stack>
                    </CheckboxGroup>
                  </FormControl>
                )}

                <FormControl>
                  <FormLabel fontSize="sm" fontWeight="bold">Course Thumbnail Image</FormLabel>
                  <Box
                    border="1px dashed"
                    borderColor={cardBorder}
                    borderRadius="xl"
                    p={4}
                    textAlign="center"
                  >
                    {detail.img && (
                      <Box mb={3} position="relative" borderRadius="lg" overflow="hidden" maxH="180px">
                        <img
                          src={detail.img}
                          alt="Course Thumbnail"
                          style={{ width: "100%", maxHeight: "180px", objectFit: "cover", borderRadius: "8px" }}
                        />
                      </Box>
                    )}
                    <HStack justify="center" spacing={3}>
                      <Button
                        as="label"
                        htmlFor="admin-thumbnail-upload"
                        size="sm"
                        colorScheme="purple"
                        variant="outline"
                        leftIcon={<Upload size={14} />}
                        isLoading={isUploadingThumbnail}
                        cursor="pointer"
                      >
                        {detail.img ? "Change Image" : "Upload Image"}
                      </Button>
                      {detail.img && (
                        <Button
                          size="sm"
                          colorScheme="red"
                          variant="ghost"
                          onClick={() => setDetail((prev) => ({ ...prev, img: "", thumbnail: "" }))}
                        >
                          Remove
                        </Button>
                      )}
                    </HStack>
                    <Input
                      id="admin-thumbnail-upload"
                      type="file"
                      accept="image/*"
                      display="none"
                      onChange={handleThumbnailUpload}
                      disabled={isUploadingThumbnail}
                    />
                  </Box>
                </FormControl>
              </VStack>
            </CardBody>
          </Card>

          {/* Curriculum Card */}
          <Card borderRadius="2xl" border="1px solid" borderColor={cardBorder} boxShadow="sm" bg={cardBg} minW={0}>
            <CardBody p={{ base: 4, md: 6 }}>
              <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} direction={{ base: "column", sm: "row" }} flexWrap="wrap" gap={3} mb={4}>
                <Box>
                  <Heading size="sm" color={textMain}>Curriculum & Modules</Heading>
                  <Text fontSize="xs" color={textSub} mt={1}>Reorder, replace, or delete lesson materials</Text>
                </Box>
                <Flex gap={2} flexWrap="wrap">
                  <Button 
                    size="sm" 
                    colorScheme="teal" 
                    variant="outline"
                    borderRadius="full"
                    leftIcon={<Sparkles size={14} />}
                    onClick={handleGenerateFinalQuiz}
                  >
                    Generate AI Quiz
                  </Button>
                  <Button 
                    size="sm" 
                    colorScheme="purple" 
                    leftIcon={<AddIcon />} 
                    borderRadius="full"
                    onClick={() => openEditSection(-1)}
                  >
                    Add Module
                  </Button>
                </Flex>
              </Flex>

              {sections.length === 0 ? (
                <Box py={10} textAlign="center" border="2px dashed" borderColor={cardBorder} borderRadius="xl">
                  <Text color={textSub} fontSize="sm" fontWeight="semibold">No videos or PDF files uploaded yet.</Text>
                  <Button size="xs" mt={2} colorScheme="purple" onClick={() => openEditSection(-1)}>
                    Upload First File
                  </Button>
                </Box>
              ) : (
                <Box overflowX="auto">
                  <Table size="sm" variant="simple">
                    <Thead>
                      <Tr>
                        <Th width="70px">Order</Th>
                        <Th>Title</Th>
                        <Th>Type</Th>
                        <Th textAlign="right">Actions</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {sections.map((sec, idx) => (
                        <Tr key={idx} _hover={{ bg: hoverBg }} transition="background 0.2s">
                          <Td>
                            <HStack spacing={1}>
                              <IconButton
                                size="xs"
                                icon={<ArrowUpIcon />}
                                isDisabled={idx === 0}
                                onClick={() => moveUp(idx)}
                                aria-label="Move Up"
                              />
                              <IconButton
                                size="xs"
                                icon={<ArrowDownIcon />}
                                isDisabled={idx === sections.length - 1}
                                onClick={() => moveDown(idx)}
                                aria-label="Move Down"
                              />
                            </HStack>
                          </Td>
                          <Td fontWeight="bold" maxW="200px" isTruncated>
                            {sec.title}
                          </Td>
                          <Td>
                            <Badge colorScheme={sec.type === "video" ? "blue" : sec.type === "quiz" ? "purple" : sec.type === "powerpoint" ? "pink" : "orange"} borderRadius="full" fontSize="10px" px={2.5} py={0.5}>
                              <Flex align="center" gap={1} display="inline-flex">
                                {sec.type === "video" ? (sec.isVideoUpload ? <><Upload size={11} /><span>Uploaded</span></> : <><Link2 size={11} /><span>YouTube</span></>) : sec.type === "quiz" ? <><HelpCircle size={11} /><span>Quiz</span></> : sec.type === "powerpoint" ? <><Presentation size={11} /><span>PPTX</span></> : <><FileText size={11} /><span>PDF</span></>}
                              </Flex>
                            </Badge>
                          </Td>
                          <Td textAlign="right">
                            <HStack spacing={1} justify="flex-end">
                              <IconButton
                                size="xs"
                                colorScheme="blue"
                                icon={<EditIcon />}
                                onClick={() => openEditSection(idx)}
                                aria-label="Edit/Replace Section"
                              />
                              <IconButton
                                size="xs"
                                colorScheme="red"
                                icon={<DeleteIcon />}
                                onClick={() => deleteSection(idx)}
                                aria-label="Delete Section"
                              />
                            </HStack>
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </Box>
              )}
            </CardBody>
          </Card>
        </Grid>

        <Button
          mt={8}
          colorScheme="purple"
          size="lg"
          w="full"
          borderRadius="xl"
          onClick={handleSubmit}
          isLoading={isSaving}
          loadingText="Saving course... generating quiz, please wait"
          isDisabled={isUploading}
          boxShadow="lg"
          fontWeight="bold"
        >
          Save All Changes
        </Button>
      </Box>

      {/* Edit Section Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="2xl" motionPreset="slideInBottom">
        <ModalOverlay backdropFilter="blur(10px)" bg="blackAlpha.300" />
        <ModalContent maxW="760px" borderRadius="3xl" overflow="hidden" boxShadow="2xl" border="1px solid" borderColor={cardBorder} bg={modalBg} color={textMain}>
          <ModalHeader 
            bgGradient="linear(to-r, purple.600, blue.500)" 
            color="white" 
            pb={6}
            boxShadow="sm"
          >
            <Flex align="center" gap={3}>
              <Icon as={editingIndex >= 0 ? EditIcon : AddIcon} w={5} h={5} />
              <Text>{editingIndex >= 0 ? "Replace / Edit Lesson Module" : "Add Content Module"}</Text>
            </Flex>
          </ModalHeader>
          <ModalCloseButton color="white" mt={1} />
          
          <ModalBody pt={6} pb={8} px={8}>
            <VStack spacing={6} align="stretch">
              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="bold" color={textMain}>Module Title</FormLabel>
                <Input
                  type="text"
                  name="title"
                  size="lg"
                  borderRadius="xl"
                  value={sectionForm.title}
                  onChange={handleSectionFormChange}
                  placeholder="e.g. Introduction to Financial modeling"
                  _focus={{ borderColor: "purple.500", boxShadow: "0 0 0 1px purple.500" }}
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="bold" color={textMain}>Select Module Type</FormLabel>
                <Grid templateColumns={{ base: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" }} gap={3}>
                  <Box 
                    as="button" p={4} borderRadius="xl" border="2px solid" 
                    borderColor={sectionForm.type === 'video' ? 'purple.500' : cardBorder} 
                    bg={sectionForm.type === 'video' ? activeSectionBg : inputBg}
                    _hover={{ borderColor: 'purple.300', bg: hoverBg, transform: 'translateY(-2px)' }}
                    transition="all 0.2s"
                    onClick={() => setSectionForm(prev => ({ ...prev, type: 'video', isVideoUpload: false, content: "", transcript: "" }))}
                  >
                    <VStack spacing={2}>
                      <Icon as={FaPlayCircle} w={6} h={6} color={sectionForm.type === 'video' ? 'purple.600' : textSub} />
                      <Text fontSize="sm" fontWeight="bold" color={sectionForm.type === 'video' ? headerText : textSub}>Video Lesson</Text>
                    </VStack>
                  </Box>
                  <Box 
                    as="button" p={4} borderRadius="xl" border="2px solid" 
                    borderColor={sectionForm.type === 'documentation' ? 'purple.500' : cardBorder} 
                    bg={sectionForm.type === 'documentation' ? activeSectionBg : inputBg}
                    _hover={{ borderColor: 'purple.300', bg: hoverBg, transform: 'translateY(-2px)' }}
                    transition="all 0.2s"
                    onClick={() => setSectionForm(prev => ({ ...prev, type: 'documentation', isVideoUpload: false, content: "", transcript: "" }))}
                  >
                    <VStack spacing={2}>
                      <Icon as={FaFilePdf} w={6} h={6} color={sectionForm.type === 'documentation' ? 'purple.600' : textSub} />
                      <Text fontSize="sm" fontWeight="bold" color={sectionForm.type === 'documentation' ? headerText : textSub}>PDF Document</Text>
                    </VStack>
                  </Box>
                  <Box 
                    as="button" p={4} borderRadius="xl" border="2px solid" 
                    borderColor={sectionForm.type === 'powerpoint' ? 'purple.500' : cardBorder} 
                    bg={sectionForm.type === 'powerpoint' ? activeSectionBg : inputBg}
                    _hover={{ borderColor: 'purple.300', bg: hoverBg, transform: 'translateY(-2px)' }}
                    transition="all 0.2s"
                    onClick={() => setSectionForm(prev => ({ ...prev, type: 'powerpoint', isVideoUpload: false, content: "", transcript: "" }))}
                  >
                    <VStack spacing={2}>
                      <Presentation size={22} color={sectionForm.type === 'powerpoint' ? '#7C3AED' : '#718096'} />
                      <Text fontSize="sm" fontWeight="bold" color={sectionForm.type === 'powerpoint' ? headerText : textSub}>PowerPoint</Text>
                    </VStack>
                  </Box>
                  <Box 
                    as="button" p={4} borderRadius="xl" border="2px solid" 
                    borderColor={sectionForm.type === 'quiz' ? 'purple.500' : cardBorder} 
                    bg={sectionForm.type === 'quiz' ? activeSectionBg : inputBg}
                    _hover={{ borderColor: 'purple.300', bg: hoverBg, transform: 'translateY(-2px)' }}
                    transition="all 0.2s"
                    onClick={() => setSectionForm(prev => ({ ...prev, type: 'quiz', isVideoUpload: false, content: "", transcript: "" }))}
                  >
                    <VStack spacing={2}>
                      <Icon as={FaBrain} w={6} h={6} color={sectionForm.type === 'quiz' ? 'purple.600' : textSub} />
                      <Text fontSize="sm" fontWeight="bold" color={sectionForm.type === 'quiz' ? headerText : textSub}>AI Quiz</Text>
                    </VStack>
                  </Box>
                </Grid>
              </FormControl>

              {sectionForm.type === "video" && (
                <Box p={5} bg={sectionBg} borderRadius="2xl" border="1px dashed" borderColor={cardBorder}>
                  <FormControl isRequired mb={4}>
                    <FormLabel fontSize="sm" fontWeight="bold" color={textMain}>Video Source</FormLabel>
                    <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                      <Box 
                        as="button" p={3} borderRadius="lg" border="2px solid" 
                        borderColor={!sectionForm.isVideoUpload ? 'blue.400' : cardBorder} 
                        bg={!sectionForm.isVideoUpload ? blueBg1 : inputBg}
                        _hover={{ borderColor: 'blue.300', bg: blueBg2 }}
                        transition="all 0.2s"
                        onClick={() => setSectionForm(prev => ({ ...prev, isVideoUpload: false, content: "", transcript: "" }))}
                      >
                        <Flex align="center" justify="center" gap={2} fontSize="sm" fontWeight="bold" color={!sectionForm.isVideoUpload ? 'blue.400' : textSub}>
                          <Link2 size={15} />
                          <span>YouTube URL</span>
                        </Flex>
                      </Box>
                      <Box 
                        as="button" p={3} borderRadius="lg" border="2px solid" 
                        borderColor={sectionForm.isVideoUpload ? 'blue.400' : cardBorder} 
                        bg={sectionForm.isVideoUpload ? blueBg1 : inputBg}
                        _hover={{ borderColor: 'blue.300', bg: blueBg2 }}
                        transition="all 0.2s"
                        onClick={() => setSectionForm(prev => ({ ...prev, isVideoUpload: true, content: "", transcript: "" }))}
                      >
                        <Flex align="center" justify="center" gap={2} fontSize="sm" fontWeight="bold" color={sectionForm.isVideoUpload ? 'blue.400' : textSub}>
                          <Upload size={15} />
                          <span>Upload File</span>
                        </Flex>
                      </Box>
                    </Grid>
                  </FormControl>

                  {sectionForm.isVideoUpload ? (
                    <Box>
                      <FormControl isRequired>
                        <FormLabel fontSize="sm" fontWeight="bold">Upload Video File</FormLabel>
                        <AntUpload.Dragger
                          name="file"
                          accept="video/*"
                          showUploadList={false}
                          disabled={isUploading}
                          customRequest={handleFileUpload}
                          style={{ borderRadius: "14px", padding: "12px 16px" }}
                        >
                          <VStack spacing={1.5} py={2}>
                            <Upload size={22} color="#7C3AED" />
                            <Text fontSize="sm" fontWeight="bold" color={textMain}>
                              {isUploading ? "Uploading & transcribing video..." : "Click or drag video file to this area to upload"}
                            </Text>
                            <Text fontSize="xs" color={textSub}>
                              Supports MP4, WebM, MOV (up to 100MB)
                            </Text>
                          </VStack>
                        </AntUpload.Dragger>
                        <ModuleFilePreview
                          url={sectionForm.content}
                          type="video"
                          fileName={uploadedFileName || getDisplayFileName(sectionForm.content)}
                          onRemove={() => { setSectionForm(prev => ({ ...prev, content: "" })); setUploadedFileName(""); }}
                          inputBg={inputBg}
                          textMain={textMain}
                          cardBorder={cardBorder}
                        />
                      </FormControl>
                      {isUploading && (
                        <HStack spacing={2} mt={2}>
                          <Spinner size="xs" color="purple.500" />
                          <Text fontSize="xs" color="purple.500" fontWeight="bold">AI is uploading & transcribing (OpenAI Whisper)...</Text>
                        </HStack>
                      )}
                    </Box>
                  ) : (
                    <FormControl isRequired>
                      <FormLabel fontSize="sm" fontWeight="bold">YouTube Video URL</FormLabel>
                      <Input
                        type="text"
                        name="content"
                        value={sectionForm.content}
                        onChange={handleSectionFormChange}
                        placeholder="Paste YouTube video link"
                      />
                      <ModuleFilePreview
                        url={sectionForm.content}
                        type="youtube"
                        fileName="YouTube video detected"
                        inputBg={inputBg}
                        textMain={textMain}
                        cardBorder={cardBorder}
                      />
                    </FormControl>
                  )}

                  <FormControl mt={4}>
                    <FormLabel fontSize="sm" fontWeight="bold" color={textMain}>Video Transcript (Optional)</FormLabel>
                    <Textarea
                      name="transcript"
                      value={sectionForm.transcript}
                      onChange={handleSectionFormChange}
                      placeholder="Autogenerated transcript or custom text..."
                      rows={3}
                      _focus={{ borderColor: "purple.500", boxShadow: "0 0 0 1px purple.500" }}
                    />
                  </FormControl>
                </Box>
              )}

              {sectionForm.type === "powerpoint" && (
                <Box p={5} bg={sectionBg} borderRadius="2xl" border="1px solid" borderColor={cardBorder}>
                  <FormControl isRequired>
                    <FormLabel fontSize="sm" fontWeight="bold" color={textMain}>Upload PowerPoint Presentation (PPTX / PPT)</FormLabel>
                    <AntUpload.Dragger
                      name="file"
                      accept=".ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                      showUploadList={false}
                      disabled={isUploading}
                      customRequest={handleFileUpload}
                      style={{ borderRadius: "14px", padding: "12px 16px" }}
                    >
                      <VStack spacing={1.5} py={2}>
                        <Presentation size={24} color="#7C3AED" />
                        <Text fontSize="sm" fontWeight="bold" color={textMain}>
                          {isUploading ? "Uploading PowerPoint presentation..." : "Click or drag PPTX / PPT file to this area to upload"}
                        </Text>
                        <Text fontSize="xs" color={textSub}>
                          Supports .pptx and .ppt presentation decks
                        </Text>
                      </VStack>
                    </AntUpload.Dragger>
                    <ModuleFilePreview
                      url={sectionForm.content}
                      type="powerpoint"
                      fileName={uploadedFileName || getDisplayFileName(sectionForm.content)}
                      onRemove={() => { setSectionForm(prev => ({ ...prev, content: "" })); setUploadedFileName(""); }}
                      inputBg={inputBg}
                      textMain={textMain}
                      cardBorder={cardBorder}
                    />
                  </FormControl>
                  {isUploading && (
                    <HStack spacing={2} mt={3}>
                      <Spinner size="xs" color="purple.500" />
                      <Text fontSize="xs" color="purple.500" fontWeight="bold">Uploading PowerPoint presentation...</Text>
                    </HStack>
                  )}
                </Box>
              )}

              {sectionForm.type === "documentation" && (
                <Box p={5} bg={sectionBg} borderRadius="2xl" border="1px solid" borderColor={cardBorder}>
                  <FormControl isRequired>
                    <FormLabel fontSize="sm" fontWeight="bold" color={textMain}>Upload PDF Document</FormLabel>
                    <AntUpload.Dragger
                      name="file"
                      accept=".pdf,application/pdf"
                      showUploadList={false}
                      disabled={isUploading}
                      customRequest={handleFileUpload}
                      style={{ borderRadius: "14px", padding: "12px 16px" }}
                    >
                      <VStack spacing={1.5} py={2}>
                        <FileText size={24} color="#7C3AED" />
                        <Text fontSize="sm" fontWeight="bold" color={textMain}>
                          {isUploading ? "Uploading PDF document..." : "Click or drag PDF file to this area to upload"}
                        </Text>
                        <Text fontSize="xs" color={textSub}>
                          Supports .pdf documents
                        </Text>
                      </VStack>
                    </AntUpload.Dragger>
                    <ModuleFilePreview
                      url={sectionForm.content}
                      type="documentation"
                      fileName={uploadedFileName || getDisplayFileName(sectionForm.content)}
                      onRemove={() => { setSectionForm(prev => ({ ...prev, content: "" })); setUploadedFileName(""); }}
                      inputBg={inputBg}
                      textMain={textMain}
                      cardBorder={cardBorder}
                    />
                  </FormControl>
                  {isUploading && (
                    <HStack spacing={2} mt={3}>
                      <Spinner size="xs" color="purple.500" />
                      <Text fontSize="xs" color="purple.500" fontWeight="bold">Uploading PDF document...</Text>
                    </HStack>
                  )}
                </Box>
              )}

              {sectionForm.type === "quiz" && (
                <Box p={5} bg="purple.50" borderRadius="2xl" border="1px solid" borderColor="purple.200" textAlign="center">
                  <Icon as={FaBrain} w={10} h={10} color="purple.500" mb={3} />
                  <Heading size="sm" color="purple.800" mb={2} className="dark-text-black">AI Quiz Generation Ready</Heading>
                  <Text color="purple.600" fontSize="sm" className="dark-text-black">
                    Once you save this module, AI will automatically read your previous lessons and generate a comprehensive quiz here.
                  </Text>
                </Box>
              )}
            </VStack>
          </ModalBody>

          <ModalFooter bg="gray.50" borderTop="1px solid" borderColor="gray.100">
            <Button variant="ghost" mr={3} onClick={onClose} borderRadius="xl">
              Cancel
            </Button>
            <Button colorScheme="purple" onClick={saveSection} isDisabled={isUploading} borderRadius="xl" size="lg" px={8} boxShadow="md">
              Save Module
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default EditPage;

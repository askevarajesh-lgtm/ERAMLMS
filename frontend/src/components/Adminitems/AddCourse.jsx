/* eslint-disable */
import {
  Box,
  Button,
  FormControl,
  FormLabel,
  Grid,
  Input,
  Text,
  Textarea,
  Flex,
  VStack,
  useToast,
  Switch,
  Checkbox,
  CheckboxGroup,
  Stack,
  useColorModeValue
} from "@chakra-ui/react";
import { Select as AntSelect, Upload as AntUpload } from "antd";
import { UploadCloud } from "lucide-react";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { DEPARTMENTS } from "../../constants/departments";

import AdminNavTop from "../AdminNavTop";
import { useDispatch, useSelector } from "react-redux";
import { addProduct } from "../../Redux/AdminReducer/action";
import { useNavigate } from "react-router-dom";
import { useModalToast } from "../../context/GlobalModalToast";
import BackButton from "../shared/BackButton";

const AddCourse = ({ isModal = false, onSuccess, onClose }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useModalToast();

  let obj = {
    title: "",
    description: "",
    category: "",
    department: "",
    img:"",
    teacher: "",
    teacherId: "",
    isGlobal: true,
    targetSectors: [],
    allowComments: true
  };

  const [detail, setDetail] = useState(obj);
  const [categories, setCategories] = useState([]);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customCategory, setCustomCategory] = useState("");
  const [teachers, setTeachers] = useState([]);
  const [uploadType, setUploadType] = useState("file"); // 'file' or 'link'
  const [thumbFile, setThumbFile] = useState(null);

  useEffect(() => {
    fetchCategories();
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || '';
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/auth/teachers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTeachers(res.data);
    } catch (err) {
      console.error(err);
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
      fetchCategories();
    } catch (err) {
      toast({ title: err.response?.data?.message || "Failed to add category", status: "error", duration: 3000 });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setDetail((prev) => ({ ...prev, [name]: value }));
  };

  const handleThumbnailFile = (file) => {
    if (!file) return false;
    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      toast({ title: "File too large. Max 2MB allowed.", status: "warning" });
      return AntUpload.LIST_IGNORE;
    }
    setThumbFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setDetail((prev) => ({ ...prev, img: reader.result }));
    };
    reader.readAsDataURL(file);
    return false;
  };

  const handleSubmit = async () => {
    try {
      await dispatch(addProduct(detail));
      toast({ title: "Course Added Successfully", status: "success", duration: 2000 });
      if (isModal) {
        onSuccess?.();
        onClose?.();
      } else {
        navigate("/admin/courses");
      }
    } catch (err) {
      toast({ title: "Error", description: "Error: " + err.message, status: "error" });
    }
  };

  const bgMain = "transparent";
  const cardBg = "app.surface";
  const textMain = "app.text";
  const cardBorder = "app.border";

  const formContent = (
    <Box>
          <FormControl isRequired>
            <FormLabel>Title</FormLabel>
            <Input
              type="text"
              placeholder="Enter Course Title"
              name="title"
              value={detail.title}
              onChange={handleChange}
            />
          </FormControl>
          <FormControl mt={4} isRequired>
            <FormLabel>Description</FormLabel>
            <Textarea
              placeholder="Enter Course description"
              name="description"
              value={detail.description}
              onChange={handleChange}
            />
          </FormControl>
          <FormControl mt={4} isRequired>
            <FormLabel>Category</FormLabel>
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
                <Button variant="crmPrimary" size="sm" onClick={handleAddCustomCategory}>Add</Button>
              </Flex>
            )}
          </FormControl>
          <FormControl mt={4} isRequired>
            <FormLabel>Department</FormLabel>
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
          <FormControl mt={4} isRequired>
            <FormLabel>Assign Instructor</FormLabel>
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
          <FormControl mt={4} display="flex" alignItems="center">
            <FormLabel mb="0">Enable Discussion & Comments?</FormLabel>
            <Switch
              isChecked={detail.allowComments}
              onChange={(e) => setDetail(prev => ({ ...prev, allowComments: e.target.checked }))}
              colorScheme="purple"
            />
          </FormControl>
          <FormControl mt={4} display="flex" alignItems="center">
            <FormLabel mb="0">Global Training Module (Available to all departments)?</FormLabel>
            <Switch
              isChecked={detail.isGlobal}
              onChange={(e) => setDetail(prev => ({ ...prev, isGlobal: e.target.checked }))}
            />
          </FormControl>

          {!detail.isGlobal && (
            <FormControl mt={4}>
              <FormLabel>Select Target Departments / Sectors</FormLabel>
              <CheckboxGroup
                colorScheme="blue"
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
          <FormControl mt={4}>
            <FormLabel>Course Thumbnail (Optional)</FormLabel>
            <Flex gap={3} mb={3}>
              <Button size="sm" variant={uploadType === "file" ? "crmPrimary" : "crmSecondary"} onClick={() => setUploadType("file")}>Upload File</Button>
              <Button size="sm" variant={uploadType === "link" ? "crmPrimary" : "crmSecondary"} onClick={() => setUploadType("link")}>Paste Link</Button>
            </Flex>
            {uploadType === "link" ? (
              <Input
                type="text"
                placeholder="Enter Course thumbnail Link (e.g. https://...)"
                name="img"
                value={detail?.img}
                onChange={handleChange}
              />
            ) : (
              <AntUpload.Dragger
                accept="image/*"
                maxCount={1}
                fileList={thumbFile ? [{ uid: thumbFile.uid || thumbFile.name, name: thumbFile.name, status: "done" }] : []}
                beforeUpload={handleThumbnailFile}
                onRemove={() => {
                  setThumbFile(null);
                  setDetail((prev) => ({ ...prev, img: "" }));
                }}
                style={{
                  borderRadius: 16,
                  padding: "14px 12px",
                }}
              >
                <VStack spacing={1.5}>
                  <Box p={2.5} borderRadius="full" bg="app.primaryTint" color="app.primary" display="inline-flex">
                    <UploadCloud size={20} />
                  </Box>
                  <Text fontSize="sm" fontWeight="700" color={textMain}>
                    Click or drag thumbnail image to upload
                  </Text>
                  <Text fontSize="xs" color="app.textMuted">
                    Supports PNG, JPG, WEBP (max 2MB)
                  </Text>
                </VStack>
              </AntUpload.Dragger>
            )}
          </FormControl>
      <Button
        mt={6}
        variant="crmPrimary"
        size="lg"
        w="full"
        onClick={handleSubmit}
      >
        Submit
      </Button>
    </Box>
  );

  if (isModal) return formContent;

  return (
    <Box w="100%" bg={bgMain} color={textMain} pb={10}>
      <Box>
        {!isModal && <BackButton mb={4} />}
        <Box border="1px solid" borderColor={cardBorder} borderRadius="2xl" p={8} bg={cardBg} boxShadow="sm" w="100%">
          {formContent}
        </Box>
      </Box>
    </Box>
  );
};

export default AddCourse;

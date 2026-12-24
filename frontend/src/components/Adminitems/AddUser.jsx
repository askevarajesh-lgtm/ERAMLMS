/* eslint-disable */
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  Input,
  Text,
  VStack,
  Heading,
  useColorModeValue
} from "@chakra-ui/react";
import { Select as AntSelect } from "antd";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { DEPARTMENTS } from "../../constants/departments";
import { BRANCHES, DEFAULT_COMPANY } from "../../constants/branches";
import AdminNavTop from "../AdminNavTop";
import { useDispatch } from "react-redux";
import { addUser } from "../../Redux/AdminReducer/action";
import { useNavigate } from "react-router-dom";
import { useModalToast } from "../../context/GlobalModalToast";
import { UserPlus } from "lucide-react";
import PasswordInput from "../shared/PasswordInput";
import BackButton from "../shared/BackButton";

const AddUser = ({ isModal = false, onSuccess, onClose }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useModalToast();

  const [detail, setDetail] = useState({
    name: "",
    email: "",
    password: "",
    role: "employee",
    department: "Global",
    nationality: "Global",
    gender: "",
    companyId: "",
    companyName: DEFAULT_COMPANY,
    branch: ""
  });

  const [nationalities, setNationalities] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentUser = JSON.parse(localStorage.getItem('user')) || {};
  const isSuperAdmin = currentUser.role === 'super_admin';

  useEffect(() => {
    // Fetch nationalities list from backend
    const fetchNationalities = async () => {
      try {
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/nationalities`);
        setNationalities(res.data);
      } catch (err) {
        console.error("Failed to load nationalities", err);
      }
    };
    // Fetch companies list from backend if Superadmin
    const fetchCompanies = async () => {
      try {
        const token = currentUser.token || "";
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/auth/companies`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setCompanies(res.data);
      } catch (err) {
        console.error("Failed to load companies", err);
      }
    };
    fetchNationalities();
    if (isSuperAdmin) {
      fetchCompanies();
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setDetail((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!detail.name || !detail.email || !detail.password) {
      toast({ title: "Missing Fields", description: "Please fill in all required fields.", status: "warning" });
      return;
    }
    setIsSubmitting(true);
    try {
      await dispatch(addUser(detail));
      toast({ title: "User Added Successfully", status: "success", duration: 2000 });
      if (isModal) {
        onSuccess?.();
        onClose?.();
      } else {
        navigate("/admin/users");
      }
    } catch (err) {
      const errorMessage = err?.message || "Failed to add user. Please try again.";
      toast({
        title: errorMessage.toLowerCase().includes("already exists") ? "Email Already Exists" : "Failed to Add User",
        description: errorMessage,
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const bgMain = "transparent";
  const cardBg = "app.surface";
  const textMain = "app.text";
  const textSub = "app.textSecondary";
  const cardBorder = "app.border";
  const inputBg = "app.raised";

  const formContent = (
    <VStack spacing={5} align="stretch">
            <FormControl isRequired>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Employee Full Name</FormLabel>
              <Input
                type="text"
                placeholder="Enter Name of Employee"
                name="name"
                value={detail.name}
                onChange={handleChange}
                borderRadius="xl"
              />
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Corporate Email Address</FormLabel>
              <Input
                type="email"
                placeholder="employee@company.com"
                name="email"
                value={detail.email}
                onChange={handleChange}
                borderRadius="xl"
              />
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Password</FormLabel>
              <PasswordInput
                placeholder="Temporary Account Password"
                name="password"
                value={detail.password}
                onChange={handleChange}
                borderRadius="xl"
              />
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Corporate Role</FormLabel>
              <AntSelect
                style={{ width: "100%" }}
                value={detail.role}
                onChange={(val) => setDetail(prev => ({ ...prev, role: val }))}
                options={[
                  { value: "employee", label: "Employee" },
                  { value: "instructor", label: "Instructor" },
                  { value: "admin", label: "Administrator" },
                ]}
              />
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Department / Sector</FormLabel>
              <AntSelect
                showSearch
                optionFilterProp="label"
                style={{ width: "100%" }}
                value={detail.department}
                onChange={(val) => setDetail(prev => ({ ...prev, department: val }))}
                options={DEPARTMENTS.map((dept) => ({ value: dept, label: dept }))}
              />
            </FormControl>

            <FormControl>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Nationality</FormLabel>
              <AntSelect
                showSearch
                optionFilterProp="label"
                style={{ width: "100%" }}
                value={detail.nationality}
                onChange={(val) => setDetail(prev => ({ ...prev, nationality: val }))}
                options={[
                  { value: "Global", label: "Global" },
                  ...nationalities.map((nat) => ({ value: nat.name, label: nat.name })),
                ]}
              />
            </FormControl>

            <FormControl>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Gender</FormLabel>
              <AntSelect
                style={{ width: "100%" }}
                placeholder="Select Gender"
                value={detail.gender || undefined}
                onChange={(val) => setDetail(prev => ({ ...prev, gender: val || "" }))}
                allowClear
                options={[
                  { value: "male", label: "Male" },
                  { value: "female", label: "Female" },
                ]}
              />
            </FormControl>

            <FormControl>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Company</FormLabel>
              <Input
                type="text"
                placeholder={DEFAULT_COMPANY}
                name="companyName"
                value={detail.companyName}
                onChange={handleChange}
                borderRadius="xl"
              />
            </FormControl>

            <FormControl>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Branch</FormLabel>
              <AntSelect
                showSearch
                allowClear
                optionFilterProp="label"
                style={{ width: "100%" }}
                placeholder="Select Branch"
                value={detail.branch || undefined}
                onChange={(val) => setDetail(prev => ({ ...prev, branch: val || "" }))}
                options={BRANCHES.map((branch) => ({
                  value: branch,
                  label: branch,
                }))}
              />
            </FormControl>

      <Button
        mt={4}
        variant="crmPrimary"
        size="lg"
        w="full"
        isLoading={isSubmitting}
        onClick={handleSubmit}
      >
        Add Employee
      </Button>
    </VStack>
  );

  if (isModal) return formContent;

  return (
    <Box w="100%" bg={bgMain} color={textMain} pb={10}>
      <Box>
        {!isModal && <BackButton mb={4} />}
        <Box
          className="glass-card"
          borderRadius="2xl"
          p={8}
          bg={cardBg}
          boxShadow="var(--shadow-premium)"
          w="100%"
          border="1px solid"
          borderColor={cardBorder}
        >
          <Flex align="center" gap={2.5} mb={6}>
            <Box p={2} borderRadius="xl" bg="app.primaryTint" color="app.primary" display="flex">
              <UserPlus size={18} />
            </Box>
            <Heading size="md" color={textMain} fontWeight="800">
              Add Corporate Employee
            </Heading>
          </Flex>
          {formContent}
        </Box>
      </Box>
    </Box>
  );
};

export default AddUser;

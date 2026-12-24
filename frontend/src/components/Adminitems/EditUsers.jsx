/* eslint-disable */
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  Input,
  VStack,
  Heading,
  Text,
  useColorModeValue
} from "@chakra-ui/react";
import { Select as AntSelect } from "antd";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { DEPARTMENTS } from "../../constants/departments";
import { BRANCHES, DEFAULT_COMPANY } from "../../constants/branches";
import AdminNavTop from "../AdminNavTop";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { patchUser } from "../../Redux/AdminReducer/action";
import { useModalToast } from "../../context/GlobalModalToast";
import { Pencil } from "lucide-react";
import PasswordInput from "../shared/PasswordInput";
import BackButton from "../shared/BackButton";

const EditUser = ({ isModal = false, userId: propUserId = null, onSuccess, onClose }) => {
  const { id: paramId } = useParams();
  const id = propUserId || paramId;
  const dispatch = useDispatch();
  const store = useSelector((store) => store.AdminReducer.users);
  const existedUser = store.filter((el) => el._id === id);
  const navigate = useNavigate();
  const { toast } = useModalToast();

  const userData = existedUser[0] || {};
  const currentUserRole = JSON.parse(localStorage.getItem('user'))?.role || '';

  const [detail, setDetail] = useState({
    name: userData.fullName || userData.name || "",
    email: userData.email || "",
    password: "",
    role: userData.role || "employee",
    department: userData.department || "Global",
    nationality: userData.nationality || "Global",
    gender: userData.gender || "",
    companyName: userData.companyName || DEFAULT_COMPANY,
    branch: userData.branch || "",
  });

  const [nationalities, setNationalities] = useState([]);

  useEffect(() => {
    const fetchNationalities = async () => {
      try {
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/nationalities`);
        setNationalities(res.data);
      } catch (err) {
        console.error("Failed to load nationalities", err);
      }
    };
    fetchNationalities();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setDetail((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    await dispatch(patchUser(id, detail));
    toast({ title: "User Updated Successfully", status: "success", duration: 2000 });
    if (isModal) {
      onSuccess?.();
      onClose?.();
    } else {
      navigate("/admin/users");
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
            <FormControl>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Employee Full Name</FormLabel>
              <Input
                type="text"
                placeholder="Full Name"
                name="name"
                value={detail.name}
                onChange={handleChange}
                borderRadius="xl"
              />
            </FormControl>

            <FormControl>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">Corporate Email</FormLabel>
              <Input
                type="email"
                placeholder="employee@company.com"
                name="email"
                value={detail.email}
                onChange={handleChange}
                borderRadius="xl"
              />
            </FormControl>

            <FormControl>
              <FormLabel fontWeight="600" color={textSub} fontSize="sm">New Password (leave blank to keep current)</FormLabel>
              <PasswordInput
                placeholder="Set new password"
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
                  { value: "admin", label: "Admin" },
                  ...(currentUserRole === 'super_admin' ? [{ value: "super_admin", label: "SuperAdmin" }] : []),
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

      <Button
        mt={4}
        variant="crmPrimary"
        size="lg"
        w="full"
        onClick={handleSubmit}
      >
        Save Changes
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
              <Pencil size={18} />
            </Box>
            <Heading size="md" color={textMain} fontWeight="800">
              Edit Employee Profile
            </Heading>
          </Flex>
          {formContent}
        </Box>
      </Box>
    </Box>
  );
};

export default EditUser;

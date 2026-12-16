/* eslint-disable */
import {
  Box,
  Button,
  Flex,
  FormLabel,
  Grid,
  Heading,
  Input,
  Text,
  useToast,
  VStack,
  FormControl,
  FormHelperText,
  Spinner,
  useColorModeValue
} from "@chakra-ui/react";
import React, { useState, useEffect } from "react";
import AdminNavTop from "../AdminNavTop";
import { useSelector } from "react-redux";
import { capitalizeFirstLetter } from "../../Redux/UserReducer/action";
import axios from "axios";
import PasswordInput from "../shared/PasswordInput";

const Setting = () => {
  const store = useSelector((store) => store.AdminReducer.data);
  const userStore = useSelector((store) => store.UserReducer);
  const name = capitalizeFirstLetter(userStore.name);
  const [passwordState, setPasswordState] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [aiLimits, setAiLimits] = useState({ admin: 100, instructor: 20, employee: 5 });
  const [loadingLimits, setLoadingLimits] = useState(true);
  const [savingLimits, setSavingLimits] = useState(false);
  const toast = useToast();

  useEffect(() => {
    const fetchAiLimits = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('user'))?.token || "";
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/settings/ai-limits`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAiLimits(res.data);
      } catch (err) {
        console.error("Failed to load AI token limits:", err);
        toast({
          title: "Error loading limits",
          description: err.response?.data?.message || "Failed to fetch settings.",
          status: "error",
          duration: 4000,
          isClosable: true,
          position: "top-right"
        });
      } finally {
        setLoadingLimits(false);
      }
    };
    fetchAiLimits();
  }, [toast]);

  const handleSaveAiLimits = async () => {
    setSavingLimits(true);
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      await axios.put(`${process.env.REACT_APP_API_URL}/api/settings/ai-limits`, aiLimits, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({
        title: "AI limits updated",
        description: "The daily AI request token limits have been successfully saved.",
        status: "success",
        duration: 4000,
        isClosable: true,
        position: "top-right"
      });
    } catch (err) {
      console.error("Failed to update AI token limits:", err);
      toast({
        title: "Update failed",
        description: err.response?.data?.message || "Failed to save settings.",
        status: "error",
        duration: 4000,
        isClosable: true,
        position: "top-right"
      });
    } finally {
      setSavingLimits(false);
    }
  };

  const handlePasswordChange = async () => {
    const { currentPassword, newPassword, confirmPassword } = passwordState;
    if (!currentPassword || !newPassword || !confirmPassword) {
      return toast({ title: "Please fill all fields", status: "warning", duration: 3000, position: "top-right" });
    }
    if (newPassword !== confirmPassword) {
      return toast({ title: "New passwords do not match", status: "error", duration: 3000, position: "top-right" });
    }
    setIsChangingPassword(true);
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      await axios.post(`${process.env.REACT_APP_API_URL}/api/auth/change-password`, {
        currentPassword,
        newPassword
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ title: "Password successfully updated!", status: "success", duration: 3000, position: "top-right" });
      setPasswordState({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast({ title: err.response?.data?.message || "Failed to update password", status: "error", duration: 4000, position: "top-right" });
    } finally {
      setIsChangingPassword(false);
    }
  };
  const boxBg = "app.surface";
  const borderColor = "app.border";
  const purpleBorder = "app.borderStrong";
  const textColor = "app.text";
  const textMuted = "app.textMuted";
  const headingColor = "app.primary";
  const inputBg = "app.raised";

  return (
    <Box w="100%" pb={12}>
      <Box mb={8}>
        <Heading size="lg" fontWeight="800" color={textColor}>Settings</Heading>
        <Text fontSize="sm" color={textMuted} mt={1}>
          Manage your profile, password, and AI Copilot daily limits.
        </Text>
      </Box>

      <VStack spacing={8} align="stretch">
        {/* Profile Information Section */}
        <Flex
          justify="space-between"
          flexDirection={{ lg: "row", base: "column" }}
          gap={{ lg: 8, base: 4 }}
        >
          <Box w={{ lg: "32%", base: "100%" }}>
            <Heading size="sm" mb={1.5} color={textColor}>Profile Information</Heading>
            <Text fontSize="sm" color={textMuted}>
              Update user profile information and display name.
            </Text>
          </Box>
          <Box
            border="1px solid"
            borderColor={borderColor}
            bg={boxBg}
            borderRadius="2xl"
            w={{ lg: "65%", base: "100%" }}
            p={6}
            boxShadow="sm"
          >
            <FormLabel color={textColor}>Name</FormLabel>
            <Input
              placeholder="Enter Name"
              defaultValue={name}
              bg={inputBg}
              borderColor={borderColor}
              borderRadius="xl"
            />
            <Button
              mt={5}
              isDisabled={true}
              variant="crmPrimary"
              size="md"
              px={6}
            >
              Save
            </Button>
          </Box>
        </Flex>

        {/* Update Password Section */}
        <Flex
          justify="space-between"
          flexDirection={{ lg: "row", base: "column" }}
          gap={{ lg: 8, base: 4 }}
          borderTop="1px solid"
          borderColor={borderColor}
          pt={8}
        >
          <Box w={{ lg: "32%", base: "100%" }}>
            <Heading size="sm" mb={1.5} color={textColor}>Update Password</Heading>
            <Text fontSize="sm" color={textMuted}>
              Ensure your account is using a long, random password to stay secure.
            </Text>
          </Box>
          <Box
            border="1px solid"
            borderColor={borderColor}
            bg={boxBg}
            borderRadius="2xl"
            w={{ lg: "65%", base: "100%" }}
            p={6}
            boxShadow="sm"
          >
            <FormLabel color={textColor}>Current Password</FormLabel>
            <PasswordInput
              placeholder="Enter Current Password"
              value={passwordState.currentPassword}
              onChange={(e) => setPasswordState(prev => ({ ...prev, currentPassword: e.target.value }))}
              bg={inputBg}
              borderColor={borderColor}
              borderRadius="xl"
            />
            <FormLabel mt={4} color={textColor}>New Password</FormLabel>
            <PasswordInput
              placeholder="Enter New Password"
              value={passwordState.newPassword}
              onChange={(e) => setPasswordState(prev => ({ ...prev, newPassword: e.target.value }))}
              bg={inputBg}
              borderColor={borderColor}
              borderRadius="xl"
            />
            <FormLabel mt={4} color={textColor}>Confirm Password</FormLabel>
            <PasswordInput
              placeholder="Enter Confirm Password"
              value={passwordState.confirmPassword}
              onChange={(e) => setPasswordState(prev => ({ ...prev, confirmPassword: e.target.value }))}
              bg={inputBg}
              borderColor={borderColor}
              borderRadius="xl"
            />
            <Button
              mt={5}
              variant="crmPrimary"
              size="md"
              onClick={handlePasswordChange}
              isLoading={isChangingPassword}
              px={6}
            >
              Update Password
            </Button>
          </Box>
        </Flex>

        {/* AI Copilot limits Section */}
        <Flex
          justify="space-between"
          flexDirection={{ lg: "row", base: "column" }}
          gap={{ lg: 8, base: 4 }}
          borderTop="1px solid"
          borderColor={borderColor}
          pt={8}
        >
          <Box w={{ lg: "32%", base: "100%" }}>
            <Heading size="sm" mb={1.5} color={headingColor} fontWeight="800">
              AI Copilot Limits
            </Heading>
            <Text fontSize="sm" color={textMuted}>
              Configure the maximum number of daily requests (tokens) allowed per role for the Ask AI Course Copilot and Dashboard Advisor.
            </Text>
          </Box>
          <Box
            border="1px solid"
            borderColor={purpleBorder}
            borderRadius="2xl"
            w={{ lg: "65%", base: "100%" }}
            p={6}
            bg={boxBg}
            boxShadow="sm"
          >
              {loadingLimits ? (
                <Flex justify="center" align="center" py={10}>
                  <Spinner color="purple.500" size="lg" />
                </Flex>
              ) : (
                <VStack spacing={5} align="stretch">
                  <FormControl>
                    <FormLabel fontWeight="700" fontSize="sm" color={textColor}>Admin Limit</FormLabel>
                    <Input 
                      type="number" 
                      placeholder="Requests per Day" 
                      value={aiLimits.admin} 
                      onChange={(e) => setAiLimits({ ...aiLimits, admin: parseInt(e.target.value) || 0 })}
                      focusBorderColor="purple.400"
                      borderRadius="xl"
                      bg={inputBg}
                    />
                    <FormHelperText fontSize="xs">Daily limit for administrators and super-admins.</FormHelperText>
                  </FormControl>

                  <FormControl>
                    <FormLabel fontWeight="700" fontSize="sm" color={textColor}>Instructor Limit</FormLabel>
                    <Input 
                      type="number" 
                      placeholder="Requests per Day" 
                      value={aiLimits.instructor} 
                      onChange={(e) => setAiLimits({ ...aiLimits, instructor: parseInt(e.target.value) || 0 })}
                      focusBorderColor="purple.400"
                      borderRadius="xl"
                      bg={inputBg}
                    />
                    <FormHelperText fontSize="xs">Daily limit for teachers and instructors.</FormHelperText>
                  </FormControl>

                  <FormControl>
                    <FormLabel fontWeight="700" fontSize="sm" color={textColor}>Employee Limit</FormLabel>
                    <Input 
                      type="number" 
                      placeholder="Requests per Day" 
                      value={aiLimits.employee} 
                      onChange={(e) => setAiLimits({ ...aiLimits, employee: parseInt(e.target.value) || 0 })}
                      focusBorderColor="purple.400"
                      borderRadius="xl"
                      bg={inputBg}
                    />
                    <FormHelperText fontSize="xs">Daily limit for standard corporate employees/students.</FormHelperText>
                  </FormControl>

                  <Button
                    variant="crmPrimary"
                    size="md"
                    onClick={handleSaveAiLimits}
                    isLoading={savingLimits}
                    alignSelf="flex-start"
                    px={6}
                    mt={2}
                  >
                    Save AI Limits
                  </Button>
                </VStack>
              )}
          </Box>
        </Flex>
      </VStack>
    </Box>
  );
};

export default Setting;

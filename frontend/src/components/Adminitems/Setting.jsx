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
  HStack,
  FormControl,
  FormHelperText,
  Spinner,
  Avatar,
  Badge,
  Divider,
} from "@chakra-ui/react";
import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { capitalizeFirstLetter } from "../../Redux/UserReducer/action";
import axios from "axios";
import PasswordInput from "../shared/PasswordInput";
import {
  BadgeCheck,
  Mail,
  Shield,
  Building2,
  UserCheck,
  KeyRound,
  Cpu,
  GraduationCap,
  Users,
  Save,
  User as UserIcon,
} from "lucide-react";

const Setting = () => {
  const userStore = useSelector((store) => store.UserReducer);
  const localUser = JSON.parse(localStorage.getItem("user") || "{}");
  const name = capitalizeFirstLetter(userStore.name || localUser.name || localUser.user?.fullName || "User");
  const userEmail = userStore.email || localUser.email || localUser.user?.email || "Not available";
  const userRole = (userStore.role || localUser.role || "admin").replace("_", " ");
  const companyName = localUser.companyName || localUser.user?.companyName || "Global Workspace";

  const [passwordState, setPasswordState] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [aiLimits, setAiLimits] = useState({ admin: 100, instructor: 20, employee: 5 });
  const [loadingLimits, setLoadingLimits] = useState(true);
  const [savingLimits, setSavingLimits] = useState(false);
  const toast = useToast();

  useEffect(() => {
    const fetchAiLimits = async () => {
      try {
        const token = JSON.parse(localStorage.getItem("user"))?.token || "";
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/settings/ai-limits`, {
          headers: { Authorization: `Bearer ${token}` },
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
          position: "top-right",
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
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      await axios.put(`${process.env.REACT_APP_API_URL}/api/settings/ai-limits`, aiLimits, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({
        title: "AI limits updated",
        description: "The daily AI request token limits have been successfully saved.",
        status: "success",
        duration: 4000,
        isClosable: true,
        position: "top-right",
      });
    } catch (err) {
      console.error("Failed to update AI token limits:", err);
      toast({
        title: "Update failed",
        description: err.response?.data?.message || "Failed to save settings.",
        status: "error",
        duration: 4000,
        isClosable: true,
        position: "top-right",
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
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      await axios.post(
        `${process.env.REACT_APP_API_URL}/api/auth/change-password`,
        { currentPassword, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast({ title: "Password successfully updated!", status: "success", duration: 3000, position: "top-right" });
      setPasswordState({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast({
        title: err.response?.data?.message || "Failed to update password",
        status: "error",
        duration: 4000,
        position: "top-right",
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const boxBg = "app.surface";
  const borderColor = "app.border";
  const textColor = "app.text";
  const textMuted = "app.textMuted";
  const inputBg = "app.raised";

  return (
    <Box w="100%" pb={12}>
      {/* MAIN SETTINGS CONTAINER */}
      <Box
        bg={boxBg}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="2xl"
        overflow="hidden"
        boxShadow="sm"
      >
        {/* 1. ABSTRACT DARK-PURPLE COVER BANNER (Reference Top Banner) */}
        <Box
          h={{ base: "120px", md: "168px" }}
          w="100%"
          position="relative"
          overflow="hidden"
          bg="linear-gradient(125deg, #0E091C 0%, #24164E 42%, #5B52D6 78%, #9D94F8 100%)"
        >
          <Box
            position="absolute"
            top="-40px"
            right="10%"
            w="280px"
            h="280px"
            borderRadius="full"
            bg="radial-gradient(circle, rgba(157, 148, 248, 0.45) 0%, transparent 70%)"
            pointerEvents="none"
          />
          <Box
            position="absolute"
            bottom="-60px"
            left="18%"
            w="260px"
            h="260px"
            borderRadius="full"
            bg="radial-gradient(circle, rgba(107, 92, 231, 0.45) 0%, transparent 70%)"
            pointerEvents="none"
          />
        </Box>

        {/* 2. AVATAR + HEADER BAR */}
        <Box px={{ base: 5, md: 8 }} pb={8}>
          <Flex
            justify="space-between"
            align={{ base: "flex-start", lg: "center" }}
            direction={{ base: "column", lg: "row" }}
            gap={4}
            pt={4}
            mb={7}
            position="relative"
            zIndex={2}
          >
            <Flex align={{ base: "flex-start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={4} minW={0}>
              <Box position="relative" mt={{ base: "-52px", md: "-64px" }} flexShrink={0}>
                <Avatar
                  size="xl"
                  w={{ base: "88px", md: "104px" }}
                  h={{ base: "88px", md: "104px" }}
                  name={name}
                  bg="linear-gradient(135deg, #6B5CE7 0%, #7C6FF7 100%)"
                  color="white"
                  fontSize="2xl"
                  fontWeight="800"
                  border="4px solid"
                  borderColor={boxBg}
                  boxShadow="lg"
                />
                <Flex
                  position="absolute"
                  bottom="4px"
                  right="4px"
                  w="26px"
                  h="26px"
                  borderRadius="full"
                  bg="#6B5CE7"
                  color="white"
                  border="2px solid"
                  borderColor={boxBg}
                  align="center"
                  justify="center"
                >
                  <BadgeCheck size={14} />
                </Flex>
              </Box>

              <Box minW={0}>
                <Heading size="lg" fontWeight="800" color={textColor} letterSpacing="-0.4px" lineHeight="1.2">
                  {name}
                </Heading>
                <Text fontSize="sm" color={textMuted} mt={1}>
                  Manage your profile, security credentials, and AI Copilot daily limits.
                </Text>
              </Box>
            </Flex>

            <HStack spacing={2.5} flexShrink={0}>
              <Badge
                colorScheme="purple"
                variant="subtle"
                px={3}
                py={1.5}
                borderRadius="xl"
                fontSize="xs"
                fontWeight="700"
                textTransform="capitalize"
                display="inline-flex"
                alignItems="center"
                gap={1.5}
              >
                <Shield size={13} /> {userRole}
              </Badge>
              <Button
                variant="crmPrimary"
                size="sm"
                borderRadius="xl"
                px={4}
                leftIcon={<Save size={14} />}
                isLoading={savingLimits}
                onClick={handleSaveAiLimits}
              >
                Save AI Limits
              </Button>
            </HStack>
          </Flex>

          <Divider borderColor={borderColor} mb={8} />

          {/* 3. MATCHED TWO-COLUMN ROW: PROFILE INFO + ACCOUNT OVERVIEW */}
          <Grid templateColumns={{ base: "1fr", xl: "1fr 1fr" }} gap={6} mb={6} alignItems="stretch">
            {/* Left: Profile Display Name */}
            <Flex
              direction="column"
              gap={5}
              p={{ base: 5, md: 6 }}
              borderRadius="2xl"
              border="1px solid"
              borderColor={borderColor}
              bg={inputBg}
              h="100%"
              minW={0}
            >
              <Box>
                <Flex align="center" gap={2} mb={1}>
                  <UserIcon size={16} color="#7C6FF7" />
                  <Heading size="sm" fontWeight="800" color={textColor}>
                    Profile Information
                  </Heading>
                </Flex>
                <Text fontSize="xs" color={textMuted}>
                  Update your display name and review your account identity.
                </Text>
              </Box>

              <FormControl>
                <FormLabel fontSize="xs" fontWeight="700" color={textColor}>
                  Display Name
                </FormLabel>
                <Flex gap={3} direction={{ base: "column", sm: "row" }}>
                  <Input
                    placeholder="Enter Name"
                    defaultValue={name}
                    bg={boxBg}
                    borderColor={borderColor}
                    borderRadius="xl"
                  />
                  <Button isDisabled={true} variant="crmPrimary" size="md" px={6} flexShrink={0}>
                    Save
                  </Button>
                </Flex>
              </FormControl>
            </Flex>

            {/* Right: Account Metadata Grid */}
            <Flex
              direction="column"
              gap={5}
              p={{ base: 5, md: 6 }}
              borderRadius="2xl"
              border="1px solid"
              borderColor={borderColor}
              bg={inputBg}
              h="100%"
              minW={0}
            >
              <Box>
                <Heading size="sm" fontWeight="800" color={textColor} mb={1}>
                  Account Overview
                </Heading>
                <Text fontSize="xs" color={textMuted}>
                  Workspace assignment and security status.
                </Text>
              </Box>

              <Grid templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)" }} gap={4}>
                <Box minW={0}>
                  <Text fontSize="xs" color={textMuted} fontWeight="600" mb={1}>
                    Workspace
                  </Text>
                  <Flex align="center" gap={2} minW={0}>
                    <Box color="#7C6FF7" flexShrink={0}><Building2 size={15} /></Box>
                    <Text fontSize="sm" fontWeight="700" color={textColor} isTruncated>
                      {companyName}
                    </Text>
                  </Flex>
                </Box>

                <Box minW={0}>
                  <Text fontSize="xs" color={textMuted} fontWeight="600" mb={1}>
                    Role
                  </Text>
                  <Flex align="center" gap={2} minW={0}>
                    <Box color="#7C6FF7" flexShrink={0}><Shield size={15} /></Box>
                    <Text fontSize="sm" fontWeight="700" color={textColor} textTransform="capitalize" whiteSpace="nowrap">
                      {userRole}
                    </Text>
                  </Flex>
                </Box>

                <Box minW={0}>
                  <Text fontSize="xs" color={textMuted} fontWeight="600" mb={1}>
                    Email
                  </Text>
                  <Flex align="center" gap={2} minW={0}>
                    <Box color="#7C6FF7" flexShrink={0}><Mail size={15} /></Box>
                    <Text fontSize="sm" fontWeight="700" color={textColor} isTruncated>
                      {userEmail}
                    </Text>
                  </Flex>
                </Box>

                <Box minW={0}>
                  <Text fontSize="xs" color={textMuted} fontWeight="600" mb={1}>
                    Account Status
                  </Text>
                  <Flex align="center" gap={2} minW={0}>
                    <Box color="#10B981" flexShrink={0}><UserCheck size={15} /></Box>
                    <Text fontSize="sm" fontWeight="700" color="green.500">
                      Active
                    </Text>
                  </Flex>
                </Box>
              </Grid>
            </Flex>
          </Grid>

          {/* FULL-WIDTH PASSWORD UPDATE ROW (3-COLUMN ALIGNED) */}
          <Box
            p={{ base: 5, md: 6 }}
            borderRadius="2xl"
            border="1px solid"
            borderColor={borderColor}
            bg={inputBg}
            mb={8}
          >
            <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={3} mb={5}>
              <Box>
                <Flex align="center" gap={2} mb={1}>
                  <KeyRound size={16} color="#7C6FF7" />
                  <Heading size="sm" fontWeight="800" color={textColor}>
                    Update Password
                  </Heading>
                </Flex>
                <Text fontSize="xs" color={textMuted}>
                  Ensure your account is using a long, random password to stay secure.
                </Text>
              </Box>
              <Button
                variant="crmPrimary"
                size="sm"
                borderRadius="xl"
                onClick={handlePasswordChange}
                isLoading={isChangingPassword}
                px={5}
                flexShrink={0}
              >
                Update Password
              </Button>
            </Flex>

            <Grid templateColumns={{ base: "1fr", lg: "repeat(3, 1fr)" }} gap={4}>
              <FormControl>
                <FormLabel fontSize="xs" fontWeight="700" color={textColor}>
                  Current Password
                </FormLabel>
                <PasswordInput
                  placeholder="Current password"
                  value={passwordState.currentPassword}
                  onChange={(e) => setPasswordState((prev) => ({ ...prev, currentPassword: e.target.value }))}
                  bg={boxBg}
                  borderColor={borderColor}
                  borderRadius="xl"
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="xs" fontWeight="700" color={textColor}>
                  New Password
                </FormLabel>
                <PasswordInput
                  placeholder="New password"
                  value={passwordState.newPassword}
                  onChange={(e) => setPasswordState((prev) => ({ ...prev, newPassword: e.target.value }))}
                  bg={boxBg}
                  borderColor={borderColor}
                  borderRadius="xl"
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="xs" fontWeight="700" color={textColor}>
                  Confirm Password
                </FormLabel>
                <PasswordInput
                  placeholder="Confirm password"
                  value={passwordState.confirmPassword}
                  onChange={(e) => setPasswordState((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                  bg={boxBg}
                  borderColor={borderColor}
                  borderRadius="xl"
                />
              </FormControl>
            </Grid>
          </Box>

          <Divider borderColor={borderColor} mb={8} />

          {/* 4. AI COPILOT LIMITS — 3-CARD HORIZONTAL GRID (Reference Bottom 3-Card Row) */}
          <Box>
            <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={3} mb={5}>
              <Box>
                <Flex align="center" gap={2}>
                  <Cpu size={17} color="#7C6FF7" />
                  <Heading size="sm" fontWeight="800" color={textColor}>
                    AI Copilot Daily Limits
                  </Heading>
                </Flex>
                <Text fontSize="xs" color={textMuted} mt={1}>
                  Configure the maximum number of daily requests (tokens) allowed per role for Ask AI Course Copilot and Dashboard Advisor.
                </Text>
              </Box>

              <Button
                variant="crmPrimary"
                size="sm"
                borderRadius="xl"
                onClick={handleSaveAiLimits}
                isLoading={savingLimits}
                px={5}
                flexShrink={0}
              >
                Save AI Limits
              </Button>
            </Flex>

            {loadingLimits ? (
              <Flex justify="center" align="center" py={10}>
                <Spinner color="purple.500" size="lg" />
              </Flex>
            ) : (
              <Grid templateColumns={{ base: "1fr", md: "repeat(3, 1fr)" }} gap={4}>
                {/* Card 1: Admin Limit */}
                <Box
                  p={5}
                  borderRadius="2xl"
                  border="1px solid"
                  borderColor={borderColor}
                  bg={inputBg}
                  _hover={{ borderColor: "purple.400" }}
                  transition="border-color 0.2s"
                >
                  <Flex align="center" gap={3} mb={4}>
                    <Flex w="40px" h="40px" borderRadius="xl" bg="rgba(124, 111, 247, 0.14)" color="#7C6FF7" align="center" justify="center" flexShrink={0}>
                      <Shield size={18} />
                    </Flex>
                    <Box>
                      <Text fontSize="sm" fontWeight="800" color={textColor}>
                        Admin Limit
                      </Text>
                      <Text fontSize="xs" color={textMuted}>
                        Admins & Super Admins
                      </Text>
                    </Box>
                  </Flex>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="Requests per Day"
                      value={aiLimits.admin}
                      onChange={(e) => setAiLimits({ ...aiLimits, admin: parseInt(e.target.value) || 0 })}
                      focusBorderColor="purple.400"
                      borderRadius="xl"
                      bg={boxBg}
                      fontWeight="700"
                    />
                    <FormHelperText fontSize="xs">Daily requests allowed per admin.</FormHelperText>
                  </FormControl>
                </Box>

                {/* Card 2: Instructor Limit */}
                <Box
                  p={5}
                  borderRadius="2xl"
                  border="1px solid"
                  borderColor={borderColor}
                  bg={inputBg}
                  _hover={{ borderColor: "purple.400" }}
                  transition="border-color 0.2s"
                >
                  <Flex align="center" gap={3} mb={4}>
                    <Flex w="40px" h="40px" borderRadius="xl" bg="rgba(59, 130, 246, 0.14)" color="#3B82F6" align="center" justify="center" flexShrink={0}>
                      <GraduationCap size={18} />
                    </Flex>
                    <Box>
                      <Text fontSize="sm" fontWeight="800" color={textColor}>
                        Instructor Limit
                      </Text>
                      <Text fontSize="xs" color={textMuted}>
                        Teachers & Instructors
                      </Text>
                    </Box>
                  </Flex>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="Requests per Day"
                      value={aiLimits.instructor}
                      onChange={(e) => setAiLimits({ ...aiLimits, instructor: parseInt(e.target.value) || 0 })}
                      focusBorderColor="purple.400"
                      borderRadius="xl"
                      bg={boxBg}
                      fontWeight="700"
                    />
                    <FormHelperText fontSize="xs">Daily requests allowed per instructor.</FormHelperText>
                  </FormControl>
                </Box>

                {/* Card 3: Employee Limit */}
                <Box
                  p={5}
                  borderRadius="2xl"
                  border="1px solid"
                  borderColor={borderColor}
                  bg={inputBg}
                  _hover={{ borderColor: "purple.400" }}
                  transition="border-color 0.2s"
                >
                  <Flex align="center" gap={3} mb={4}>
                    <Flex w="40px" h="40px" borderRadius="xl" bg="rgba(16, 185, 129, 0.14)" color="#10B981" align="center" justify="center" flexShrink={0}>
                      <Users size={18} />
                    </Flex>
                    <Box>
                      <Text fontSize="sm" fontWeight="800" color={textColor}>
                        Employee Limit
                      </Text>
                      <Text fontSize="xs" color={textMuted}>
                        Corporate Employees
                      </Text>
                    </Box>
                  </Flex>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="Requests per Day"
                      value={aiLimits.employee}
                      onChange={(e) => setAiLimits({ ...aiLimits, employee: parseInt(e.target.value) || 0 })}
                      focusBorderColor="purple.400"
                      borderRadius="xl"
                      bg={boxBg}
                      fontWeight="700"
                    />
                    <FormHelperText fontSize="xs">Daily requests allowed per employee.</FormHelperText>
                  </FormControl>
                </Box>
              </Grid>
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default Setting;

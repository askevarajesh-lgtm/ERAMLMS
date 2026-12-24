/* eslint-disable */
import axios from "axios";
import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  Input,
  InputGroup,
  InputRightElement,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useDispatch, useSelector } from "react-redux";
import { loginFetch } from "../Redux/UserReducer/action";
import { useNavigate, useLocation } from "react-router-dom";
import { useModalToast } from "../context/GlobalModalToast";
import { Eye, EyeOff, XCircle, ArrowLeft } from "lucide-react";

const Login = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const userStore = useSelector((store) => store.UserReducer);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useModalToast();
  const [showForgot, setShowForgot] = useState(false);
  const [forgotStep, setForgotStep] = useState(1);

  const from = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ""}`
    : null;
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [isSendingForgot, setIsSendingForgot] = useState(false);
  const [isResettingForgot, setIsResettingForgot] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  async function handleSendForgotCode() {
    const trimmedEmail = forgotEmail.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      toast({ title: "Valid Email Required", description: "Please enter a valid corporate email address", status: "warning", duration: 3000 });
      return;
    }
    setIsSendingForgot(true);
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/auth/forgot-password`, { email: trimmedEmail });
      toast({ title: "Code Sent", description: res.data.message || "Verification code sent to your email!", status: "success", duration: 3500 });
      setForgotStep(2);
      setResendCooldown(60);
    } catch (err) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed to send code", status: "error", duration: 4000 });
    } finally {
      setIsSendingForgot(false);
    }
  }

  async function handleResetPassword() {
    if (!forgotOtp.trim() || !forgotNewPassword.trim()) {
      toast({ title: "Missing Fields", description: "Please enter both the OTP code and new password", status: "warning", duration: 3000 });
      return;
    }
    setIsResettingForgot(true);
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/auth/reset-password`, {
        email: forgotEmail.trim(),
        otp: forgotOtp.trim(),
        newPassword: forgotNewPassword.trim(),
      });
      toast({ title: "Success", description: "Password updated successfully!", status: "success", duration: 3000 });

      sessionStorage.setItem("isSsoSession", "true");
      localStorage.setItem(
        "user",
        JSON.stringify({
          token: res.data.token,
          email: res.data.user.email,
          name: res.data.user.fullName,
          role: res.data.user.role,
          isAuth: true,
          userId: res.data.user._id,
          user: res.data.user,
          companyId: res.data.user.companyId || "",
          companyName: res.data.user.companyName || "",
          hasCompletedLna: res.data.user.hasCompletedLna !== undefined ? res.data.user.hasCompletedLna : false,
        })
      );

      dispatch({
        type: "USER_LOGIN_SUCCESS",
        payload: {
          token: res.data.token,
          user: res.data.user,
        },
      });

      setShowForgot(false);
      setForgotStep(1);
      setForgotOtp("");
      setForgotNewPassword("");
      setResendCooldown(0);
    } catch (err) {
      toast({ title: "Reset Failed", description: err.response?.data?.message || "Password reset failed", status: "error", duration: 4000 });
    } finally {
      setIsResettingForgot(false);
    }
  }

  function handleInput(e) {
    const { value, name } = e.target;
    setForm({ ...form, [name]: value });
  }

  async function handleLogin(e) {
    if (e) e.preventDefault();
    if (!form.email || !form.password) {
      toast({ title: "Missing Credentials", description: "Please fill all fields", status: "warning", duration: 3000 });
      return;
    }
    const trimmedForm = {
      email: form.email.trim(),
      password: form.password.trim(),
    };
    try {
      await dispatch(loginFetch(trimmedForm));
    } catch (err) {
      toast({ title: "Login Failed", description: userStore?.isError || "Invalid email or password", status: "error", duration: 4000 });
    }
  }

  useEffect(() => {
    if (userStore.isAuth) {
      if (from) {
        navigate(from, { replace: true });
      } else {
        if (userStore?.role === "user" || userStore?.role === "employee") navigate("/home");
        else if (userStore?.role === "admin" || userStore?.role === "super_admin") navigate("/admin/dashboard");
        else if (userStore?.role === "instructor" || userStore?.role === "teacher") navigate("/teacher-dashboard");
      }
    }
  }, [userStore?.isAuth, userStore?.role, navigate, from]);

  const glassInputStyles = {
    h: "46px",
    borderRadius: "lg",
    bg: "rgba(255, 255, 255, 0.06)",
    border: "1px solid",
    borderColor: "rgba(255, 255, 255, 0.14)",
    color: "white",
    fontSize: "sm",
    _placeholder: { color: "rgba(255, 255, 255, 0.45)" },
    _hover: { borderColor: "rgba(157, 148, 248, 0.55)" },
    _focus: {
      bg: "rgba(255, 255, 255, 0.09)",
      borderColor: "#7C6FF7",
      boxShadow: "0 0 0 1px #7C6FF7",
    },
    sx: {
      "&:-webkit-autofill, &:-webkit-autofill:hover, &:-webkit-autofill:focus": {
        WebkitBoxShadow: "0 0 0 1000px #1E1736 inset",
        WebkitTextFillColor: "#ffffff",
        caretColor: "#ffffff",
      },
    },
  };

  return (
    <Box
      h={{ base: "auto", md: "100vh" }}
      minH="100vh"
      maxH={{ base: "none", md: "100vh" }}
      w="100%"
      bg="#150F28"
      fontFamily="'Outfit', sans-serif"
      position="relative"
      overflow={{ base: "auto", md: "hidden" }}
    >
      {/* FULL-SCREEN SPLIT LAYOUT */}
      <Grid
        templateColumns={{ base: "1fr", md: "1.15fr 1fr" }}
        w="100%"
        h={{ base: "auto", md: "100vh" }}
        minH="100vh"
        bg="#150F28"
        position="relative"
        zIndex={1}
      >
        {/* LEFT COLUMN: 3D ABSTRACT ART PANEL */}
        <Box
          display={{ base: "none", md: "block" }}
          position="relative"
          h="100%"
          bg="#150F28"
          overflow="hidden"
        >
          <img
            src="/login-workspace.jpg"
            alt="Learning Workspace"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
          <Box
            position="absolute"
            inset={0}
            bg="linear-gradient(90deg, rgba(21, 15, 40, 0.18) 0%, rgba(21, 15, 40, 0.35) 55%, #150F28 100%)"
            pointerEvents="none"
          />
        </Box>

        {/* RIGHT COLUMN: SIGN IN / FORGOT PASSWORD FORM */}
        <Flex
          direction="column"
          justify="center"
          align="center"
          bg="#150F28"
          px={{ base: 6, sm: 10, md: 14 }}
          py={{ base: 10, md: 14 }}
          position="relative"
        >
          <Box w="full" maxW="420px">
          {/* Top Brand Logo */}
          <Flex direction="column" align="center" mb={8} textAlign="center">
            <Box mb={4}>
              <img
                src="/Workforce.svg"
                alt="Workforce Logo"
                style={{ width: "220px", height: "88px", objectFit: "contain", filter: "brightness(0) invert(1)" }}
              />
            </Box>

            {showForgot ? (
              <>
                <Heading
                  fontSize={{ base: "2xl", md: "26px" }}
                  fontWeight="800"
                  color="white"
                  fontFamily="'Outfit', sans-serif"
                  letterSpacing="-0.5px"
                  lineHeight="1.2"
                >
                  Reset Your Password
                </Heading>
                <Text fontSize="xs" color="rgba(255, 255, 255, 0.72)" mt={2} maxW="280px">
                  {forgotStep === 1
                    ? "Enter your corporate email to receive a verification OTP"
                    : "Enter the 6-digit OTP and your new password"}
                </Text>
              </>
            ) : (
              <Heading
                fontSize={{ base: "2xl", md: "26px" }}
                fontWeight="800"
                color="white"
                fontFamily="'Outfit', sans-serif"
                letterSpacing="-0.5px"
                lineHeight="1.25"
              >
                Welcome Back to Your
                <br />
                Learning Workspace
              </Heading>
            )}
          </Flex>

          {showForgot ? (
            <Stack spacing={4}>
              {forgotStep === 1 ? (
                <>
                  <Box>
                    <Text fontSize="xs" fontWeight="600" color="rgba(255, 255, 255, 0.9)" mb={1.5}>
                      Email
                    </Text>
                    <Input
                      placeholder="Example@email.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      {...glassInputStyles}
                    />
                  </Box>
                  <Button
                    h="46px"
                    mt={2}
                    borderRadius="lg"
                    bg="rgba(255, 255, 255, 0.12)"
                    border="1px solid rgba(255, 255, 255, 0.45)"
                    color="white"
                    fontSize="sm"
                    fontWeight="700"
                    onClick={handleSendForgotCode}
                    isLoading={isSendingForgot}
                    _hover={{ bg: "rgba(255, 255, 255, 0.22)", borderColor: "white" }}
                    transition="all 0.2s"
                  >
                    Send Verification Code
                  </Button>
                </>
              ) : (
                <>
                  <Box>
                    <Text fontSize="xs" fontWeight="600" color="rgba(255, 255, 255, 0.9)" mb={1.5}>
                      6-Digit Reset Code
                    </Text>
                    <Input
                      placeholder="Enter OTP code"
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value)}
                      {...glassInputStyles}
                    />
                  </Box>
                  <Box>
                    <Text fontSize="xs" fontWeight="600" color="rgba(255, 255, 255, 0.9)" mb={1.5}>
                      New Password
                    </Text>
                    <InputGroup>
                      <Input
                        type={showForgotPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        pr="42px"
                        {...glassInputStyles}
                      />
                      <InputRightElement h="46px">
                        <Box
                          as="button"
                          type="button"
                          color="rgba(255, 255, 255, 0.7)"
                          _hover={{ color: "white" }}
                          onClick={() => setShowForgotPassword((p) => !p)}
                        >
                          {showForgotPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </Box>
                      </InputRightElement>
                    </InputGroup>
                  </Box>
                  <Button
                    h="46px"
                    mt={2}
                    borderRadius="lg"
                    bg="rgba(255, 255, 255, 0.12)"
                    border="1px solid rgba(255, 255, 255, 0.45)"
                    color="white"
                    fontSize="sm"
                    fontWeight="700"
                    onClick={handleResetPassword}
                    isLoading={isResettingForgot}
                    _hover={{ bg: "rgba(255, 255, 255, 0.22)", borderColor: "white" }}
                    transition="all 0.2s"
                  >
                    Reset & Sign In
                  </Button>
                  <Button
                    variant="link"
                    size="xs"
                    color="rgba(255, 255, 255, 0.78)"
                    isDisabled={resendCooldown > 0 || isSendingForgot}
                    onClick={handleSendForgotCode}
                    alignSelf="center"
                  >
                    {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : "Resend Verification Code"}
                  </Button>
                </>
              )}

              <Button
                variant="ghost"
                size="sm"
                color="#34D399"
                _hover={{ bg: "rgba(255,255,255,0.08)" }}
                leftIcon={<ArrowLeft size={14} />}
                onClick={() => {
                  setShowForgot(false);
                  setForgotStep(1);
                  setForgotOtp("");
                  setForgotNewPassword("");
                  setResendCooldown(0);
                }}
              >
                Back to Sign In
              </Button>
            </Stack>
          ) : (
            <Box as="form" onSubmit={handleLogin}>
              <Stack spacing={4}>
                <Box>
                  <Text fontSize="xs" fontWeight="600" color="rgba(255, 255, 255, 0.9)" mb={1.5}>
                    Email
                  </Text>
                  <InputGroup>
                    <Input
                      name="email"
                      type="email"
                      placeholder="Example@email.com"
                      value={form.email}
                      onChange={handleInput}
                      pr="40px"
                      {...glassInputStyles}
                    />
                    {form.email && (
                      <InputRightElement h="46px">
                        <Box
                          as="button"
                          type="button"
                          color="rgba(255, 255, 255, 0.65)"
                          _hover={{ color: "white" }}
                          onClick={() => setForm((prev) => ({ ...prev, email: "" }))}
                          aria-label="Clear email"
                        >
                          <XCircle size={16} />
                        </Box>
                      </InputRightElement>
                    )}
                  </InputGroup>
                </Box>

                <Box>
                  <Text fontSize="xs" fontWeight="600" color="rgba(255, 255, 255, 0.9)" mb={1.5}>
                    Password
                  </Text>
                  <InputGroup>
                    <Input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={form.password}
                      onChange={handleInput}
                      pr="42px"
                      {...glassInputStyles}
                    />
                    <InputRightElement h="46px">
                      <Box
                        as="button"
                        type="button"
                        color="rgba(255, 255, 255, 0.65)"
                        _hover={{ color: "white" }}
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </Box>
                    </InputRightElement>
                  </InputGroup>

                  <Flex justify="flex-end" mt={2}>
                    <Text
                      fontSize="xs"
                      color="#9D94F8"
                      fontWeight="600"
                      cursor="pointer"
                      _hover={{ textDecoration: "underline", color: "white" }}
                      onClick={() => setShowForgot(true)}
                    >
                      Forgot Password?
                    </Text>
                  </Flex>
                </Box>

                <Button
                  type="submit"
                  h="46px"
                  mt={2}
                  borderRadius="xl"
                  bg="linear-gradient(90deg, #7C6FF7 0%, #5B52D6 100%)"
                  color="white"
                  fontSize="sm"
                  fontWeight="700"
                  isLoading={userStore.loading}
                  _hover={{
                    bg: "linear-gradient(90deg, #8B80F9 0%, #6B5CE7 100%)",
                    transform: "translateY(-1px)",
                  }}
                  _active={{ transform: "translateY(0)" }}
                  transition="all 0.2s"
                >
                  Sign In
                </Button>
              </Stack>
            </Box>
          )}
          </Box>
        </Flex>
      </Grid>
    </Box>
  );
};

export default Login;

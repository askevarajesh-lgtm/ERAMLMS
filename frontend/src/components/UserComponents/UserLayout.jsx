/* eslint-disable */
import React, { useState } from "react";
import {
  Box, Flex, Heading, Text, VStack, HStack, Button,
  Icon, Input, InputGroup, InputLeftElement, Avatar,
  Drawer, DrawerOverlay, DrawerContent, DrawerCloseButton, DrawerBody, Spinner,
  useDisclosure, useColorModeValue, useColorMode, Switch, FormLabel,
  Menu, MenuButton, MenuList, MenuItem
} from "@chakra-ui/react";
import {
  FaSearch, FaBell, FaBrain, FaThLarge, FaBookOpen, FaVideo,
  FaCheckCircle, FaCertificate, FaCog, FaSignOutAlt, FaTags, FaUsers, FaChartBar, FaUserShield, FaEnvelope, FaChartLine,
  FaMoon, FaSun
} from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import axios from "axios";
import EmailOutboxDrawer from "./EmailOutboxDrawer";
import { useLanguage } from "../../context/LanguageContext";
import { Select } from "@chakra-ui/react";
import { Home, ChevronRight } from "lucide-react";

const getBreadcrumbs = (pathname, userRole) => {
  const isStaff = userRole === "admin" || userRole === "super_admin";
  const isTeacher = userRole === "instructor" || userRole === "teacher";
  const homePath = isStaff ? "/admin/dashboard" : isTeacher ? "/teacher-dashboard" : "/home";

  const routes = [
    { match: /^\/home$/, items: [{ label: "Dashboard" }, { label: "Employee Dashboard" }] },
    { match: /^\/admin\/dashboard$/, items: [{ label: "Dashboard" }, { label: "Admin Dashboard" }] },
    { match: /^\/admin\/categories$/, items: [{ label: "Management" }, { label: "Categories" }] },
    { match: /^\/admin\/courses$/, items: [{ label: "Management" }, { label: "Courses" }] },
    { match: /^\/admin\/addCourse$/, items: [{ label: "Management" }, { label: "Courses", path: "/admin/courses" }, { label: "Create Course" }] },
    { match: /^\/admin\/edit\//, items: [{ label: "Management" }, { label: "Courses", path: "/admin/courses" }, { label: "Edit Course" }] },
    { match: /^\/admin\/users$/, items: [{ label: "Management" }, { label: "Users" }] },
    { match: /^\/admin\/users\/add$/, items: [{ label: "Management" }, { label: "Users", path: "/admin/users" }, { label: "Add Employee" }] },
    { match: /^\/admin\/users\/edit\//, items: [{ label: "Management" }, { label: "Users", path: "/admin/users" }, { label: "Edit Employee" }] },
    { match: /^\/admin\/groups$/, items: [{ label: "Management" }, { label: "Project Groups" }] },
    { match: /^\/admin\/teacher-insights$/, items: [{ label: "Management" }, { label: "Instructor Insights" }] },
    { match: /^\/admin\/employee-insights$/, items: [{ label: "Management" }, { label: "Employee Insights" }] },
    { match: /^\/admin\/upload-lna-quiz$/, items: [{ label: "Management" }, { label: "LNA Quiz Admin" }] },
    { match: /^\/admin\/setting$/, items: [{ label: "Account" }, { label: "Settings" }] },
    { match: /^\/admin\/certificates$/, items: [{ label: "Account" }, { label: "Certificate Generator" }] },
    { match: /^\/profile$/, items: [{ label: "Account" }, { label: "Settings" }] },
    { match: /^\/lna-quizzes$/, items: [{ label: "Learning" }, { label: "LNA Quizzes" }] },
    { match: /^\/lna-quiz\/[^/]+\/result$/, items: [{ label: "Learning" }, { label: "LNA Quizzes", path: "/lna-quizzes" }, { label: "Quiz Results" }] },
    { match: /^\/lna-quiz\//, items: [{ label: "Learning" }, { label: "LNA Quizzes", path: "/lna-quizzes" }, { label: "Assessment" }] },
    { match: /^\/my-insights$/, items: [{ label: "Achievements" }, { label: "My Insights" }] },
    { match: /^\/course\//, items: [{ label: "Learning", path: "/home" }, { label: "Course Player" }] },
    { match: /^\/teacher-dashboard$/, items: [{ label: "Dashboard" }, { label: "Instructor Dashboard" }] },
    { match: /^\/manager\/dashboard$/, items: [{ label: "Dashboard", path: "/teacher-dashboard" }, { label: "Team Progress" }] },
    { match: /^\/Teacher\/courses$/, items: [{ label: "Management" }, { label: "Courses" }] },
    { match: /^\/Teacher\/addCourse$/, items: [{ label: "Management" }, { label: "Courses", path: "/Teacher/courses" }, { label: "Create Course" }] },
    { match: /^\/Teacher\/edit\//, items: [{ label: "Management" }, { label: "Courses", path: "/Teacher/courses" }, { label: "Edit Course" }] },
    { match: /^\/Teacher\/users$/, items: [{ label: "Management" }, { label: "Users" }] },
  ];

  const found = routes.find((r) => r.match.test(pathname));
  return { homePath, items: found ? found.items : [] };
};

const UserLayout = ({ children }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const { colorMode, toggleColorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const { language, toggleLanguage, t } = useLanguage();

  // AI Mentor State
  const { isOpen: isAiOpen, onOpen: onAiOpen, onClose: onAiClose } = useDisclosure();
  const { isOpen: isOutboxOpen, onOpen: onOutboxOpen, onClose: onOutboxClose } = useDisclosure();
  const [messages, setMessages] = useState([
    { sender: "ai", text: "Hello! I am Eram Pilot. 🌟\n\nI can recommend the perfect training courses for your role, tell you about current compliance assignments, or explain any professional concept or technical term. What would you like to learn today?" }
  ]);
  const [aiInput, setAiInput] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Theme Colors (aligned with theme.js semantic tokens)
  const bgMain = "app.bg";
  const sidebarBg = "app.surface";
  const raisedBg = "app.raised";
  const sidebarBorder = "app.border";
  const textDark = "app.text";
  const textMuted = "app.textMuted";

  const drawerBg = "app.surface";
  const drawerBodyBg = "app.bg";
  const aiMessageBg = "app.raised";
  const aiMessageColor = "app.text";
  const aiMessageBorder = "app.border";
  const inputBg = "app.surface";
  const inputBorder = "app.border";

  const localUser = JSON.parse(localStorage.getItem("user")) || {};
  const userRole = localUser.role || "user";
  const uName = localUser.name || localUser.user?.fullName || "Student";
  const token = localUser.token || "";

  const handleSendAi = async () => {
    if (!aiInput.trim()) return;
    const textToSend = aiInput;
    setMessages(prev => [...prev, { sender: "user", text: textToSend }]);
    setAiInput("");
    setIsAiLoading(true);

    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token;
      const response = await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/dashboard/ask-ai`, {
        question: textToSend
      }, { headers: { Authorization: `Bearer ${token}` } });
      setMessages(prev => [...prev, { sender: "ai", text: response.data.answer }]);
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.message || err.response?.data || "Sorry, I ran into an issue answering your question.";
      setMessages(prev => [...prev, { sender: "ai", text: errMsg }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleLogout = () => {
    if (token) {
      axios.post(`${process.env.REACT_APP_API_URL}/api/auth/logout`, {}, { headers: { Authorization: `Bearer ${token}` } })
        .catch(err => console.log(err));
    }
    dispatch({ type: "USER_LOGOUT" });
    navigate("/");
  };

  const SidebarItem = ({ icon, label, path, targetId, onClick, exact = false }) => {
    const active = location.pathname === path && (path !== "/home" || label === "Dashboard" || label === "User Dashboard");
    const activeBg = isDark ? "linear-gradient(135deg, #7C6FF7 0%, #9D94F8 100%)" : "linear-gradient(135deg, #6B5CE7 0%, #7C6FF7 100%)";
    const activeColor = "white";
    const hoverBg = "app.raised";

    const handleClick = () => {
      if (onClick) {
        onClick();
        return;
      }
      if (targetId) {
        if (location.pathname !== path) {
          navigate(path);
          setTimeout(() => {
            const el = document.getElementById(targetId);
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 300);
        } else {
          const el = document.getElementById(targetId);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        navigate(path);
      }
    };

    return (
      <Flex
        align="center" px={3.5} py={2.5} mb={1.5} borderRadius="xl" cursor="pointer"
        bg={active ? activeBg : "transparent"}
        boxShadow={active ? (isDark ? "0 4px 16px rgba(124, 111, 247, 0.30)" : "0 4px 14px rgba(107, 92, 231, 0.25)") : "none"}
        color={active ? activeColor : textMuted}
        _hover={{ bg: active ? activeBg : hoverBg, color: active ? activeColor : textDark }}
        onClick={handleClick}
        transition="all 0.2s ease"
      >
        <Icon as={icon} mr={3.5} boxSize={4} />
        <Text fontSize="sm" fontWeight={active ? "700" : "600"} color={active ? activeColor : "inherit"}>{label}</Text>
      </Flex>
    );
  };

  return (
    <Flex h="100vh" bg={bgMain} overflow="hidden" fontFamily="'Outfit', sans-serif">
      {/* ── SIDEBAR ── */}
      <Box 
        w="250px" 
        bg={sidebarBg} 
        borderRight="1px solid" 
        borderColor={sidebarBorder} 
        p={6} 
        display={{ base: "none", lg: "block" }}
        overflowY="auto"
        css={{
          "&::-webkit-scrollbar": { display: "none" },
          msOverflowStyle: "none",
          scrollbarWidth: "none"
        }}
      >
        <Flex align="center" mb={10} onClick={() => navigate("/home")} cursor="pointer">
          <img src="/Workforce.svg" alt="Workforce Logo" style={{ height: "100px", marginRight: "12px", filter: colorMode === 'dark' ? 'brightness(0) invert(1)' : 'none' }} />
          <Heading size="md" color={textDark} fontWeight="900" letterSpacing="-0.5px">SkillUp</Heading>
        </Flex>

        {(userRole === "user" || userRole === "employee") && (
          <>
            <Text fontSize="10px" fontWeight="800" color={textMuted} mb={4} mt={6} letterSpacing="1px">LEARNING</Text>
            <SidebarItem icon={FaThLarge} label="Employee Dashboard" path="/home" targetId="dashboard-top" />
            <SidebarItem icon={FaBookOpen} label="My Courses" path="/home" targetId="my-courses" />
            <SidebarItem icon={FaVideo} label="Live Sessions" path="/home" targetId="live-sessions" />
            <SidebarItem icon={FaBrain} label="LNA Quizzes" path="/lna-quizzes" />

            <Text fontSize="10px" fontWeight="800" color={textMuted} mb={4} mt={8} letterSpacing="1px">ACHIEVEMENTS</Text>
            <SidebarItem icon={FaCheckCircle} label="Completed" path="/home" targetId="completed-courses" />
            <SidebarItem icon={FaCertificate} label="Certificates" path="/home" targetId="completed-courses" />
            <SidebarItem icon={FaChartLine} label="My Insights" path="/my-insights" />

            <Text fontSize="10px" fontWeight="800" color={textMuted} mb={4} mt={8} letterSpacing="1px">COMMUNICATION</Text>
            <SidebarItem icon={FaEnvelope} label="Mail Service" onClick={onOutboxOpen} />
          </>
        )}

        {(userRole === "admin" || userRole === "super_admin") && (
          <>
            <Text fontSize="10px" fontWeight="800" color={textMuted} mb={4} mt={6} letterSpacing="1px">DASHBOARD</Text>
            <SidebarItem icon={FaThLarge} label="Employee Dashboard" path="/home" />
            <SidebarItem icon={FaChartBar} label="Admin Dashboard" path="/admin/dashboard" />

            <Text fontSize="10px" fontWeight="800" color={textMuted} mb={4} mt={8} letterSpacing="1px">MANAGEMENT</Text>
            <SidebarItem icon={FaTags} label="Categories" path="/admin/categories" />
            <SidebarItem icon={FaBookOpen} label="Courses" path="/admin/courses" />
            <SidebarItem icon={FaUsers} label="Users" path="/admin/users" />
            <SidebarItem icon={FaUsers} label="Project Groups" path="/admin/groups" />
            <SidebarItem icon={FaUserShield} label="Instructor Insights" path="/admin/teacher-insights" />
            <SidebarItem icon={FaChartLine} label="Employee Insights" path="/admin/employee-insights" />
            <SidebarItem icon={FaBrain} label="LNA Quiz Admin" path="/admin/upload-lna-quiz" />

            <Text fontSize="10px" fontWeight="800" color={textMuted} mb={4} mt={8} letterSpacing="1px">COMMUNICATION</Text>
            <SidebarItem icon={FaEnvelope} label="Mail Service" onClick={onOutboxOpen} />
          </>
        )}

        {userRole === "instructor" && (
          <>
            <Text fontSize="10px" fontWeight="800" color={textMuted} mb={4} mt={6} letterSpacing="1px">DASHBOARD</Text>
            <SidebarItem icon={FaThLarge} label="Employee Dashboard" path="/home" />
            <SidebarItem icon={FaChartBar} label="Instructor Dashboard" path="/teacher-dashboard" />

            <Text fontSize="10px" fontWeight="800" color={textMuted} mb={4} mt={8} letterSpacing="1px">MANAGEMENT</Text>
            <SidebarItem icon={FaBookOpen} label="Courses" path="/Teacher/courses" />
            <SidebarItem icon={FaUsers} label="Users" path="/Teacher/users" />

            <Text fontSize="10px" fontWeight="800" color={textMuted} mb={4} mt={8} letterSpacing="1px">COMMUNICATION</Text>
            <SidebarItem icon={FaEnvelope} label="Mail Service" onClick={onOutboxOpen} />
          </>
        )}

 <Text fontSize="10px" fontWeight="800" color={textMuted} mb={4} mt={8} letterSpacing="1px">ACCOUNT</Text>
        <SidebarItem icon={FaCog} label="Settings" path={(userRole === 'user' || userRole === 'employee') ? "/profile" : "/admin/setting"} />

{(userRole === "admin" || userRole === "super_admin") && (
  <SidebarItem icon={FaCertificate} label="Certificate Generator" path="/admin/certificates" />
)}
</Box>

      {/* ── MAIN CONTENT AREA ── */}
      <Flex flex="1" direction="column" h="100%" overflow="hidden">
        {/* Top Header */}
        <Flex
          h="72px"
          align="center"
          justify="space-between"
          px={{ base: 4, md: 8 }}
          flexShrink={0}
          bg={sidebarBg}
          borderBottom="1px solid"
          borderColor={sidebarBorder}
        >
          <InputGroup maxW="320px" display={{ base: "none", md: "block" }}>
            <InputLeftElement pointerEvents="none" h="full">
              <Icon as={FaSearch} color={textMuted} boxSize={3.5} />
            </InputLeftElement>
            <Input
              border="1px solid"
              borderColor={sidebarBorder}
              borderRadius="full"
              placeholder="Search courses..."
              fontSize="sm"
              fontWeight="500"
              bg={raisedBg}
              color={textDark}
              _placeholder={{ color: textMuted }}
            />
          </InputGroup>

          <HStack spacing={4} ml="auto">
            {/* Language Toggle */}
            <Select
              value={language}
              onChange={toggleLanguage}
              size="sm"
              width="76px"
              borderRadius="lg"
              bg={raisedBg}
              borderColor={sidebarBorder}
              color={textDark}
              fontWeight="700"
              cursor="pointer"
            >
              <option value="en">EN</option>
              <option value="ar">AR</option>
            </Select>

            {/* Dark / Light Mode Toggle */}
            <Flex
              align="center"
              bg={raisedBg}
              border="1px solid"
              borderColor={sidebarBorder}
              borderRadius="full"
              px={3}
              py={1.5}
              gap={2}
              cursor="pointer"
              onClick={toggleColorMode}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              _hover={{ borderColor: "app.borderStrong" }}
              transition="all 0.2s"
            >
              <Icon as={FaSun} boxSize={3.5} color={isDark ? textMuted : "orange.400"} />
              <Switch
                id="dark-mode-toggle"
                size="sm"
                colorScheme="purple"
                isChecked={isDark}
                onChange={(e) => {
                  e.stopPropagation();
                  toggleColorMode();
                }}
                pointerEvents="none"
              />
              <Icon as={FaMoon} boxSize={3.5} color={isDark ? "purple.300" : textMuted} />
            </Flex>

            <Menu>
              <MenuButton>
                <Flex align="center" cursor="pointer" pl={1}>
                  <Avatar
                    size="sm"
                    name={uName}
                    src=""
                    mr={3}
                    bg="purple.500"
                    color="white"
                    border="2px solid"
                    borderColor={sidebarBorder}
                  />
                  <VStack align="start" spacing={0} display={{ base: "none", lg: "flex" }}>
                    <Text fontSize="xs" fontWeight="700" color={textDark}>{uName}</Text>
                    <Text fontSize="10px" fontWeight="500" color={textMuted} textTransform="capitalize">{userRole.replace('_', ' ')}</Text>
                  </VStack>
                </Flex>
              </MenuButton>
              <MenuList>
                <MenuItem icon={<FaCog />} onClick={() => navigate((userRole === 'user' || userRole === 'employee') ? "/profile" : "/admin/setting")}>Settings</MenuItem>
                <MenuItem icon={<FaSignOutAlt />} color="red.400" onClick={handleLogout}>Logout</MenuItem>
              </MenuList>
            </Menu>
          </HStack>
        </Flex>

        {/* Scrollable Children Body */}
        <Box flex="1" overflowY="auto" p={{ base: 4, md: 8 }}>
          {(() => {
            const { homePath, items } = getBreadcrumbs(location.pathname, userRole);
            if (!items.length) return null;
            return (
              <Flex
                align="center"
                gap={2}
                mb={5}
                fontSize="xs"
                fontWeight="600"
                color={textMuted}
                flexWrap="wrap"
              >
                <Flex
                  as="button"
                  align="center"
                  gap={1.5}
                  onClick={() => navigate(homePath)}
                  color={textMuted}
                  _hover={{ color: "app.primary" }}
                  transition="color 0.15s ease"
                  cursor="pointer"
                >
                  <Home size={13} />
                  <span>Home</span>
                </Flex>
                {items.map((item, idx) => {
                  const isLast = idx === items.length - 1;
                  return (
                    <Flex key={idx} align="center" gap={2}>
                      <ChevronRight size={13} />
                      {item.path && !isLast ? (
                        <Text
                          as="button"
                          onClick={() => navigate(item.path)}
                          color={textMuted}
                          _hover={{ color: "app.primary" }}
                          transition="color 0.15s ease"
                          cursor="pointer"
                        >
                          {item.label}
                        </Text>
                      ) : (
                        <Text
                          color={isLast ? textDark : textMuted}
                          fontWeight={isLast ? "700" : "600"}
                        >
                          {item.label}
                        </Text>
                      )}
                    </Flex>
                  );
                })}
              </Flex>
            );
          })()}
          <Box w="100%" textAlign="left">
            {children}
          </Box>
        </Box>
      </Flex>

      {/* ── FLOATING AI MENTOR ── */}
      {JSON.parse(localStorage.getItem('user'))?.token && (
        <>
          <Button
            position="fixed"
            bottom={6}
            right={6}
            bgGradient={isDark ? "linear(to-r, #7C6FF7, #9D94F8)" : "linear(to-r, #6B5CE7, #7C6FF7)"}
            color="white"
            _hover={{
              bgGradient: isDark ? "linear(to-r, #6B5CE7, #8B80F5)" : "linear(to-r, #5546CC, #6B5CE7)",
              transform: "translateY(-2px)",
              boxShadow: "0 12px 28px rgba(124, 111, 247, 0.35)"
            }}
            transition="all 0.25s cubic-bezier(0.16,1,0.3,1)"
            borderRadius="full"
            h="48px"
            px={6}
            boxShadow="0 8px 24px rgba(124, 111, 247, 0.28)"
            zIndex={1000}
            leftIcon={<Icon as={FaBrain} />}
            onClick={onAiOpen}
            fontSize="sm"
            fontWeight="700"
          >
            Ask Eram Pilot
          </Button>

          <Drawer isOpen={isAiOpen} placement="right" onClose={onAiClose} size="md">
            <DrawerOverlay backdropFilter="blur(4px)" />
            <DrawerContent borderLeftRadius="2xl" overflow="hidden" bg={drawerBg}>
              <DrawerCloseButton color="white" zIndex={2000} />

              <Box bgGradient="linear(to-r, teal.500, blue.500)" p={6} color="white">
                <Flex align="center" gap={3}>
                  <Icon as={FaBrain} w={6} h={6} />
                  <Box>
                    <Heading size="md" fontWeight="800">Eram Pilot</Heading>
                    <Text fontSize="xs" opacity={0.9}>Corporate Pathway & Recommendation AI</Text>
                  </Box>
                </Flex>
              </Box>

              <DrawerBody bg={drawerBodyBg} p={4} display="flex" flexDir="column" gap={4} overflowY="auto">
                <Flex direction="column" gap={3} flex={1}>
                  {messages.map((m, idx) => (
                    <Flex key={idx} justify={m.sender === 'user' ? 'flex-end' : 'flex-start'}>
                      <Box
                        maxW="80%" p={3.5} borderRadius="2xl"
                        bgGradient={m.sender === 'user' ? 'linear(to-r, teal.500, blue.500)' : undefined}
                        bg={m.sender === 'user' ? undefined : aiMessageBg}
                        color={m.sender === 'user' ? 'white' : aiMessageColor}
                        boxShadow="sm" fontSize="sm"
                        border={m.sender === 'ai' ? '1px solid' : 'none'}
                        borderColor={aiMessageBorder}
                      >
                        <Text whiteSpace="pre-line">{m.text}</Text>
                      </Box>
                    </Flex>
                  ))}
                  {isAiLoading && (
                    <Flex justify="flex-start">
                      <Box maxW="80%" p={3.5} borderRadius="2xl" bg={aiMessageBg} shadow="sm" border="1px solid" borderColor={aiMessageBorder}>
                        <Spinner size="xs" color="teal.500" />
                      </Box>
                    </Flex>
                  )}
                </Flex>
              </DrawerBody>

              <Box p={4} bg={inputBg} borderTop="1px solid" borderColor={inputBorder}>
                <Flex gap={2}>
                  <Input
                    placeholder="Ask for recommendations or guidance..."
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendAi()}
                    borderRadius="xl"
                  />
                  <Button bgGradient="linear(to-r, teal.500, blue.500)" _hover={{ bgGradient: "linear(to-r, teal.600, blue.600)" }} color="white" borderRadius="xl" onClick={handleSendAi}>Send</Button>
                </Flex>
              </Box>
            </DrawerContent>
          </Drawer>
        </>
      )}
      <EmailOutboxDrawer isOpen={isOutboxOpen} onClose={onOutboxClose} />
    </Flex>
  );
};

export default UserLayout;

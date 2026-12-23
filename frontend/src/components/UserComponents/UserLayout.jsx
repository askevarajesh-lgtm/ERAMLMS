/* eslint-disable */
import React, { useState } from "react";
import {
  Box, Flex, Heading, Text, VStack, HStack, Button,
  Icon, Input, InputGroup, InputLeftElement, Avatar,
  Drawer, DrawerOverlay, DrawerContent, DrawerCloseButton, DrawerBody, Spinner,
  useDisclosure, useColorModeValue, useColorMode, Switch, FormLabel,
  Menu, MenuButton, MenuList, MenuItem, MenuDivider, Badge,
  Popover, PopoverTrigger, PopoverContent, PopoverBody, Portal
} from "@chakra-ui/react";
import {
  FaMoon, FaSun
} from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import axios from "axios";
import EmailOutboxDrawer from "./EmailOutboxDrawer";
import { useLanguage } from "../../context/LanguageContext";
import {
  Home,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ChevronsLeft,
  ChevronsRight,
  Search as SearchIcon,
  Settings as SettingsIcon,
  LogOut,
  Sparkles,
  Menu as MenuIcon,
  Check,
  LayoutDashboard,
  BarChart3,
  FolderKanban,
  Tags,
  BookOpen,
  Users,
  Layers,
  UserCheck,
  TrendingUp,
  Brain,
  Award,
  Mail,
  BadgeCheck
} from "lucide-react";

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
  const { isOpen: isMobileNavOpen, onOpen: onMobileNavOpen, onClose: onMobileNavClose } = useDisclosure();
  const [messages, setMessages] = useState([
    { sender: "ai", text: "Hello! I am Eram Pilot.\n\nI can recommend the perfect training courses for your role, tell you about current compliance assignments, or explain any professional concept or technical term. What would you like to learn today?" }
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
  const uEmail = localUser.email || localUser.user?.email || "";
  const token = localUser.token || "";
  const defaultDashboardPath =
    userRole === "admin" || userRole === "super_admin"
      ? "/admin/dashboard"
      : userRole === "instructor" || userRole === "teacher"
        ? "/teacher-dashboard"
        : "/home";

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
    navigate("/login");
  };

  const [sidebarCollapsed, setSidebarCollapsedState] = useState(() => {
    return localStorage.getItem("sidebarCollapsed") === "true";
  });
  const setSidebarCollapsed = (val) => {
    const next = typeof val === "function" ? val(sidebarCollapsed) : val;
    localStorage.setItem("sidebarCollapsed", String(next));
    setSidebarCollapsedState(next);
  };
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [openFlyoutKey, setOpenFlyoutKey] = useState(null);
  const [openGroups, setOpenGroups] = useState({
    dashboard: true,
    learning: true,
    achievements: true,
    management: true,
    communication: true,
    account: true,
  });

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleNavClick = ({ path, targetId, onClick }) => {
    if (onClick) {
      onClick();
      return;
    }
    if (targetId) {
      if (location.pathname !== path) {
        navigate(path);
        setTimeout(() => {
          const el = document.getElementById(targetId);
          if (el) el.scrollIntoView({ behavior: "smooth" });
        }, 300);
      } else {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }
    } else if (path) {
      navigate(path);
    }
  };

  const isItemActive = (item) => {
    if (!item.path) return false;
    return location.pathname === item.path && (item.path !== "/home" || item.label === "Employee Dashboard" || item.label === "Dashboard" || item.label === "User Dashboard");
  };

  const sidebarGroups = (() => {
    if (userRole === "user" || userRole === "employee") {
      return [
        {
          key: "learning",
          label: "Learning",
          icon: LayoutDashboard,
          items: [
            { icon: LayoutDashboard, label: "Employee Dashboard", path: "/home" },
            { icon: Brain, label: "LNA Quizzes", path: "/lna-quizzes" },
          ],
        },
        {
          key: "achievements",
          label: "Achievements",
          icon: Award,
          items: [
            { icon: TrendingUp, label: "My Insights", path: "/my-insights" },
          ],
        },
        {
          key: "communication",
          label: "Communication",
          icon: Mail,
          items: [
            { icon: Mail, label: "Mail Service", onClick: onOutboxOpen },
          ],
        },
        {
          key: "account",
          label: "Account",
          icon: SettingsIcon,
          items: [
            { icon: SettingsIcon, label: "Settings", path: "/profile" },
          ],
        },
      ];
    }

    if (userRole === "admin" || userRole === "super_admin") {
      return [
        {
          key: "dashboard",
          label: "Dashboard",
          icon: LayoutDashboard,
          items: [
            { icon: BarChart3, label: "Admin Dashboard", path: "/admin/dashboard" },
            { icon: LayoutDashboard, label: "Employee Dashboard", path: "/home" },
          ],
        },
        {
          key: "management",
          label: "Management",
          icon: FolderKanban,
          items: [
            { icon: Tags, label: "Categories", path: "/admin/categories" },
            { icon: BookOpen, label: "Courses", path: "/admin/courses" },
            { icon: Users, label: "Users", path: "/admin/users" },
            { icon: Layers, label: "Project Groups", path: "/admin/groups" },
            { icon: UserCheck, label: "Instructor Insights", path: "/admin/teacher-insights" },
            { icon: TrendingUp, label: "Employee Insights", path: "/admin/employee-insights" },
            { icon: Brain, label: "LNA Quiz Admin", path: "/admin/upload-lna-quiz" },
          ],
        },
        {
          key: "communication",
          label: "Communication",
          icon: Mail,
          items: [
            { icon: Mail, label: "Mail Service", onClick: onOutboxOpen },
          ],
        },
        {
          key: "account",
          label: "Account",
          icon: SettingsIcon,
          items: [
            { icon: SettingsIcon, label: "Settings", path: "/admin/setting" },
            { icon: BadgeCheck, label: "Certificate Generator", path: "/admin/certificates" },
          ],
        },
      ];
    }

    return [
      {
        key: "dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        items: [
          { icon: BarChart3, label: "Instructor Dashboard", path: "/teacher-dashboard" },
          { icon: LayoutDashboard, label: "Employee Dashboard", path: "/home" },
        ],
      },
      {
        key: "management",
        label: "Management",
        icon: FolderKanban,
        items: [
          { icon: BookOpen, label: "Courses", path: "/Teacher/courses" },
          { icon: Users, label: "Users", path: "/Teacher/users" },
        ],
      },
      {
        key: "communication",
        label: "Communication",
        icon: Mail,
        items: [
          { icon: Mail, label: "Mail Service", onClick: onOutboxOpen },
        ],
      },
      {
        key: "account",
        label: "Account",
        icon: SettingsIcon,
        items: [
          { icon: SettingsIcon, label: "Settings", path: "/profile" },
        ],
      },
    ];
  })();

  const normalizedQuery = sidebarSearch.trim().toLowerCase();
  const filteredGroups = sidebarGroups
    .map((g) => ({
      ...g,
      items: normalizedQuery
        ? g.items.filter((it) => it.label.toLowerCase().includes(normalizedQuery))
        : g.items,
    }))
    .filter((g) => g.items.length > 0);

  return (
    <Flex h="100vh" bg={bgMain} overflow="hidden" fontFamily="'Outfit', sans-serif">
      {/* ── MOBILE NAVIGATION DRAWER ── */}
      <Drawer isOpen={isMobileNavOpen} placement="left" onClose={onMobileNavClose} size="xs">
        <DrawerOverlay backdropFilter="blur(4px)" />
        <DrawerContent bg="linear-gradient(180deg, #17112B 0%, #0E091C 100%)" color="white" maxW="290px">
          <DrawerCloseButton color="white" top={4} right={4} zIndex={2} />
          <DrawerBody p={0} display="flex" flexDirection="column" justifyContent="space-between" overflowY="auto">
            <Box px={4} pt={4} pb={3}>
              <Flex direction="column" align="center" mb={4} cursor="pointer" onClick={() => { navigate(defaultDashboardPath); onMobileNavClose(); }}>
                <img
                  src="/Workforce.svg"
                  alt="Workforce Logo"
                  style={{ height: "76px", width: "190px", objectFit: "contain", filter: "brightness(0) invert(1)" }}
                />
              </Flex>

              <Flex
                align="center"
                bg="rgba(255,255,255,0.06)"
                border="1px solid rgba(255,255,255,0.10)"
                borderRadius="lg"
                px={2.5}
                h="36px"
                mb={5}
              >
                <SearchIcon size={14} color="rgba(255,255,255,0.5)" style={{ flexShrink: 0 }} />
                <Input
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                  placeholder="Search"
                  variant="unstyled"
                  fontSize="xs"
                  color="white"
                  ml={2}
                  _placeholder={{ color: "rgba(255,255,255,0.45)" }}
                />
              </Flex>

              <VStack align="stretch" spacing={2}>
                {filteredGroups.map((group) => {
                  const isGroupOpen = normalizedQuery ? true : !!openGroups[group.key];
                  const hasActiveChild = group.items.some(isItemActive);

                  return (
                    <Box key={group.key} mb={1}>
                      <Flex
                        align="center"
                        justify="space-between"
                        px={3}
                        py={2.5}
                        borderRadius="xl"
                        cursor="pointer"
                        bg={hasActiveChild ? "linear-gradient(90deg, #7C6FF7 0%, #5B52D6 100%)" : "transparent"}
                        color={hasActiveChild ? "white" : "#C5C0DA"}
                        onClick={() => toggleGroup(group.key)}
                      >
                        <Flex align="center" gap={2.5}>
                          <Icon as={group.icon} boxSize={3.5} />
                          <Text fontSize="xs" fontWeight={hasActiveChild ? "700" : "600"}>
                            {group.label}
                          </Text>
                        </Flex>
                        {isGroupOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </Flex>

                      {isGroupOpen && (
                        <VStack align="stretch" spacing={1} pt={1.5} ml={4} pl={4} position="relative">
                          {(() => {
                            const activeIdx = group.items.findIndex(isItemActive);
                            return group.items.map((item, idx) => {
                              const active = isItemActive(item);
                              const isLast = idx === group.items.length - 1;
                              const isTrunkActive = activeIdx !== -1 && idx < activeIdx;
                              const isTrunkOrActive = activeIdx !== -1 && idx <= activeIdx;
                              const isBranchActive = active;
                              const wireIdle = "rgba(255,255,255,0.14)";
                              const wireActive = "#A78BFA";
                              return (
                                <Box key={item.label} position="relative">
                                  {/* Top vertical segment */}
                                  <Box
                                    position="absolute"
                                    left="-12px"
                                    top={idx === 0 ? "-6px" : 0}
                                    h={idx === 0 ? "16px" : "10px"}
                                    w="2px"
                                    bg={isTrunkOrActive ? wireActive : wireIdle}
                                    pointerEvents="none"
                                  />
                                  {/* Curved branch into submodule */}
                                  <Box
                                    position="absolute"
                                    left="-12px"
                                    top="8px"
                                    w="12px"
                                    h="11px"
                                    borderLeft="2px solid"
                                    borderBottom="2px solid"
                                    borderLeftColor={isTrunkOrActive ? wireActive : wireIdle}
                                    borderBottomColor={isBranchActive ? wireActive : wireIdle}
                                    borderBottomLeftRadius="10px"
                                    pointerEvents="none"
                                  />
                                  {/* Bottom vertical continuation */}
                                  {!isLast && (
                                    <Box
                                      position="absolute"
                                      left="-12px"
                                      top="10px"
                                      bottom="-4px"
                                      w="2px"
                                      bg={isTrunkActive ? wireActive : wireIdle}
                                      pointerEvents="none"
                                    />
                                  )}
                                  <Flex
                                    align="center"
                                    justify="space-between"
                                    px={3}
                                    py={2}
                                    borderRadius="xl"
                                    cursor="pointer"
                                    bg={active ? "rgba(124, 111, 247, 0.18)" : "transparent"}
                                    border="1px solid"
                                    borderColor={active ? "rgba(157, 148, 248, 0.28)" : "transparent"}
                                    color={active ? "white" : "#9E97B8"}
                                    onClick={() => {
                                      handleNavClick(item);
                                      onMobileNavClose();
                                    }}
                                  >
                                    <Flex align="center" gap={2.5} minW={0}>
                                      <Icon as={item.icon} boxSize={3.5} color={active ? "#A78BFA" : "inherit"} flexShrink={0} />
                                      <Text fontSize="xs" fontWeight={active ? "700" : "500"} isTruncated>
                                        {item.label}
                                      </Text>
                                    </Flex>
                                  </Flex>
                                </Box>
                              );
                            });
                          })()}
                        </VStack>
                      )}
                    </Box>
                  );
                })}
              </VStack>
            </Box>

            <Box p={4}>
              <Button
                w="full"
                size="sm"
                borderRadius="xl"
                bg="rgba(124, 111, 247, 0.25)"
                color="white"
                mb={2}
                onClick={() => {
                  onMobileNavClose();
                  onAiOpen();
                }}
              >
                Ask Eram Pilot
              </Button>
              <Button
                w="full"
                size="sm"
                variant="ghost"
                color="red.300"
                leftIcon={<LogOut size={14} />}
                onClick={() => {
                  onMobileNavClose();
                  handleLogout();
                }}
              >
                Logout
              </Button>
            </Box>
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      {/* ── DESKTOP SIDEBAR (Single Animated Container for Smooth Collapse/Expand & Navigation) ── */}
      <Flex
        w={sidebarCollapsed ? "72px" : "320px"}
        transition="width 0.28s cubic-bezier(0.16, 1, 0.3, 1)"
        direction="column"
        justify="space-between"
        bg="linear-gradient(180deg, #17112B 0%, #0E091C 100%)"
        position="relative"
        display={{ base: "none", lg: "flex" }}
        flexShrink={0}
        overflow="hidden"
        borderRight="1px solid rgba(255,255,255,0.08)"
      >
        {/* Soft Violet Ambient Glow */}
        <Box
          position="absolute"
          top="-40px"
          left="-40px"
          w="240px"
          h="240px"
          bg="radial-gradient(circle, rgba(124, 111, 247, 0.24) 0%, transparent 70%)"
          pointerEvents="none"
        />

        {sidebarCollapsed ? (
          /* ── COLLAPSED ICON RAIL WITH SMOOTH FLYOUT MENUS ── */
          <Flex
            direction="column"
            align="center"
            justify="space-between"
            h="100%"
            py={4}
            position="relative"
            zIndex={1}
          >
            <VStack spacing={3} w="full">
              <Flex
                as="button"
                w="40px"
                h="40px"
                borderRadius="xl"
                align="center"
                justify="center"
                bg="rgba(255,255,255,0.08)"
                color="white"
                _hover={{ bg: "#7C6FF7", transform: "scale(1.05)" }}
                transition="all 0.22s cubic-bezier(0.16, 1, 0.3, 1)"
                onClick={() => setSidebarCollapsed(false)}
                title="Expand Sidebar"
              >
                <ChevronsRight size={18} />
              </Flex>

              <Box w="30px" h="1px" bg="rgba(255,255,255,0.12)" my={1} />

              {sidebarGroups.map((group) => {
                const hasActiveChild = group.items.some(isItemActive);
                const isFlyoutOpen = openFlyoutKey === group.key;
                return (
                  <Popover
                    key={group.key}
                    isOpen={isFlyoutOpen}
                    onClose={() => setOpenFlyoutKey(null)}
                    placement="right-start"
                    gutter={12}
                  >
                    <PopoverTrigger>
                      <Box
                        position="relative"
                        w="full"
                        display="flex"
                        justifyContent="center"
                        onMouseEnter={() => setOpenFlyoutKey(group.key)}
                        onMouseLeave={() => setOpenFlyoutKey((prev) => (prev === group.key ? null : prev))}
                      >
                        <Box
                          position="absolute"
                          left={0}
                          top="50%"
                          transform={hasActiveChild ? "translateY(-50%) scaleY(1)" : "translateY(-50%) scaleY(0)"}
                          opacity={hasActiveChild ? 1 : 0}
                          transition="all 0.22s cubic-bezier(0.16, 1, 0.3, 1)"
                          w="3px"
                          h="22px"
                          borderRightRadius="full"
                          bg="#9D94F8"
                        />
                        <Flex
                          w="42px"
                          h="42px"
                          borderRadius="xl"
                          align="center"
                          justify="center"
                          cursor="pointer"
                          bg={hasActiveChild || isFlyoutOpen ? "linear-gradient(135deg, #7C6FF7 0%, #5B52D6 100%)" : "transparent"}
                          color={hasActiveChild || isFlyoutOpen ? "white" : "#9E97B8"}
                          boxShadow={hasActiveChild || isFlyoutOpen ? "0 4px 14px rgba(124, 111, 247, 0.4)" : "none"}
                          _hover={{
                            bg: "linear-gradient(135deg, #7C6FF7 0%, #5B52D6 100%)",
                            color: "white",
                            transform: "translateX(2px)",
                          }}
                          transition="all 0.22s cubic-bezier(0.16, 1, 0.3, 1)"
                          onClick={() => {
                            if (group.items.length === 1) {
                              handleNavClick(group.items[0]);
                              setOpenFlyoutKey(null);
                            } else {
                              setOpenFlyoutKey((prev) => (prev === group.key ? null : group.key));
                            }
                          }}
                        >
                          <Icon as={group.icon} boxSize={4} />
                        </Flex>
                      </Box>
                    </PopoverTrigger>
                    <Portal>
                      <PopoverContent
                        bg={sidebarBg}
                        border="1px solid"
                        borderColor={sidebarBorder}
                        borderRadius="2xl"
                        boxShadow="0 18px 44px rgba(15, 10, 30, 0.20)"
                        w="230px"
                        zIndex={2000}
                        _focus={{ outline: "none" }}
                        onMouseEnter={() => setOpenFlyoutKey(group.key)}
                        onMouseLeave={() => setOpenFlyoutKey(null)}
                      >
                        <PopoverBody p={2.5}>
                          <Text px={3} py={1.5} fontSize="10px" fontWeight="800" color={textMuted} textTransform="uppercase" letterSpacing="0.8px">
                            {group.label}
                          </Text>
                          <VStack align="stretch" spacing={1}>
                            {group.items.map((item) => {
                              const active = isItemActive(item);
                              return (
                                <Flex
                                  key={item.label}
                                  align="center"
                                  justify="space-between"
                                  px={3}
                                  py={2.5}
                                  borderRadius="xl"
                                  cursor="pointer"
                                  bg={active ? "linear-gradient(90deg, #7C6FF7 0%, #5B52D6 100%)" : "transparent"}
                                  color={active ? "white" : textDark}
                                  _hover={{
                                    bg: active ? "linear-gradient(90deg, #7C6FF7 0%, #5B52D6 100%)" : raisedBg,
                                    color: active ? "white" : textDark,
                                    transform: "translateX(2px)",
                                  }}
                                  transition="all 0.18s ease"
                                  onClick={() => {
                                    handleNavClick(item);
                                    setOpenFlyoutKey(null);
                                  }}
                                >
                                  <Flex align="center" gap={3} minW={0}>
                                    <Icon as={item.icon} boxSize={4} color={active ? "white" : textMuted} flexShrink={0} />
                                    <Text fontSize="sm" fontWeight={active ? "700" : "500"} isTruncated>
                                      {item.label}
                                    </Text>
                                  </Flex>
                                </Flex>
                              );
                            })}
                          </VStack>
                        </PopoverBody>
                      </PopoverContent>
                    </Portal>
                  </Popover>
                );
              })}
            </VStack>

            <VStack spacing={2.5} w="full">
              <Flex
                w="40px"
                h="40px"
                borderRadius="xl"
                align="center"
                justify="center"
                cursor="pointer"
                bg="rgba(124, 111, 247, 0.18)"
                color="#C4B5FD"
                _hover={{ bg: "#7C6FF7", color: "white", transform: "scale(1.05)" }}
                transition="all 0.22s cubic-bezier(0.16, 1, 0.3, 1)"
                onClick={onAiOpen}
                title="Ask Eram Pilot"
              >
                <Sparkles size={17} />
              </Flex>
              <Flex
                w="40px"
                h="40px"
                borderRadius="xl"
                align="center"
                justify="center"
                cursor="pointer"
                color="#9E97B8"
                _hover={{ bg: "rgba(255,255,255,0.08)", color: "white" }}
                transition="all 0.2s ease"
                onClick={() => navigate((userRole === 'admin' || userRole === 'super_admin') ? "/admin/setting" : "/profile")}
                title="Settings"
              >
                <SettingsIcon size={17} />
              </Flex>
              <Flex
                w="40px"
                h="40px"
                borderRadius="xl"
                align="center"
                justify="center"
                cursor="pointer"
                color="#9E97B8"
                _hover={{ bg: "rgba(239, 68, 68, 0.18)", color: "#FCA5A5" }}
                transition="all 0.2s ease"
                onClick={handleLogout}
                title="Logout"
              >
                <LogOut size={17} />
              </Flex>
            </VStack>
          </Flex>
        ) : (
          /* ── EXPANDED FULL SIDEBAR ── */
          <Flex direction="column" justify="space-between" h="100%" position="relative" zIndex={1}>

          <Box
            flex="1"
            overflowY="auto"
            px={4}
            pt={4}
            pb={3}
            position="relative"
            zIndex={1}
            css={{
              "&::-webkit-scrollbar": { display: "none" },
              msOverflowStyle: "none",
              scrollbarWidth: "none",
            }}
          >
            {/* Sidebar Header */}
            <Flex align="center" justify="space-between" mb={4}>
              <Flex align="center" gap={2} flex={1} minW={0} cursor="pointer" onClick={() => navigate(defaultDashboardPath)}>
                <Box
                  as="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSidebarCollapsed(true);
                  }}
                  color="rgba(255,255,255,0.65)"
                  _hover={{ color: "white" }}
                  display="flex"
                  alignItems="center"
                  flexShrink={0}
                  title="Collapse Sidebar"
                >
                  <ChevronsLeft size={16} />
                </Box>
                <Flex direction="column" align="center" justify="center" flex={1}>
                  <img
                    src="/Workforce.svg"
                    alt="Workforce Logo"
                    style={{ height: "84px", width: "205px", objectFit: "contain", filter: "brightness(0) invert(1)" }}
                  />
                </Flex>
              </Flex>

              <Flex
                as="button"
                w="28px"
                h="28px"
                borderRadius="lg"
                align="center"
                justify="center"
                color="rgba(255,255,255,0.65)"
                _hover={{ bg: "rgba(255,255,255,0.08)", color: "white" }}
                onClick={() => navigate((userRole === 'admin' || userRole === 'super_admin') ? "/admin/setting" : "/profile")}
                title="Settings"
              >
                <SettingsIcon size={15} />
              </Flex>
            </Flex>

            {/* Sidebar Quick Search */}
            <Flex
              align="center"
              bg="rgba(255,255,255,0.06)"
              border="1px solid rgba(255,255,255,0.10)"
              borderRadius="lg"
              px={2.5}
              h="36px"
              mb={5}
              _focusWithin={{ borderColor: "#7C6FF7", bg: "rgba(255,255,255,0.09)" }}
              transition="all 0.2s"
            >
              <SearchIcon size={14} color="rgba(255,255,255,0.5)" style={{ flexShrink: 0 }} />
              <Input
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Search"
                variant="unstyled"
                fontSize="xs"
                color="white"
                ml={2}
                _placeholder={{ color: "rgba(255,255,255,0.45)" }}
              />
              <Box
                fontSize="10px"
                fontWeight="700"
                color="rgba(255,255,255,0.45)"
                bg="rgba(255,255,255,0.08)"
                px={1.5}
                py={0.5}
                borderRadius="md"
                flexShrink={0}
              >
                ⌘K
              </Box>
            </Flex>

            {/* Collapsible Tree Navigation Groups */}
            <VStack align="stretch" spacing={2}>
              {filteredGroups.map((group) => {
                const isGroupOpen = normalizedQuery ? true : !!openGroups[group.key];
                const hasActiveChild = group.items.some(isItemActive);

                return (
                  <Box key={group.key} mb={1}>
                    {/* Group Header Pill */}
                    <Flex
                      align="center"
                      justify="space-between"
                      px={3}
                      py={2.5}
                      borderRadius="xl"
                      cursor="pointer"
                      bg={hasActiveChild ? "linear-gradient(90deg, #7C6FF7 0%, #5B52D6 100%)" : "transparent"}
                      border="1px solid"
                      borderColor={hasActiveChild ? "rgba(255,255,255,0.16)" : "transparent"}
                      boxShadow={hasActiveChild ? "0 6px 20px rgba(124, 111, 247, 0.35)" : "none"}
                      color={hasActiveChild ? "white" : "#C5C0DA"}
                      _hover={{
                        bg: hasActiveChild ? "linear-gradient(90deg, #7C6FF7 0%, #5B52D6 100%)" : "rgba(255,255,255,0.06)",
                        color: "white",
                      }}
                      transition="all 0.2s ease"
                      onClick={() => toggleGroup(group.key)}
                    >
                      <Flex align="center" gap={2.5}>
                        <Icon as={group.icon} boxSize={4} />
                        <Text fontSize="xs" fontWeight={hasActiveChild ? "700" : "600"} letterSpacing="0.2px">
                          {group.label}
                        </Text>
                      </Flex>
                      {isGroupOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </Flex>

                    {/* Tree Sub-items with Wire Connector */}
                    {isGroupOpen && (
                      <VStack
                        align="stretch"
                        spacing={1}
                        pt={1.5}
                        ml={4}
                        pl={4}
                        position="relative"
                      >
                        {(() => {
                          const activeIdx = group.items.findIndex(isItemActive);
                          return group.items.map((item, idx) => {
                            const active = isItemActive(item);
                            const isLast = idx === group.items.length - 1;
                            const isTrunkActive = activeIdx !== -1 && idx < activeIdx;
                            const isTrunkOrActive = activeIdx !== -1 && idx <= activeIdx;
                            const isBranchActive = active;
                            const wireIdle = "rgba(255,255,255,0.14)";
                            const wireActive = "#A78BFA";
                            return (
                              <Box key={item.label} position="relative">
                                {/* Top vertical segment */}
                                <Box
                                  position="absolute"
                                  left="-12px"
                                  top={idx === 0 ? "-6px" : 0}
                                  h={idx === 0 ? "16px" : "10px"}
                                  w="2px"
                                  bg={isTrunkOrActive ? wireActive : wireIdle}
                                  transition="background 0.2s ease"
                                  pointerEvents="none"
                                />
                                {/* Curved branch into submodule */}
                                <Box
                                  position="absolute"
                                  left="-12px"
                                  top="8px"
                                  w="12px"
                                  h="11px"
                                  borderLeft="2px solid"
                                  borderBottom="2px solid"
                                  borderLeftColor={isTrunkOrActive ? wireActive : wireIdle}
                                  borderBottomColor={isBranchActive ? wireActive : wireIdle}
                                  borderBottomLeftRadius="10px"
                                  transition="border-color 0.2s ease"
                                  pointerEvents="none"
                                />
                                {/* Bottom vertical continuation */}
                                {!isLast && (
                                  <Box
                                    position="absolute"
                                    left="-12px"
                                    top="10px"
                                    bottom="-4px"
                                    w="2px"
                                    bg={isTrunkActive ? wireActive : wireIdle}
                                    transition="background 0.2s ease"
                                    pointerEvents="none"
                                  />
                                )}
                                <Flex
                                  align="center"
                                  justify="space-between"
                                  px={3}
                                  py={2}
                                  borderRadius="xl"
                                  cursor="pointer"
                                  position="relative"
                                  bg={active ? "rgba(124, 111, 247, 0.18)" : "transparent"}
                                  border="1px solid"
                                  borderColor={active ? "rgba(157, 148, 248, 0.28)" : "transparent"}
                                  color={active ? "white" : "#9E97B8"}
                                  _hover={{
                                    bg: active ? "rgba(124, 111, 247, 0.22)" : "rgba(255,255,255,0.05)",
                                    color: "white",
                                    transform: "translateX(2px)",
                                  }}
                                  transition="all 0.18s ease"
                                  onClick={() => handleNavClick(item)}
                                >
                                  <Flex align="center" gap={2.5} minW={0}>
                                    <Icon as={item.icon} boxSize={3.5} color={active ? "#A78BFA" : "inherit"} flexShrink={0} />
                                    <Text fontSize="xs" fontWeight={active ? "700" : "500"} isTruncated>
                                      {item.label}
                                    </Text>
                                  </Flex>
                                  {active && (
                                    <Box w="6px" h="6px" borderRadius="full" bg="#A78BFA" boxShadow="0 0 8px rgba(167, 139, 250, 0.85)" flexShrink={0} />
                                  )}
                                </Flex>
                              </Box>
                            );
                          });
                        })()}
                      </VStack>
                    )}
                  </Box>
                );
              })}
            </VStack>
          </Box>

          {/* Bottom Dark-Violet AI Card (Reference Bottom Card) */}
          <Box p={4} position="relative" zIndex={1}>
            <Box
              p={3.5}
              borderRadius="2xl"
              bg="linear-gradient(145deg, rgba(124, 111, 247, 0.20) 0%, rgba(255, 255, 255, 0.04) 100%)"
              border="1px solid rgba(157, 148, 248, 0.22)"
              boxShadow="0 8px 24px rgba(0, 0, 0, 0.25)"
            >
              <Flex align="center" gap={2.5} mb={2}>
                <Flex
                  w="30px"
                  h="30px"
                  borderRadius="xl"
                  bg="linear-gradient(135deg, #7C6FF7 0%, #5B52D6 100%)"
                  align="center"
                  justify="center"
                  color="white"
                  flexShrink={0}
                >
                  <Brain size={15} />
                </Flex>
                <Box>
                  <Text fontSize="xs" fontWeight="800" color="white" lineHeight="1.2">
                    Eram Pilot AI
                  </Text>
                  <Text fontSize="10px" color="#A8A1C4">
                    Instant learning assistant
                  </Text>
                </Box>
              </Flex>
              <Button
                w="full"
                size="xs"
                h="30px"
                borderRadius="lg"
                bg="rgba(255,255,255,0.10)"
                color="white"
                border="1px solid rgba(255,255,255,0.14)"
                _hover={{ bg: "#7C6FF7", borderColor: "#7C6FF7" }}
                fontWeight="700"
                onClick={onAiOpen}
              >
                Ask Eram Pilot
              </Button>
            </Box>
          </Box>
        </Flex>
        )}
      </Flex>

      {/* ── MAIN CONTENT AREA ── */}
      <Flex flex="1" direction="column" h="100%" overflow="hidden" minW={0}>
        {/* Top Header */}
        <Flex
          h={{ base: "64px", md: "72px" }}
          align="center"
          justify="space-between"
          px={{ base: 3, md: 8 }}
          flexShrink={0}
          bg={sidebarBg}
          borderBottom="1px solid"
          borderColor={sidebarBorder}
          position="relative"
          gap={2}
        >
          {/* Mobile Menu Trigger + Logo */}
          <Flex align="center" gap={2} display={{ base: "flex", lg: "none" }}>
            <Flex
              as="button"
              w="38px"
              h="38px"
              borderRadius="xl"
              align="center"
              justify="center"
              bg={raisedBg}
              border="1px solid"
              borderColor={sidebarBorder}
              color={textDark}
              onClick={onMobileNavOpen}
              aria-label="Open menu"
            >
              <MenuIcon size={18} />
            </Flex>
            <img
              src="/Workforce.svg"
              alt="Workforce Logo"
              onClick={() => navigate(defaultDashboardPath)}
              style={{ height: "34px", objectFit: "contain", cursor: "pointer", filter: colorMode === 'dark' ? 'brightness(0) invert(1)' : 'none' }}
            />
          </Flex>

          {/* Centered Highlighted SKILLUP Badge */}
          <Flex
            display={{ base: "none", lg: "flex" }}
            position="absolute"
            left="50%"
            transform="translateX(-50%)"
            align="center"
            px={4}
            py={1.5}
            borderRadius="full"
            bg={
              isDark
                ? "linear-gradient(135deg, rgba(124, 111, 247, 0.22) 0%, rgba(91, 82, 214, 0.14) 100%)"
                : "linear-gradient(135deg, rgba(124, 111, 247, 0.12) 0%, rgba(91, 82, 214, 0.06) 100%)"
            }
            border="1px solid"
            borderColor={isDark ? "rgba(167, 139, 250, 0.35)" : "rgba(124, 111, 247, 0.30)"}
            boxShadow="0 4px 16px rgba(124, 111, 247, 0.16)"
            pointerEvents="none"
          >
            <Text
              fontSize="xs"
              fontWeight="900"
              letterSpacing="3px"
              textTransform="uppercase"
              bgGradient={isDark ? "linear(to-r, #C4B5FD, #A78BFA)" : "linear(to-r, #7C6FF7, #5B52D6)"}
              bgClip="text"
              lineHeight="1"
            >
              SkillUp
            </Text>
          </Flex>

          <HStack spacing={4} ml="auto">
            {/* Language Toggle */}
            <Menu placement="bottom-end" offset={[0, 8]}>
              <MenuButton
                bg={raisedBg}
                border="1px solid"
                borderColor={sidebarBorder}
                borderRadius="full"
                px={3}
                py={1.5}
                _hover={{ borderColor: "app.borderStrong" }}
                _active={{ borderColor: "app.primary" }}
                transition="all 0.2s"
              >
                <Flex align="center" gap={1.5}>
                  <Text fontSize="xs" fontWeight="700" color={textDark}>
                    {language === "ar" ? "AR" : "EN"}
                  </Text>
                  <Box color={textMuted} display="flex">
                    <ChevronDown size={13} />
                  </Box>
                </Flex>
              </MenuButton>
              <MenuList
                bg="app.surface"
                border="1px solid"
                borderColor="app.border"
                borderRadius="2xl"
                boxShadow="0 18px 40px rgba(15, 23, 42, 0.14)"
                p={1.5}
                minW="160px"
                zIndex={1500}
              >
                {[
                  { code: "en", label: "English", short: "EN" },
                  { code: "ar", label: "العربية", short: "AR" },
                ].map(({ code, label, short }) => {
                  const isActive = language === code;
                  return (
                    <MenuItem
                      key={code}
                      borderRadius="xl"
                      py={2}
                      px={3}
                      bg={isActive ? (isDark ? "rgba(124, 111, 247, 0.18)" : "rgba(124, 111, 247, 0.10)") : "transparent"}
                      _hover={{ bg: isActive ? (isDark ? "rgba(124, 111, 247, 0.24)" : "rgba(124, 111, 247, 0.14)") : raisedBg }}
                      onClick={() => {
                        if (code !== language) toggleLanguage({ target: { value: code } });
                      }}
                    >
                      <Flex align="center" justify="space-between" w="100%">
                        <Flex align="center" gap={2}>
                          <Text fontSize="xs" fontWeight={isActive ? "700" : "600"} color={isActive ? "app.primary" : textDark}>
                            {label}
                          </Text>
                          <Text fontSize="10px" fontWeight="600" color={textMuted}>
                            ({short})
                          </Text>
                        </Flex>
                        {isActive && (
                          <Box color="app.primary" display="flex">
                            <Check size={14} />
                          </Box>
                        )}
                      </Flex>
                    </MenuItem>
                  );
                })}
              </MenuList>
            </Menu>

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

            <Menu placement="bottom-end" offset={[0, 8]}>
              <MenuButton
                px={2}
                py={1.5}
                borderRadius="xl"
                transition="all 0.2s"
                _hover={{ bg: raisedBg }}
                _active={{ bg: raisedBg }}
              >
                <Flex align="center" cursor="pointer" gap={2.5}>
                  <Avatar
                    size="sm"
                    name={uName}
                    src=""
                    bg="linear-gradient(135deg, #7C6FF7 0%, #5B52D6 100%)"
                    color="white"
                    boxShadow="0 0 0 2px rgba(124, 111, 247, 0.22)"
                  />
                  <VStack align="start" spacing={0} display={{ base: "none", lg: "flex" }}>
                    <Text fontSize="xs" fontWeight="700" color={textDark} lineHeight="1.2">{uName}</Text>
                    <Text fontSize="10px" fontWeight="600" color={textMuted} textTransform="capitalize" lineHeight="1.2">{userRole.replace('_', ' ')}</Text>
                  </VStack>
                  <Box color={textMuted} display={{ base: "none", lg: "flex" }} ml={0.5}>
                    <ChevronDown size={14} />
                  </Box>
                </Flex>
              </MenuButton>
              <MenuList
                bg="app.surface"
                border="1px solid"
                borderColor="app.border"
                borderRadius="2xl"
                boxShadow="0 18px 40px rgba(15, 23, 42, 0.14)"
                p={2}
                minW="235px"
                zIndex={1500}
              >
                <Box px={3} py={2.5} borderRadius="xl" bg={raisedBg} mb={1.5}>
                  <Flex align="center" gap={2.5}>
                    <Avatar
                      size="sm"
                      name={uName}
                      bg="linear-gradient(135deg, #7C6FF7 0%, #5B52D6 100%)"
                      color="white"
                    />
                    <Box minW={0} flex={1}>
                      <Text fontSize="xs" fontWeight="800" color={textDark} noOfLines={1}>{uName}</Text>
                      {uEmail && (
                        <Text fontSize="10px" color={textMuted} noOfLines={1}>{uEmail}</Text>
                      )}
                      <Badge
                        mt={1}
                        colorScheme="purple"
                        variant="subtle"
                        borderRadius="full"
                        px={2}
                        py={0.5}
                        fontSize="9px"
                        fontWeight="700"
                        textTransform="capitalize"
                      >
                        {userRole.replace('_', ' ')}
                      </Badge>
                    </Box>
                  </Flex>
                </Box>

                <MenuItem
                  icon={<Home size={14} />}
                  borderRadius="xl"
                  py={2}
                  px={3}
                  fontSize="xs"
                  fontWeight="600"
                  color={textDark}
                  bg="transparent"
                  _hover={{ bg: raisedBg, color: "app.primary" }}
                  onClick={() => navigate(defaultDashboardPath)}
                >
                  Dashboard
                </MenuItem>
                <MenuItem
                  icon={<SettingsIcon size={14} />}
                  borderRadius="xl"
                  py={2}
                  px={3}
                  fontSize="xs"
                  fontWeight="600"
                  color={textDark}
                  bg="transparent"
                  _hover={{ bg: raisedBg, color: "app.primary" }}
                  onClick={() => navigate((userRole === 'admin' || userRole === 'super_admin') ? "/admin/setting" : "/profile")}
                >
                  Settings
                </MenuItem>

                <MenuDivider borderColor="app.border" my={1.5} />

                <MenuItem
                  icon={<LogOut size={14} />}
                  borderRadius="xl"
                  py={2}
                  px={3}
                  fontSize="xs"
                  fontWeight="700"
                  color="red.500"
                  bg="transparent"
                  _hover={{ bg: isDark ? "rgba(239, 68, 68, 0.14)" : "red.50" }}
                  onClick={handleLogout}
                >
                  Logout
                </MenuItem>
              </MenuList>
            </Menu>
          </HStack>
        </Flex>

        {/* Scrollable Children Body */}
        <Box flex="1" overflowY="auto" overflowX="hidden" p={{ base: 3, md: 8 }}>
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
            leftIcon={<Icon as={Brain} />}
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
                  <Icon as={Brain} w={6} h={6} />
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

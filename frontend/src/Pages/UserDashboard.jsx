/* eslint-disable */
import React, { useState, useEffect } from "react";
import {
  Box, Text, Flex, Heading, Button,
  Modal, ModalOverlay, ModalContent, VStack, Grid, Spinner, useDisclosure, Icon,
  Checkbox, CheckboxGroup, useToast, Progress, useColorModeValue, useColorMode
} from "@chakra-ui/react";
import {
  FaBrain, FaPlay, FaLayerGroup
} from "react-icons/fa";
import { BookOpen, CheckCircle2, TrendingDown, TrendingUp, Clock, Award, Play, ArrowRight, Layers } from "lucide-react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import CourseComponent from "../components/UserComponents/CourseComponent";
import HeroBannerGSAP from "../components/UserComponents/HeroBannerGSAP";
import LiveSessionsWidget from "../components/UserComponents/LiveSessionsWidget";
import LnaMonthlyModal from "../components/UserComponents/LnaMonthlyModal";

/* ═══════════════════════════════════════════════
   DYNAMIC PASTEL PALETTE — Light/Dark Mode Safe
═══════════════════════════════════════════════ */
const getStatusBadge = (status, isOverdue) => {
  if (isOverdue)              return { label: "Overdue",     lightBg: "#E53E3E", darkBg: "#E53E3E" };
  if (status === "Completed") return { label: "Completed",   lightBg: "#38A169", darkBg: "#38A169" };
  if (status === "In Progress") return { label: "In Progress", lightBg: "#D69E2E", darkBg: "#D69E2E" };
  return                             { label: "Not Started", lightBg: "#718096", darkBg: "#718096" };
};

const UserDashboard = () => {
  const [lastActive, setLastActive]         = useState(null);
  const [enrollments, setEnrollments]       = useState([]);
  const [isLoading, setIsLoading]           = useState(false);
  const navigate = useNavigate();
  const { isOpen, onOpen, onClose }         = useDisclosure();
  const [selectedBundle, setSelectedBundle] = useState(null);
  const { isOpen: isLnaOpen, onOpen: onLnaOpen, onClose: onLnaClose } = useDisclosure();
  const [lnaStruggles, setLnaStruggles]     = useState([]);
  const [isSubmittingLna, setIsSubmittingLna] = useState(false);
  const [lnaAnalysis, setLnaAnalysis] = useState(null);
  const [showMonthlyLna, setShowMonthlyLna] = useState(false);
  const toast = useToast();

  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";

  const textDark = useColorModeValue("#0a2628", "var(--text-main, #EDE9FF)");
  const textMuted = useColorModeValue("#7a9c9f", "var(--text-muted, #9B98BC)");
  const cardBg = useColorModeValue("white", "var(--bg-surface, #161428)");
  const borderColor = useColorModeValue("#eef2f0", "var(--border-soft, rgba(255, 255, 255, 0.08))");
  const iconBg = useColorModeValue("rgba(0,0,0,0.05)", "rgba(255,255,255,0.05)");
  const btnColor = useColorModeValue("white", "var(--bg-page, #0D0B1A)");

  const PALETTE = [
    { bg: useColorModeValue("#c3f0c8", "#2a3d1b"), text: useColorModeValue("#0a2628", "#c3f0c8") }, // Mint
    { bg: useColorModeValue("#ffb99c", "#4a2410"), text: useColorModeValue("#0a2628", "#ffb99c") }, // Orange
    { bg: useColorModeValue("#dfc4fd", "#2c1c4d"), text: useColorModeValue("#0a2628", "#dfc4fd") }, // Lilac
    { bg: useColorModeValue("#b4daff", "#18324f"), text: useColorModeValue("#0a2628", "#b4daff") }, // Sky Blue
    { bg: useColorModeValue("#ffeb8d", "#4d410d"), text: useColorModeValue("#0a2628", "#ffeb8d") }, // Yellow
  ];

  useEffect(() => {
    fetchLastActive();
    fetchMyEnrollments();
    fetchLnaAnalysis();
    const u = JSON.parse(localStorage.getItem("user"))?.user;
    const role = u?.role || JSON.parse(localStorage.getItem("user"))?.role;
    if (u && u.hasCompletedLna === false && role === 'employee') onLnaOpen();
  }, []);

  const fetchLnaAnalysis = async () => {
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      if (!token) return;
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/lna/my-analysis`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLnaAnalysis(res.data);
      
      const role = JSON.parse(localStorage.getItem("user"))?.user?.role || JSON.parse(localStorage.getItem("user"))?.role;
      if (res.data.needsMonthlySurvey && role === 'employee') {
        setShowMonthlyLna(true);
      } else {
        setShowMonthlyLna(false);
      }
    } catch (err) {
      console.error("Failed to fetch LNA analysis", err);
    }
  };

  const handleLnaSubmit = async () => {
    if (!lnaStruggles.length) { toast({ title: "Please select at least one area", status: "warning" }); return; }
    setIsSubmittingLna(true);
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      await axios.post(`${process.env.REACT_APP_API_URL}/api/auth/lna-survey`,
        { struggles: lnaStruggles },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const s = JSON.parse(localStorage.getItem("user"));
      if (s?.user) { s.user.hasCompletedLna = true; localStorage.setItem("user", JSON.stringify(s)); }
      toast({ title: "Survey completed!", description: "We'll personalise your training.", status: "success" });
      onLnaClose();
    } catch { toast({ title: "Error submitting survey", status: "error" }); }
    finally { setIsSubmittingLna(false); }
  };

  const fetchMyEnrollments = async () => {
    setIsLoading(true);
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      if (!token) return;
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/enrollments/my-courses`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEnrollments(res.data);
    } catch (err) { console.error(err); }
    finally { setIsLoading(false); }
  };

  const fetchLastActive = async () => {
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      if (!token) return;
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/enrollments/last-active`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setLastActive(res.data);
    } catch (err) { console.error(err); }
  };

  const userData = JSON.parse(localStorage.getItem("user"))?.user;

  const buildGrouped = () => {
    const grouped = [], bMap = {};
    enrollments.filter(i => i.courseId).forEach(item => {
      if (item.bundleId?._id) {
        if (!bMap[item.bundleId._id]) {
          bMap[item.bundleId._id] = { isBundle: true, bundleObj: item.bundleId, courses: [], overallProgress: 0, totalCourses: 0, completedCourses: 0, isOverdue: false, dueDate: item.dueDate };
          grouped.push(bMap[item.bundleId._id]);
        }
        const g = bMap[item.bundleId._id];
        g.courses.push(item); g.totalCourses++;
        if (item.status === "Completed") g.completedCourses++;
        if (item.dueDate && new Date() > new Date(item.dueDate) && item.status !== "Completed") g.isOverdue = true;
        g.overallProgress = Math.round(g.courses.reduce((a, c) => a + (c.progress || 0), 0) / g.totalCourses);
      } else {
        grouped.push({ isBundle: false, item });
      }
    });
    return grouped;
  };

  // KPIs
  const totalCourses = enrollments.length;
  const completedCourses = enrollments.filter(e => e.status === "Completed").length;
  const inProgress = totalCourses - completedCourses;
  const completionRate = totalCourses > 0 ? Math.round((completedCourses / totalCourses) * 100) : 0;

  const KPICard = ({ accent, glowColor, iconBgColor, iconColor, icon: IconComp, title, value, subtext, ringPercent }) => {
    const r = 20;
    const circ = 2 * Math.PI * r;
    const offset = circ - ((ringPercent || 0) / 100) * circ;

    return (
      <Box
        bg={cardBg}
        p={5}
        borderRadius="2xl"
        border="1px solid"
        borderColor={borderColor}
        position="relative"
        overflow="hidden"
        boxShadow="0 4px 20px rgba(15, 23, 42, 0.04)"
        _hover={{ transform: "translateY(-3px)", boxShadow: "0 14px 30px rgba(15, 23, 42, 0.08)", borderColor: accent }}
        transition="all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
        fontFamily="'Outfit', sans-serif"
      >
        {/* Soft radial corner glow */}
        <Box
          position="absolute"
          top="-30px"
          right="-30px"
          w="110px"
          h="110px"
          borderRadius="full"
          bg={glowColor}
          filter="blur(22px)"
          opacity={0.45}
          pointerEvents="none"
        />

        {/* Subtle background watermark icon */}
        <Box
          position="absolute"
          bottom="-10px"
          right="10px"
          opacity={0.045}
          color={accent}
          pointerEvents="none"
        >
          <IconComp size={72} />
        </Box>

        <Flex justify="space-between" align="center" position="relative" zIndex={1}>
          <Box>
            <Flex align="center" gap={2} mb={2.5}>
              <Box w="8px" h="8px" borderRadius="full" bg={accent} />
              <Text fontSize="11px" fontWeight="700" color={textMuted} textTransform="uppercase" letterSpacing="0.7px">
                {title}
              </Text>
            </Flex>
            <Heading
              size="xl"
              fontFamily="'Outfit', sans-serif"
              fontWeight="800"
              color={textDark}
              letterSpacing="-0.8px"
              lineHeight="1"
              mb={1.5}
            >
              {value}
            </Heading>
            <Text fontSize="xs" fontWeight="600" color={textMuted}>
              {subtext}
            </Text>
          </Box>

          {typeof ringPercent === "number" ? (
            <Box position="relative" w="52px" h="52px" flexShrink={0}>
              <svg width="52" height="52" viewBox="0 0 52 52" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="26" cy="26" r={r} fill="none" stroke={isDark ? "rgba(255,255,255,0.08)" : "#EEF2F6"} strokeWidth="5" />
                <circle
                  cx="26"
                  cy="26"
                  r={r}
                  fill="none"
                  stroke={accent}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={offset}
                  style={{ transition: "stroke-dashoffset 0.6s ease" }}
                />
              </svg>
              <Flex position="absolute" inset={0} align="center" justify="center" color={iconColor}>
                <IconComp size={16} />
              </Flex>
            </Box>
          ) : (
            <Flex
              w="46px"
              h="46px"
              borderRadius="2xl"
              bg={iconBgColor}
              color={iconColor}
              align="center"
              justify="center"
              flexShrink={0}
              border="1px solid"
              borderColor={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.03)"}
            >
              <IconComp size={20} />
            </Flex>
          )}
        </Flex>
      </Box>
    );
  };

  const allGroups = buildGrouped();
  const activeTasks = allGroups.filter(g => g.isBundle ? g.overallProgress < 100 : g.item.status !== "Completed");
  const completedTasks = allGroups.filter(g => g.isBundle ? g.overallProgress === 100 : g.item.status === "Completed");

  return (
    <Box id="dashboard-top" fontFamily="'Outfit', sans-serif" pb={16}>
      {/* Hero Banner */}
      <Box mb={8}>
        <HeroBannerGSAP userData={userData} />
      </Box>

      <Flex justify="space-between" align="end" mb={6}>
        <Box>
          <Heading size="lg" fontFamily="'Outfit', sans-serif" color={textDark} fontWeight="800" letterSpacing="-0.5px">Welcome {userData?.fullName?.split(" ")[0]}!</Heading>
          <Text fontSize="sm" color={textMuted} fontWeight="500" mt={1}>Here is your learning summary.</Text>
        </Box>
      </Flex>

      {/* Personal KPIs */}
      <Grid templateColumns={{ base: "1fr", md: "repeat(2, 1fr)", xl: "repeat(4, 1fr)" }} gap={5} mb={8}>
        <KPICard accent="#7C6FF7" glowColor="#7C6FF7" iconBgColor="rgba(124, 111, 247, 0.14)" iconColor="#7C6FF7" icon={BookOpen} title="Total Enrolled" value={totalCourses} subtext="Courses on your roster" />
        <KPICard accent="#F59E0B" glowColor="#F59E0B" iconBgColor="rgba(245, 158, 11, 0.14)" iconColor="#F59E0B" icon={Clock} title="In Progress" value={inProgress} subtext="Active modules" />
        <KPICard accent="#10B981" glowColor="#10B981" iconBgColor="rgba(16, 185, 129, 0.14)" iconColor="#10B981" icon={CheckCircle2} title="Completed" value={completedCourses} subtext="Finished courses" />
        <KPICard accent="#3B82F6" glowColor="#3B82F6" iconBgColor="rgba(59, 130, 246, 0.14)" iconColor="#3B82F6" icon={Award} title="Completion Rate" value={completionRate + "%"} subtext="Overall progress" ringPercent={completionRate} />
      </Grid>

      {/* Continue Learning Spotlight Card */}
      {lastActive?.courseId && (
        <Box
          mb={8}
          bg="linear-gradient(135deg, #1A1438 0%, #2D2266 55%, #3B2D82 100%)"
          p={{ base: 5, md: 6 }}
          borderRadius="2xl"
          color="white"
          boxShadow="0 16px 36px rgba(45, 34, 102, 0.25)"
          position="relative"
          overflow="hidden"
        >
          <Box
            position="absolute"
            top="-40px"
            right="-20px"
            w="200px"
            h="200px"
            borderRadius="full"
            bg="radial-gradient(circle, rgba(167,139,250,0.28) 0%, transparent 70%)"
            pointerEvents="none"
          />
          <Flex position="relative" zIndex={1} direction={{ base: "column", md: "row" }} justify="space-between" align={{ base: "flex-start", md: "center" }} gap={5}>
            <Flex align="center" gap={4} flex={1} minW={0}>
              <Flex
                w="58px"
                h="58px"
                borderRadius="2xl"
                bg="rgba(255,255,255,0.12)"
                border="1px solid rgba(255,255,255,0.22)"
                backdropFilter="blur(8px)"
                color="white"
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Play size={22} fill="white" />
              </Flex>
              <Box minW={0}>
                <Flex align="center" gap={2} mb={1}>
                  <Box w={2} h={2} bg="#34D399" borderRadius="full" boxShadow="0 0 0 4px rgba(52,211,153,0.22)" />
                  <Text fontSize="10px" fontWeight="800" color="#C4B5FD" letterSpacing="0.9px" textTransform="uppercase">
                    Continue Where You Left Off
                  </Text>
                </Flex>
                <Heading size="md" fontFamily="'Outfit', sans-serif" fontWeight="800" color="white" letterSpacing="-0.3px" noOfLines={1}>
                  {lastActive.courseId.title}
                </Heading>
                <Text fontSize="xs" color="rgba(226,232,240,0.75)" fontWeight="600" mt={0.5}>
                  Category: {lastActive.courseId.category || "General"}
                </Text>
              </Box>
            </Flex>

            <Flex direction={{ base: "column", sm: "row" }} gap={5} align={{ base: "stretch", sm: "center" }} w={{ base: "full", md: "auto" }}>
              <Box w={{ base: "full", sm: "200px" }}>
                <Flex justify="space-between" fontSize="xs" fontWeight="700" mb={1.5}>
                  <Text color="rgba(226,232,240,0.75)">Course Progress</Text>
                  <Text color="#34D399">{lastActive.progress || 0}%</Text>
                </Flex>
                <Progress value={lastActive.progress || 0} size="xs" colorScheme="green" bg="rgba(255,255,255,0.14)" borderRadius="full" />
              </Box>
              <Button
                bg="white"
                color="#1A1438"
                h="42px"
                px={6}
                borderRadius="xl"
                fontWeight="800"
                fontSize="sm"
                rightIcon={<ArrowRight size={15} />}
                _hover={{ bg: "#EDE9FE", transform: "translateY(-1px)" }}
                onClick={() => navigate(`/course/${lastActive.courseId._id}`)}
                flexShrink={0}
              >
                Resume Course
              </Button>
            </Flex>
          </Flex>
        </Box>
      )}

      {/* Assigned Tasks & Targets */}
      <Box mb={10} id="my-courses">
        <Flex align="center" justify="space-between" mb={5}>
          <Box>
            <Heading size="md" fontFamily="'Outfit', sans-serif" fontWeight="800" color={textDark} letterSpacing="-0.3px">
              Assigned Tasks & Targets
            </Heading>
            <Text fontSize="xs" color={textMuted} mt={0.5}>
              Active courses and learning bundles assigned to your profile.
            </Text>
          </Box>
          <Button size="sm" variant="ghost" color="purple.500" fontWeight="700" fontSize="xs" rightIcon={<ArrowRight size={13} />}>
            View All
          </Button>
        </Flex>

        {isLoading ? (
          <Flex justify="center" py={10}><Spinner size="lg" color={textDark} thickness="3px" /></Flex>
        ) : enrollments.filter(i => i.courseId).length === 0 ? (
          <Box bg={cardBg} border="1px solid" borderColor={borderColor} borderRadius="2xl" p={10} textAlign="center">
            <Flex justify="center" mb={3}>
              <Box p={3.5} borderRadius="2xl" bg="app.primaryTint" color="app.primary">
                <BookOpen size={28} />
              </Box>
            </Flex>
            <Text color={textMuted} fontSize="sm" fontWeight="600">No courses currently assigned.</Text>
          </Box>
        ) : (
          <Grid templateColumns={{ base: "1fr", md: "repeat(2, 1fr)", xl: "repeat(3, 1fr)" }} gap={6}>
            {activeTasks.map((group, idx) => {
              const accentColors = ["#7C6FF7", "#10B981", "#F59E0B", "#3B82F6", "#EC4899"];
              const accentColor = accentColors[idx % accentColors.length];
              
              if (group.isBundle) {
                const { bundleObj, overallProgress, totalCourses, completedCourses, isOverdue } = group;
                const stBadge = getStatusBadge(overallProgress === 100 ? "Completed" : overallProgress > 0 ? "In Progress" : "Not Started", isOverdue);
                return (
                  <Box key={idx} position="relative" pb="6px">
                    {/* Stacked deck shadow layer */}
                    <Box
                      position="absolute"
                      bottom="0"
                      left="12px"
                      right="12px"
                      h="20px"
                      borderRadius="2xl"
                      bg={isDark ? "rgba(124,111,247,0.18)" : "#EDE9FE"}
                      border="1px solid"
                      borderColor={borderColor}
                    />
                    <Flex
                      position="relative"
                      direction="column"
                      justify="space-between"
                      h="full"
                      bg={cardBg}
                      border="1px solid"
                      borderColor={borderColor}
                      borderRadius="2xl"
                      overflow="hidden"
                      boxShadow="0 4px 20px rgba(15, 23, 42, 0.05)"
                      transition="all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
                      _hover={{ transform: "translateY(-4px)", boxShadow: "0 16px 32px rgba(107, 92, 231, 0.14)", borderColor: accentColor }}
                    >
                      <Box bg={isDark ? "rgba(124,111,247,0.14)" : "#F5F3FF"} px={5} py={3} borderBottom="1px solid" borderColor={borderColor}>
                        <Flex justify="space-between" align="center">
                          <Flex align="center" gap={2}>
                            <Flex w="24px" h="24px" borderRadius="lg" bg="purple.500" color="white" align="center" justify="center">
                              <Layers size={13} />
                            </Flex>
                            <Text fontSize="11px" fontWeight="800" color="purple.500" textTransform="uppercase" letterSpacing="0.5px">
                              Learning Bundle
                            </Text>
                          </Flex>
                          <Box bg={isDark ? stBadge.darkBg : stBadge.lightBg} px={2.5} py={0.5} borderRadius="full">
                            <Text fontSize="10px" fontWeight="700" color="white">{stBadge.label}</Text>
                          </Box>
                        </Flex>
                      </Box>

                      <Flex p={5} flex={1} direction="column" justify="space-between">
                        <Box mb={5}>
                          <Heading size="sm" fontFamily="'Outfit', sans-serif" fontWeight="800" color={textDark} mb={2} lineHeight="1.4" noOfLines={2}>
                            {bundleObj.title || "Corporate Bundle"}
                          </Heading>
                          <Text fontSize="xs" color={textMuted} fontWeight="600">
                            {completedCourses} of {totalCourses} courses completed
                          </Text>
                        </Box>

                        <Box>
                          <Flex justify="space-between" fontSize="xs" fontWeight="700" color={textMuted} mb={1.5}>
                            <Text>Bundle Progress</Text>
                            <Text color="purple.500">{overallProgress}%</Text>
                          </Flex>
                          <Progress value={overallProgress} size="xs" bg={iconBg} colorScheme="purple" borderRadius="full" mb={4} />
                          <Button 
                            w="full"
                            size="sm"
                            h="38px"
                            variant="crmPrimary"
                            borderRadius="xl"
                            fontWeight="700"
                            rightIcon={<ArrowRight size={14} />}
                            onClick={() => { setSelectedBundle(group); onOpen(); }}
                          >
                            Open Bundle
                          </Button>
                        </Box>
                      </Flex>
                    </Flex>
                  </Box>
                );
              } else {
                const { item } = group;
                const isOverdue = item.dueDate && new Date() > new Date(item.dueDate) && item.status !== "Completed";
                const stBadge = getStatusBadge(item.status, isOverdue);
                const courseObj = item.courseId || {};
                const initials = (courseObj.title || "CO").slice(0, 2).toUpperCase();
                return (
                  <Flex
                    key={idx}
                    direction="column"
                    justify="space-between"
                    bg={cardBg}
                    border="1px solid"
                    borderColor={borderColor}
                    borderRadius="2xl"
                    p={5}
                    position="relative"
                    overflow="hidden"
                    boxShadow="0 4px 20px rgba(15, 23, 42, 0.04)"
                    transition="all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
                    _hover={{ transform: "translateY(-4px)", boxShadow: "0 16px 32px rgba(15, 23, 42, 0.08)", borderColor: accentColor }}
                  >
                    <Box>
                      <Flex justify="space-between" align="flex-start" mb={4}>
                        <Flex align="center" gap={3}>
                          <Flex
                            w="42px"
                            h="42px"
                            borderRadius="xl"
                            bg={`${accentColor}1A`}
                            color={accentColor}
                            fontWeight="800"
                            fontSize="sm"
                            align="center"
                            justify="center"
                            border="1px solid"
                            borderColor={`${accentColor}33`}
                            flexShrink={0}
                          >
                            {initials}
                          </Flex>
                          <Box>
                            <Text fontSize="10px" fontWeight="800" color={textMuted} textTransform="uppercase" letterSpacing="0.6px">
                              {courseObj.category || "General"}
                            </Text>
                            {item.dueDate ? (
                              <Text fontSize="11px" fontWeight="600" color={isOverdue ? "red.500" : textMuted}>
                                Due {new Date(item.dueDate).toLocaleDateString()}
                              </Text>
                            ) : (
                              <Text fontSize="11px" fontWeight="600" color={textMuted}>Self-paced</Text>
                            )}
                          </Box>
                        </Flex>

                        <Box bg={`${stBadge.lightBg}20`} border="1px solid" borderColor={`${stBadge.lightBg}55`} px={2.5} py={0.5} borderRadius="full">
                          <Text fontSize="10px" fontWeight="800" color={stBadge.lightBg}>{stBadge.label}</Text>
                        </Box>
                      </Flex>

                      <Heading size="sm" fontFamily="'Outfit', sans-serif" fontWeight="800" color={textDark} mb={4} lineHeight="1.4" noOfLines={2}>
                        {courseObj.title || "Untitled Course"}
                      </Heading>
                    </Box>

                    <Box pt={3} borderTop="1px solid" borderColor={borderColor}>
                      <Flex justify="space-between" align="center" mb={2}>
                        <Text fontSize="11px" fontWeight="700" color={textMuted}>Completion</Text>
                        <Text fontSize="xs" fontWeight="800" color={accentColor}>{item.progress || 0}%</Text>
                      </Flex>
                      <Progress value={item.progress || 0} size="xs" bg={iconBg} colorScheme="purple" borderRadius="full" mb={4} />
                      <Button 
                        w="full"
                        size="sm"
                        h="38px"
                        variant={item.status === "Completed" ? "outline" : "crmPrimary"}
                        colorScheme="purple"
                        borderRadius="xl"
                        fontWeight="700"
                        rightIcon={<ArrowRight size={14} />}
                        onClick={() => navigate(`/course/${courseObj._id || item.courseId}`)}
                      >
                        {item.status === "Completed" ? "Review Course" : (item.progress > 0 ? "Continue Course" : "Start Course")}
                      </Button>
                    </Box>
                  </Flex>
                );
              }
            })}
          </Grid>
        )}
      </Box>

      {/* Completed Courses & Certificates */}
      {completedTasks.length > 0 && (
        <Box mb={8} id="completed-courses">
          <Flex align="center" justify="space-between" mb={5}>
            <Heading size="md" fontWeight="900" color={textDark} letterSpacing="-0.5px">
              Completed Courses & Certificates
            </Heading>
          </Flex>
          <Grid templateColumns={{ base: "1fr", md: "repeat(2,1fr)", lg: "repeat(3,1fr)" }} gap={5}>
            {completedTasks.map((group, idx) => {
              if (group.isBundle) {
                const { bundleObj, totalCourses } = group;
                return (
                  <Box
                    key={`comp-b-${idx}`}
                    bg={cardBg}
                    p={5}
                    borderRadius="2xl"
                    border="1px solid"
                    borderColor={isDark ? "rgba(16,185,129,0.28)" : "#A7F3D0"}
                    position="relative"
                    overflow="hidden"
                    boxShadow="0 4px 20px rgba(16, 185, 129, 0.06)"
                    transition="all 0.25s"
                    _hover={{ transform: "translateY(-4px)", boxShadow: "0 14px 28px rgba(16, 185, 129, 0.14)" }}
                  >
                    <Box position="absolute" top="-25px" right="-25px" w="90px" h="90px" borderRadius="full" bg="rgba(16,185,129,0.12)" />
                    <Flex justify="space-between" align="center" mb={4} position="relative">
                      <Flex align="center" gap={1.5} bg={iconBg} px={2.5} py={1} borderRadius="lg">
                        <Icon as={FaLayerGroup} color="emerald.500" />
                        <Text fontSize="11px" fontWeight="700" color={textDark}>Bundle</Text>
                      </Flex>
                      <Flex align="center" gap={1} bg="rgba(16,185,129,0.14)" color="#10B981" px={2.5} py={1} borderRadius="full" fontSize="10px" fontWeight="800">
                        <CheckCircle2 size={12} />
                        <span>Certified</span>
                      </Flex>
                    </Flex>
                    <Heading size="sm" fontWeight="800" color={textDark} mb={1.5} lineHeight="1.4" noOfLines={2}>
                      {bundleObj.title || "Corporate Bundle"}
                    </Heading>
                    <Text fontSize="xs" fontWeight="600" color={textMuted} mb={5}>{totalCourses} courses finished</Text>
                    <Button 
                      w="full" size="sm" h="38px" variant="outline" colorScheme="green" borderRadius="xl" fontWeight="700"
                      leftIcon={<Award size={14} />}
                      onClick={() => { setSelectedBundle(group); onOpen(); }}
                    >
                      View Certificates
                    </Button>
                  </Box>
                );
              } else {
                const { item } = group;
                const courseObj = item.courseId || {};
                return (
                  <Box
                    key={`comp-c-${idx}`}
                    bg={cardBg}
                    p={5}
                    borderRadius="2xl"
                    border="1px solid"
                    borderColor={isDark ? "rgba(16,185,129,0.28)" : "#A7F3D0"}
                    position="relative"
                    overflow="hidden"
                    boxShadow="0 4px 20px rgba(16, 185, 129, 0.06)"
                    transition="all 0.25s"
                    _hover={{ transform: "translateY(-4px)", boxShadow: "0 14px 28px rgba(16, 185, 129, 0.14)" }}
                  >
                    <Box position="absolute" top="-25px" right="-25px" w="90px" h="90px" borderRadius="full" bg="rgba(16,185,129,0.12)" />
                    <Flex justify="space-between" align="center" mb={4} position="relative">
                      <Box bg={iconBg} px={2.5} py={1} borderRadius="lg">
                        <Text fontSize="11px" fontWeight="700" color={textDark}>{courseObj.category || "General"}</Text>
                      </Box>
                      <Flex align="center" gap={1} bg="rgba(16,185,129,0.14)" color="#10B981" px={2.5} py={1} borderRadius="full" fontSize="10px" fontWeight="800">
                        <CheckCircle2 size={12} />
                        <span>Completed</span>
                      </Flex>
                    </Flex>
                    <Heading size="sm" fontWeight="800" color={textDark} mb={1.5} lineHeight="1.4" noOfLines={2}>
                      {courseObj.title || "Untitled Course"}
                    </Heading>
                    <Text fontSize="xs" fontWeight="600" color={textMuted} mb={5}>Certificate Ready</Text>
                    <Button 
                      w="full" size="sm" h="38px" variant="outline" colorScheme="green" borderRadius="xl" fontWeight="700"
                      leftIcon={<Award size={14} />}
                      onClick={() => {
                        const token = JSON.parse(localStorage.getItem("user"))?.token || "";
                        window.open(`${process.env.REACT_APP_API_URL}/api/certificates/${item._id}?token=${token}`, '_blank');
                      }}
                    >
                      View Certificate
                    </Button>
                  </Box>
                );
              }
            })}
          </Grid>
        </Box>
      )}

      {/* MY LEARNING NEEDS SECTION */}
      {lnaAnalysis && lnaAnalysis.lnaScores && lnaAnalysis.lnaScores.some(s => s.score > 60) && (
        <Box mt={10} mb={6}>
          <Flex align="center" gap={3} mb={6}>
            <Box p={3} bg="app.primaryTint" borderRadius="2xl" color="app.primary">
              <FaBrain size={24} />
            </Box>
            <Box>
              <Heading size="lg" fontWeight="900" color={textDark}>My Learning Needs</Heading>
              <Text fontSize="sm" color={textMuted} fontWeight="600">Based on your recent performance, surveys, and time-in-course</Text>
            </Box>
          </Flex>

          <Grid templateColumns={{ base: "1fr", md: "repeat(2, 1fr)" }} gap={6}>
            {lnaAnalysis.lnaScores.filter(s => s.score > 60).sort((a,b) => b.score - a.score).map((scoreObj, idx) => {
              let improvementLabel = null;
              if (scoreObj.history && scoreObj.history.length > 1) {
                  const lastScore = scoreObj.history[scoreObj.history.length - 2].score;
                  const currentScore = scoreObj.score;
                  const diff = lastScore - currentScore; // if diff > 0, difficulty dropped (improved!)
                  if (diff > 0) improvementLabel = (
                    <Flex align="center" gap={1} fontSize="xs" fontWeight="800" color="green.500" bg="green.50" px={2} py={1} borderRadius="md">
                      <TrendingDown size={13} />
                      <span>-{diff} (Improving)</span>
                    </Flex>
                  );
                  else if (diff < 0) improvementLabel = (
                    <Flex align="center" gap={1} fontSize="xs" fontWeight="800" color="red.500" bg="red.50" px={2} py={1} borderRadius="md">
                      <TrendingUp size={13} />
                      <span>+{Math.abs(diff)} (Worsening)</span>
                    </Flex>
                  );
              }

              return (
              <Box key={idx} p={5} bg={cardBg} borderRadius="3xl" boxShadow="sm" border="1px solid" borderColor={iconBg}>
                <Flex justify="space-between" align="center" mb={3}>
                  <Heading size="md" fontWeight="800" color={textDark}>{scoreObj.category}</Heading>
                  <Flex gap={2} align="center">
                    {improvementLabel}
                    <Text fontSize="xs" fontWeight="800" color="red.500" bg="red.50" px={3} py={1} borderRadius="full">Difficulty: {scoreObj.score}/100</Text>
                  </Flex>
                </Flex>
                <Progress value={scoreObj.score} colorScheme="red" size="xs" borderRadius="full" mb={2} />
                
                {scoreObj.breakdown && (
                  <Flex gap={2} mb={4} fontSize="10px" fontWeight="700" color={textMuted} wrap="wrap">
                    <Text>Score Breakdown:</Text>
                    <Text color="purple.500">Feedback: {scoreObj.breakdown.surveyPercent}%</Text>
                    <Text>|</Text>
                    <Text color="blue.500">Watch Time: {scoreObj.breakdown.timePercent}%</Text>
                    <Text>|</Text>
                    <Text color="orange.500">Check-ins: {scoreObj.breakdown.quizPercent}%</Text>
                  </Flex>
                )}

                {lnaAnalysis.suggestedCourses && lnaAnalysis.suggestedCourses.filter(c => c.category === scoreObj.category).length > 0 ? (
                  <Box mt={4}>
                    <Text fontSize="xs" fontWeight="700" color={textMuted} mb={2} textTransform="uppercase">Recommended Gap-Filler Courses:</Text>
                    {lnaAnalysis.suggestedCourses.filter(c => c.category === scoreObj.category).map(course => (
                      <Flex key={course._id} align="center" justify="space-between" p={3} bg={iconBg} borderRadius="xl" mb={2}>
                        <Box>
                          <Text fontSize="sm" fontWeight="700" color={textDark} noOfLines={1}>{course.title}</Text>
                          <Text fontSize="10px" fontWeight="600" color={textMuted}>{course.level} Level</Text>
                        </Box>
                        <Button size="xs" colorScheme="purple" borderRadius="full" onClick={() => navigate(`/course/${course._id}`)}>Start</Button>
                      </Flex>
                    ))}
                  </Box>
                ) : (
                  <Text fontSize="xs" fontStyle="italic" color={textMuted}>No additional courses available in this category yet.</Text>
                )}
              </Box>
            )})}
          </Grid>
        </Box>
      )}

      <CourseComponent />
      <Box mt={8} id="live-sessions">
        <LiveSessionsWidget />
      </Box>

      {/* LNA Survey Modal */}
      <Modal isOpen={isLnaOpen} onClose={() => {}} isCentered closeOnOverlayClick={false}>
        <ModalOverlay backdropFilter="blur(4px)" bg="rgba(10,38,40,0.4)" />
        <ModalContent borderRadius="3xl" overflow="hidden" p={6} bg={cardBg} boxShadow="0 24px 60px rgba(0,0,0,0.1)">
          <Flex align="center" gap={3} mb={6}>
            <Box p={3} bg={PALETTE[1].bg} borderRadius="2xl" color={textDark}>
              <FaBrain size={24} />
            </Box>
            <Box>
              <Heading size="md" fontWeight="900" color={textDark}>Welcome to SkillUp!</Heading>
              <Text fontSize="sm" color={textMuted} fontWeight="600">Personalise your training.</Text>
            </Box>
          </Flex>
          <Text fontWeight="800" fontSize="sm" color={textDark} mb={4}>Which areas do you want to improve?</Text>
          <CheckboxGroup colorScheme="teal" onChange={setLnaStruggles} value={lnaStruggles}>
            <VStack align="stretch" spacing={3} mb={6}>
              {["Conversational & Soft Skills", "Technical Implementation", "Leadership & Management", "Compliance & Ethics"].map((label, idx) => (
                <Box key={idx} bg={isDark ? "var(--bg-raised, #1E1B35)" : "#f4fbf9"} p={4} borderRadius="2xl">
                  <Checkbox value={label} fontWeight="700" color={textDark}>{label}</Checkbox>
                </Box>
              ))}
            </VStack>
          </CheckboxGroup>
          <Button
            w="full" h="50px" bg={textDark} color={btnColor} borderRadius="full" fontWeight="800"
            onClick={handleLnaSubmit} isLoading={isSubmittingLna} _hover={{ opacity: 0.9 }}
          >
            Continue to Dashboard →
          </Button>
        </ModalContent>
      </Modal>

      <LnaMonthlyModal 
        isOpen={showMonthlyLna} 
        onClose={() => setShowMonthlyLna(false)} 
        onComplete={() => fetchLnaAnalysis()} 
      />
    </Box>
  );
};

export default UserDashboard;

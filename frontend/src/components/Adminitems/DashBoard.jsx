/* eslint-disable */
import { Box, Flex, Grid, Icon, Text, Spinner, Heading, Select, Button, Avatar, VStack, HStack, useColorModeValue } from "@chakra-ui/react";
import React, { useEffect, useState, useRef } from "react";
import { Bar, Doughnut } from "react-chartjs-2";
import "chart.js/auto";

import { BiMale } from "react-icons/bi";
import { FaGraduationCap } from "react-icons/fa";
import { FiCheckCircle, FiDownload } from "react-icons/fi";
import { Star, TrendingUp, Brain, Users, BookOpen, Clock, CheckCircle2, Award } from "lucide-react";
import { DatePicker, Select as AntSelect } from "antd";
import dayjs from "dayjs";
import { useDispatch } from "react-redux";
import { getStats } from "../../Redux/AdminReducer/action";
import axios from "axios";

const DashBoard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [engagementData, setEngagementData] = useState(null);
  const [engagementPeriod, setEngagementPeriod] = useState("month"); // day, week, month, year
  const [lnaTelemetry, setLnaTelemetry] = useState(null);
  
  const [reportStartDate, setReportStartDate] = useState("");
  const [reportEndDate, setReportEndDate] = useState("");
  
  const dispatch = useDispatch();

  const cardBg = "app.surface";
  const cardBorder = "app.border";
  const headingColor = "app.text";
  const textColor = "app.textMuted";
  const iconBg = useColorModeValue("gray.100", "rgba(255, 255, 255, 0.05)");
  const iconColor = useColorModeValue("gray.600", "gray.300");
  const selectBg = useColorModeValue("gray.50", "rgba(15, 23, 42, 0.5)");
  const infoBg = useColorModeValue("purple.50", "rgba(107, 70, 193, 0.15)");
  const infoBorder = useColorModeValue("purple.100", "rgba(107, 70, 193, 0.25)");
  const infoText = useColorModeValue("purple.800", "purple.200");
  const topStudentBgValue = useColorModeValue(null, "rgba(255, 255, 255, 0.03)");
  const topStudentBorderColor = useColorModeValue(null, "rgba(255, 255, 255, 0.05)");
  const topStudentBorder = useColorModeValue("none", "1px solid");
  const gridLineColor = useColorModeValue("rgba(0,0,0,0.05)", "rgba(255,255,255,0.05)");
  const progressBg = useColorModeValue("blackAlpha.100", "whiteAlpha.100");

  useEffect(() => {
    dispatch(getStats()).then(data => {
      if (data) setStats(data);
      setLoading(false);
    });
  }, [dispatch]);

  useEffect(() => {
    const fetchEngagement = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('user'))?.token || "";
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/reports/engagement?period=${engagementPeriod}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setEngagementData(res.data);
      } catch (err) {
        console.error("Failed to load engagement data", err);
      }
    };

    const fetchLnaTelemetry = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('user'))?.token || "";
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/lna/telemetry`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (res.data && res.data.length > 0) {
          const vibrantColors = ['#7c3aed', '#0ea5e9', '#10b981', '#f59e0b', '#c026d3', '#ef4444'];
          setLnaTelemetry({
            labels: res.data.map(d => d.category),
            datasets: [{
              label: 'Avg Difficulty Score',
              data: res.data.map(d => d.averageDifficulty),
              backgroundColor: res.data.map((_, i) => vibrantColors[i % vibrantColors.length]),
              borderColor: cardBg,
              borderWidth: 3,
              hoverOffset: 6
            }]
          });
        }
      } catch (err) {
        console.error("Failed to fetch LNA telemetry", err);
      }
    };

    fetchEngagement();
    fetchLnaTelemetry();
  }, [engagementPeriod]);

  const handleDownloadExcel = () => {
    const token = JSON.parse(localStorage.getItem('user'))?.token || "";
    let url = `${process.env.REACT_APP_API_URL}/api/reports/progress/excel?token=${token}`;
    if (reportStartDate) url += `&startDate=${reportStartDate}`;
    if (reportEndDate) url += `&endDate=${reportEndDate}`;
    window.open(url, '_blank');
  };
  const handleDownloadCSV = () => {
    const token = JSON.parse(localStorage.getItem('user'))?.token || "";
    let url = `${process.env.REACT_APP_API_URL}/api/reports/progress/csv?token=${token}`;
    if (reportStartDate) url += `&startDate=${reportStartDate}`;
    if (reportEndDate) url += `&endDate=${reportEndDate}`;
    window.open(url, '_blank');
  };
  const handleDownloadPDF = () => {
    const token = JSON.parse(localStorage.getItem('user'))?.token || "";
    let url = `${process.env.REACT_APP_API_URL}/api/reports/progress/pdf?token=${token}`;
    if (reportStartDate) url += `&startDate=${reportStartDate}`;
    if (reportEndDate) url += `&endDate=${reportEndDate}`;
    window.open(url, '_blank');
  };

  const bgMain = "transparent";

  return (
    <Box w="100%" bg={bgMain} pb={10}>
        {/* PREMIUM CORPORATE SUPERADMIN BANNER */}
        <Box mb={6}>
          <Box
            bgGradient={useColorModeValue("linear(to-r, #5546CC, #7C6FF7)", "linear(to-r, #3E3399, #6B5CE7)")}
            p={{ base: 5, md: 6 }}
            borderRadius="2xl"
            position="relative"
            overflow="hidden"
            boxShadow="0 12px 30px -10px rgba(107, 92, 231, 0.35)"
          >
            {/* Subtle Ambient Orbs */}
            <Box position="absolute" top="-30px" right="-20px" w="180px" h="180px" bg="whiteAlpha.200" borderRadius="50%" filter="blur(40px)" zIndex={0} />
            <Box position="absolute" bottom="-30px" left="15%" w="140px" h="140px" bg="whiteAlpha.100" borderRadius="50%" filter="blur(35px)" zIndex={0} />

            <Flex position="relative" zIndex={1} justify="space-between" align="center" direction={{ base: "column", lg: "row" }} gap={6}>
              <Box color="white">
                <Flex align="center" gap={1.5} fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="1px" mb={1.5} color="whiteAlpha.900">
                  <Star size={13} />
                  <span>Administrator Command Center</span>
                </Flex>
                <Heading size="md" fontWeight="800" mb={1} letterSpacing="-0.5px" color="white">
                  Employee Statistics & Telemetry
                </Heading>
                <Text fontSize="xs" color="whiteAlpha.800" fontWeight="500">
                  Real-time metric counters and operational telemetry for your academy
                </Text>
              </Box>
              <HStack spacing={2.5} flexWrap="wrap" justify={{ base: "flex-start", lg: "flex-end" }}>
                <DatePicker.RangePicker
                  size="middle"
                  format="DD-MM-YYYY"
                  placeholder={["From Date", "To Date"]}
                  value={[
                    reportStartDate ? dayjs(reportStartDate, "YYYY-MM-DD") : null,
                    reportEndDate ? dayjs(reportEndDate, "YYYY-MM-DD") : null,
                  ]}
                  onChange={(dates) => {
                    setReportStartDate(dates && dates[0] ? dates[0].format("YYYY-MM-DD") : "");
                    setReportEndDate(dates && dates[1] ? dates[1].format("YYYY-MM-DD") : "");
                  }}
                  style={{ borderRadius: 10 }}
                />
                <Button
                  as={require('react-router-dom').Link}
                  to="/admin/upload-lna-quiz"
                  size="sm"
                  bg="white"
                  color="#5546CC"
                  fontWeight="700"
                  _hover={{ bg: "whiteAlpha.900", transform: "translateY(-1px)" }}
                  whiteSpace="nowrap"
                >
                  Upload LNA Quiz
                </Button>
                <Button
                  size="sm"
                  bg="whiteAlpha.200"
                  color="white"
                  border="1px solid"
                  borderColor="whiteAlpha.300"
                  _hover={{ bg: "whiteAlpha.300", transform: "translateY(-1px)" }}
                  whiteSpace="nowrap"
                  onClick={handleDownloadCSV}
                >
                  Export CSV
                </Button>
                <Button
                  size="sm"
                  bg="whiteAlpha.200"
                  color="white"
                  border="1px solid"
                  borderColor="whiteAlpha.300"
                  _hover={{ bg: "whiteAlpha.300", transform: "translateY(-1px)" }}
                  whiteSpace="nowrap"
                  onClick={handleDownloadExcel}
                >
                  Export Excel
                </Button>
                <Button
                  leftIcon={<FiDownload />}
                  size="sm"
                  bg="whiteAlpha.200"
                  color="white"
                  border="1px solid"
                  borderColor="whiteAlpha.300"
                  _hover={{ bg: "whiteAlpha.300", transform: "translateY(-1px)" }}
                  whiteSpace="nowrap"
                  onClick={handleDownloadPDF}
                >
                  Export PDF
                </Button>
              </HStack>
            </Flex>
          </Box>
        </Box>

        {/* ── Metric Cards Row ── */}
        <Grid templateColumns={{ base: "1fr", md: "repeat(3, 1fr)", xl: "repeat(5, 1fr)" }} gap={4} mb={6}>
          <Box bg={cardBg} border="1px solid" borderColor={cardBorder} borderRadius="2xl" p={5} boxShadow="sm" display="flex" flexDirection="column" gap={2}>
            <Flex justify="space-between" align="center">
              <Text fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="0.5px" color={textColor}>
                Total Employees
              </Text>
              <Box p={2} borderRadius="xl" bg="app.primaryTint" color="app.primary">
                <Users size={16} />
              </Box>
            </Flex>
            <Box fontSize="28px" fontWeight="800" color={headingColor} lineHeight="1.1">
              {loading ? <Spinner size="sm" /> : stats?.totalStudents || 0}
            </Box>
            <Text fontSize="xs" color={textColor} fontWeight="500">{stats?.activeStudents || 0} active</Text>
          </Box>

          <Box bg={cardBg} border="1px solid" borderColor={cardBorder} borderRadius="2xl" p={5} boxShadow="sm" display="flex" flexDirection="column" gap={2}>
            <Flex justify="space-between" align="center">
              <Text fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="0.5px" color={textColor}>
                Total Courses
              </Text>
              <Box p={2} borderRadius="xl" bg="rgba(59, 130, 246, 0.12)" color="#3B82F6">
                <BookOpen size={16} />
              </Box>
            </Flex>
            <Box fontSize="28px" fontWeight="800" color={headingColor} lineHeight="1.1">
              {loading ? <Spinner size="sm" /> : stats?.totalCourses || 0}
            </Box>
            <Text fontSize="xs" color={textColor} fontWeight="500">Across all depts</Text>
          </Box>

          <Box bg={cardBg} border="1px solid" borderColor={cardBorder} borderRadius="2xl" p={5} boxShadow="sm" display="flex" flexDirection="column" gap={2}>
            <Flex justify="space-between" align="center">
              <Text fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="0.5px" color={textColor}>
                Avg Learning Time
              </Text>
              <Box p={2} borderRadius="xl" bg="rgba(16, 185, 129, 0.12)" color="#10B981">
                <Clock size={16} />
              </Box>
            </Flex>
            <Box fontSize="28px" fontWeight="800" color={headingColor} lineHeight="1.1">
              {loading ? <Spinner size="sm" /> : stats?.avgLearningTime || "0h"}
            </Box>
            <Text fontSize="xs" color={textColor} fontWeight="500">Per employee</Text>
          </Box>

          <Box bg={cardBg} border="1px solid" borderColor={cardBorder} borderRadius="2xl" p={5} boxShadow="sm" display="flex" flexDirection="column" gap={2}>
            <Flex justify="space-between" align="center">
              <Text fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="0.5px" color={textColor}>
                Completion Rate
              </Text>
              <Box p={2} borderRadius="xl" bg="rgba(245, 158, 11, 0.12)" color="#F59E0B">
                <CheckCircle2 size={16} />
              </Box>
            </Flex>
            <Box fontSize="28px" fontWeight="800" color={headingColor} lineHeight="1.1">
              {loading ? <Spinner size="sm" /> : `${stats?.completionRate || 0}%`}
            </Box>
            <Text fontSize="xs" color={textColor} fontWeight="500">Needs attention</Text>
          </Box>

          {/* Top Employee Snippet */}
          <Box bg={cardBg} border="1px solid" borderColor={cardBorder} borderRadius="2xl" p={5} boxShadow="sm" display="flex" flexDirection="column" gap={2}>
            <Flex justify="space-between" align="center">
              <Text fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="0.5px" color={textColor}>
                Top Employee
              </Text>
              <Box p={2} borderRadius="xl" bg="rgba(234, 179, 8, 0.12)" color="#EAB308">
                <Award size={16} />
              </Box>
            </Flex>
            {loading ? <Spinner size="sm" /> : stats?.topStudents?.length > 0 ? (
              <Flex align="center" gap={3} mt={1}>
                <Avatar size="sm" name={stats.topStudents[0].name} bg="#7C6FF7" color="white" />
                <Box flex={1} minW={0}>
                  <Text fontSize="13px" fontWeight="700" color={headingColor} isTruncated>{stats.topStudents[0].name}</Text>
                  <Text fontSize="10px" color={textColor} fontWeight="600" isTruncated>{stats.topStudents[0].email}</Text>
                </Box>
                <Box textAlign="right" flexShrink={0}>
                  <Text fontSize="14px" fontWeight="800" color="#10B981">{stats.topStudents[0].score}%</Text>
                  <Text fontSize="10px" color={textColor} fontWeight="600">{stats.topStudents[0].completedCourses} courses</Text>
                </Box>
              </Flex>
            ) : (
              <Text fontSize="sm" color={textColor} fontWeight="500" mt={1}>No data</Text>
            )}
          </Box>
        </Grid>
        <Grid templateColumns={{ base: "1fr", lg: "1fr 1fr" }} gap={8} mb={10}>
          {/* Engagement Ratio Graph */}
          <Flex 
            bg={cardBg} 
            p={6} 
            borderRadius="3xl" 
            boxShadow="sm" 
            border="1px solid" 
            borderColor={cardBorder}
            direction="column"
          >
            <Flex justify="space-between" align="center" mb={6}>
              <Flex align="center" gap={2} fontSize="lg" fontWeight="800" color={headingColor}>
                <Icon as={TrendingUp} boxSize={5} color="app.primary" />
                <span>System Engagement</span>
              </Flex>
              <AntSelect
                size="middle"
                style={{ width: 150 }}
                value={engagementPeriod}
                onChange={(val) => setEngagementPeriod(val)}
                options={[
                  { value: "day", label: "This Day" },
                  { value: "week", label: "This Week" },
                  { value: "month", label: "This Month" },
                  { value: "year", label: "This Year" },
                ]}
              />
            </Flex>
            
            <Box h="220px" w="full">
              {engagementData ? (
                <Bar 
                  data={engagementData} 
                  options={{ 
                    maintainAspectRatio: false,
                    scales: {
                      y: {
                        beginAtZero: true,
                        grid: { color: gridLineColor }
                      },
                      x: {
                        grid: { display: false }
                      }
                    }
                  }} 
                />
              ) : (
                <Flex h="100%" justify="center" align="center"><Spinner color="#10b981" /></Flex>
              )}
            </Box>
          </Flex>

          {/* Global LNA Telemetry Graph */}
          {lnaTelemetry && (
            <Flex 
              bg={cardBg} 
              p={4} 
              borderRadius="2xl" 
              boxShadow="sm" 
              border="1px solid" 
              borderColor={cardBorder}
              direction="column"
            >
              <Flex justify="space-between" align="center" mb={6}>
                <Box>
                  <Flex align="center" gap={2} fontSize="lg" fontWeight="800" color={headingColor}>
                    <Icon as={Brain} boxSize={5} color="app.primary" />
                    <span>Global Learning Needs Analysis</span>
                  </Flex>
                  <Text fontSize="xs" color={textColor} fontWeight="600">
                    Difficulty Scores Across Organization
                  </Text>
                </Box>
              </Flex>
              
              <Flex align="center" gap={6} flex={1}>
                <Box position="relative" w="155px" h="155px" flexShrink={0}>
                  <Doughnut 
                    data={lnaTelemetry} 
                    options={{ 
                      responsive: true, 
                      maintainAspectRatio: false,
                      cutout: "68%",
                      plugins: { legend: { display: false } }
                    }} 
                    plugins={[{
                      id: "centerText",
                      beforeDraw(chart) {
                        const { width, height, ctx } = chart;
                        ctx.restore();
                        const datasets = chart.config.data.datasets;
                        if (!datasets || !datasets[0] || !datasets[0].data || datasets[0].data.length === 0) return;
                        const dataArray = datasets[0].data;
                        const sum = dataArray.reduce((a, b) => Number(a) + Number(b), 0);
                        const avg = Math.round(sum / dataArray.length);
                        
                        ctx.font = "800 22px Inter, system-ui, sans-serif";
                        ctx.textBaseline = "middle";
                        ctx.fillStyle = headingColor === "white" ? "#fff" : "#1a202c";
                        const textX = Math.round((width - ctx.measureText(avg).width) / 2);
                        ctx.fillText(avg, textX, height / 2 - 8);
                        
                        ctx.font = "600 10px Inter, system-ui, sans-serif";
                        ctx.fillStyle = textColor === "gray.300" ? "#a0aec0" : "#718096";
                        const sub = "avg score";
                        const subX = Math.round((width - ctx.measureText(sub).width) / 2);
                        ctx.fillText(sub, subX, height / 2 + 12);
                        ctx.save();
                      }
                    }]}
                  />
                </Box>
                <Flex direction="column" gap={3} flex={1}>
                  {lnaTelemetry.labels.map((label, idx) => {
                    const score = lnaTelemetry.datasets[0].data[idx];
                    const color = lnaTelemetry.datasets[0].backgroundColor[idx];
                    return (
                      <Flex key={label} align="center" gap={3}>
                        <Box w="10px" h="10px" borderRadius="sm" bg={color} flexShrink={0} />
                        <Text fontSize="xs" color={textColor} flex={1} isTruncated>{label}</Text>
                        <Box flex={2} bg={progressBg} borderRadius="md" h="5px" overflow="hidden">
                          <Box w={`${score}%`} h="100%" bg={color} borderRadius="md" />
                        </Box>
                        <Text fontSize="11px" color={textColor} minW="26px" textAlign="right">{score}</Text>
                      </Flex>
                    );
                  })}
                </Flex>
              </Flex>
            </Flex>
          )}
        </Grid>
      </Box>
  );
};

export default DashBoard;

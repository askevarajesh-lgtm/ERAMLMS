/* eslint-disable */
import { Box, Flex, Grid, Icon, Text, Spinner, Heading, Select, Button, Avatar, VStack, HStack, useColorModeValue } from "@chakra-ui/react";
import React, { useEffect, useState, useRef } from "react";
import { Bar, Doughnut } from "react-chartjs-2";
import "chart.js/auto";

import { BiMale } from "react-icons/bi";
import { FaGraduationCap } from "react-icons/fa";
import { FiCheckCircle, FiDownload } from "react-icons/fi";
import { TrendingUp, Brain, Users, BookOpen, Clock, CheckCircle2, Award, ChevronDown, FileSpreadsheet, FileText, BarChart3 } from "lucide-react";
import { DatePicker, Select as AntSelect, Dropdown as AntDropdown } from "antd";
import PageHeader from "../shared/PageHeader";
import KPICard from "../shared/KPICard";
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
        <PageHeader
          icon={<BarChart3 size={22} />}
          title="Employee Statistics & Telemetry"
          subtitle="Real-time metric counters and operational telemetry for your academy"
          mb={6}
          actions={
            <Flex gap={2.5} flexWrap="wrap" align="center" justify={{ base: "flex-start", lg: "flex-end" }} w={{ base: "100%", lg: "auto" }}>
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
                style={{ borderRadius: 10, maxWidth: "100%" }}
              />
              <Button
                as={require('react-router-dom').Link}
                to="/admin/upload-lna-quiz"
                size="sm"
                variant="crmPrimary"
                borderRadius="xl"
                whiteSpace="nowrap"
              >
                Upload LNA Quiz
              </Button>
              <AntDropdown
                trigger={["click"]}
                placement="bottomRight"
                menu={{
                  items: [
                    {
                      key: "csv",
                      icon: <FileText size={14} />,
                      label: "Export CSV",
                      onClick: handleDownloadCSV,
                    },
                    {
                      key: "excel",
                      icon: <FileSpreadsheet size={14} />,
                      label: "Export Excel",
                      onClick: handleDownloadExcel,
                    },
                    {
                      key: "pdf",
                      icon: <FiDownload size={14} />,
                      label: "Export PDF",
                      onClick: handleDownloadPDF,
                    },
                  ],
                }}
              >
                <Button
                  leftIcon={<FiDownload />}
                  rightIcon={<ChevronDown size={14} />}
                  size="sm"
                  variant="crmSecondary"
                  borderRadius="xl"
                  whiteSpace="nowrap"
                >
                  Export
                </Button>
              </AntDropdown>
            </Flex>
          }
        />

        {/* ── Metric Cards Row ── */}
        <Grid templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)", "2xl": "repeat(5, 1fr)" }} gap={5} mb={8}>
          <KPICard
            accent="#7C6FF7"
            glowColor="#7C6FF7"
            iconBgColor="rgba(124, 111, 247, 0.14)"
            iconColor="#7C6FF7"
            icon={Users}
            title="Total Employees"
            value={loading ? <Spinner size="sm" /> : stats?.totalStudents || 0}
            subtext={`${stats?.activeStudents || 0} active`}
          />
          <KPICard
            accent="#3B82F6"
            glowColor="#3B82F6"
            iconBgColor="rgba(59, 130, 246, 0.14)"
            iconColor="#3B82F6"
            icon={BookOpen}
            title="Total Courses"
            value={loading ? <Spinner size="sm" /> : stats?.totalCourses || 0}
            subtext="Across all depts"
          />
          <KPICard
            accent="#10B981"
            glowColor="#10B981"
            iconBgColor="rgba(16, 185, 129, 0.14)"
            iconColor="#10B981"
            icon={Clock}
            title="Avg Learning Time"
            value={loading ? <Spinner size="sm" /> : stats?.avgLearningTime || "0h"}
            subtext="Per employee"
          />
          <KPICard
            accent="#F59E0B"
            glowColor="#F59E0B"
            iconBgColor="rgba(245, 158, 11, 0.14)"
            iconColor="#F59E0B"
            icon={CheckCircle2}
            title="Completion Rate"
            value={loading ? <Spinner size="sm" /> : `${stats?.completionRate || 0}%`}
            subtext={(stats?.completionRate || 0) >= 70 ? "On track" : "Needs attention"}
            ringPercent={loading ? undefined : (stats?.completionRate || 0)}
          />

          {/* Top Employee Card */}
          <Box
            bg={cardBg}
            p={5}
            borderRadius="2xl"
            border="1px solid"
            borderColor={cardBorder}
            position="relative"
            overflow="hidden"
            boxShadow="0 4px 20px rgba(15, 23, 42, 0.04)"
            _hover={{ transform: "translateY(-3px)", boxShadow: "0 14px 30px rgba(15, 23, 42, 0.08)", borderColor: "#EAB308" }}
            transition="all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
            fontFamily="'Outfit', sans-serif"
            display="flex"
            flexDirection="column"
            justifyContent="space-between"
          >
            <Box
              position="absolute"
              top="-30px"
              right="-30px"
              w="110px"
              h="110px"
              borderRadius="full"
              bg="rgba(234, 179, 8, 0.35)"
              filter="blur(22px)"
              opacity={0.45}
              pointerEvents="none"
            />
            <Box
              position="absolute"
              bottom="-10px"
              right="10px"
              opacity={0.05}
              color="#EAB308"
              pointerEvents="none"
            >
              <Award size={72} />
            </Box>
            <Flex justify="space-between" align="center" position="relative" zIndex={1} mb={3}>
              <Flex align="center" gap={2}>
                <Box w="8px" h="8px" borderRadius="full" bg="#EAB308" flexShrink={0} />
                <Text fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="0.7px" color={textColor}>
                  Top Employee
                </Text>
              </Flex>
              <Flex w="34px" h="34px" borderRadius="xl" bg="rgba(234, 179, 8, 0.14)" color="#EAB308" align="center" justify="center">
                <Award size={17} />
              </Flex>
            </Flex>
            {loading ? (
              <Spinner size="sm" />
            ) : stats?.topStudents?.length > 0 ? (
              <Flex align="center" gap={3} position="relative" zIndex={1}>
                <Avatar size="sm" name={stats.topStudents[0].name} bg="#7C6FF7" color="white" boxShadow="0 0 0 3px rgba(124, 111, 247, 0.18)" />
                <Box flex={1} minW={0}>
                  <Text fontSize="13px" fontWeight="700" color={headingColor} isTruncated>{stats.topStudents[0].name}</Text>
                  <Text fontSize="10px" color={textColor} fontWeight="600" isTruncated>{stats.topStudents[0].email}</Text>
                </Box>
                <Box textAlign="right" flexShrink={0} bg="rgba(16, 185, 129, 0.12)" px={2.5} py={1} borderRadius="xl">
                  <Text fontSize="13px" fontWeight="800" color="#10B981" lineHeight="1.1">{stats.topStudents[0].score}%</Text>
                  <Text fontSize="9px" color={textColor} fontWeight="700">{stats.topStudents[0].completedCourses} courses</Text>
                </Box>
              </Flex>
            ) : (
              <Text fontSize="sm" color={textColor} fontWeight="500" position="relative" zIndex={1}>No data</Text>
            )}
          </Box>
        </Grid>
        <Grid templateColumns={{ base: "1fr", xl: "1fr 1fr" }} gap={{ base: 5, md: 6 }} mb={10}>
          {/* Engagement Ratio Graph */}
          <Flex 
            bg={cardBg} 
            p={{ base: 4, md: 6 }} 
            borderRadius="3xl" 
            boxShadow="sm" 
            border="1px solid" 
            borderColor={cardBorder}
            direction="column"
            h={{ base: "auto", xl: "420px" }}
            minW={0}
            overflow="hidden"
          >
            <Flex justify="space-between" align="center" mb={6} gap={3} flexWrap="wrap">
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
            
            <Box h={{ base: "210px", xl: "280px" }} w="full" minW={0}>
              {engagementData ? (
                <Bar 
                  data={engagementData} 
                  options={{ 
                    responsive: true,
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
              p={{ base: 4, md: 6 }} 
              borderRadius="3xl" 
              boxShadow="sm" 
              border="1px solid" 
              borderColor={cardBorder}
              direction="column"
              h={{ base: "auto", xl: "420px" }}
              minW={0}
              overflow="hidden"
            >
              <Flex justify="space-between" align="center" mb={4} flexShrink={0}>
                <Box minW={0}>
                  <Flex align="center" gap={2} fontSize="lg" fontWeight="800" color={headingColor}>
                    <Icon as={Brain} boxSize={5} color="app.primary" flexShrink={0} />
                    <span>Global Learning Needs Analysis</span>
                  </Flex>
                  <Text fontSize="xs" color={textColor} fontWeight="600">
                    Difficulty Scores Across Organization
                  </Text>
                </Box>
              </Flex>
              
              <Flex direction={{ base: "column", sm: "row" }} align="center" gap={6} flex={1} minH={0} w="100%">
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
                <Flex
                  direction="column"
                  gap={3}
                  flex={1}
                  w="100%"
                  minW={0}
                  h={{ base: "auto", xl: "100%" }}
                  maxH={{ base: "240px", xl: "100%" }}
                  overflowY="auto"
                  pr={2}
                  sx={{
                    "&::-webkit-scrollbar": { width: "4px" },
                    "&::-webkit-scrollbar-thumb": { background: "rgba(124, 111, 247, 0.35)", borderRadius: "full" },
                  }}
                >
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

/* eslint-disable */
import React, { useCallback, useEffect, useState } from 'react';
import {
  Box, Flex, Grid, Heading, Text, Badge, Spinner, Progress, Button, useColorModeValue
} from '@chakra-ui/react';
import { FaChartLine, FaBrain, FaBookOpen, FaShieldAlt, FaRobot } from 'react-icons/fa';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const scoreColor = (score) => {
  if (score >= 80) return 'green';
  if (score >= 50) return 'yellow';
  return 'red';
};

const scoreLabel = (score) => {
  if (score >= 80) return 'Excellent';
  if (score >= 50) return 'Good';
  return 'Needs Improvement';
};

const MyInsights = () => {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [summary, setSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(true);
  const navigate = useNavigate();
  const userStore = useSelector((store) => store.UserReducer);

  const getToken = () => {
    if (userStore?.token) return userStore.token;
    try {
      return JSON.parse(localStorage.getItem('user'))?.token || '';
    } catch {
      return '';
    }
  };
  const token = getToken();

  const cardBg = useColorModeValue('white', 'var(--bg-surface, #161428)');
  const textDark = useColorModeValue('#0a2628', 'var(--text-main, #EDE9FF)');
  const textMuted = useColorModeValue('#7a9c9f', 'var(--text-muted, #9B98BC)');
  const borderColor = useColorModeValue('gray.100', 'rgba(255,255,255,0.08)');
  const summaryBg = useColorModeValue('purple.50', 'rgba(157,148,248,0.1)');
  const summaryText = useColorModeValue('purple.800', 'var(--text-main, #EDE9FF)');

  const fetchInsights = useCallback(() => {
    const activeToken = getToken();
    if (!activeToken) {
      setIsLoading(false);
      setSummaryLoading(false);
      setErrorMsg('Your session has expired. Please log in again.');
      navigate('/', { replace: true });
      return;
    }

    setIsLoading(true);
    setSummaryLoading(true);
    setErrorMsg('');

    axios
      .get(`${process.env.REACT_APP_API_URL}/api/insights/me`, {
        headers: { Authorization: `Bearer ${activeToken}` }
      })
      .then(res => setData(res.data))
      .catch((err) => {
        console.error(err);
        if (err.response?.status === 401) {
          localStorage.removeItem('user');
          sessionStorage.clear();
          setErrorMsg('Your session has expired. Please log in again.');
          navigate('/', { replace: true });
        } else {
          setErrorMsg('Failed to load insights. Please try again later.');
        }
      })
      .finally(() => setIsLoading(false));

    axios
      .get(`${process.env.REACT_APP_API_URL}/api/insights/me/summary`, {
        headers: { Authorization: `Bearer ${activeToken}` }
      })
      .then(res => setSummary(res.data.summary))
      .catch(console.error)
      .finally(() => setSummaryLoading(false));
  }, [navigate, userStore?.token]);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  if (isLoading) return <Flex justify="center" p={10}><Spinner size="xl" /></Flex>;
  if (!data) {
    return (
      <Flex direction="column" align="center" justify="center" p={10} gap={4}>
        <Text color="red.400" fontWeight="600">
          {errorMsg || 'Failed to load insights. Please try again later.'}
        </Text>
        <Button size="sm" colorScheme="purple" onClick={fetchInsights}>
          Retry
        </Button>
      </Flex>
    );
  }

  const scoreHex = (score) => {
    if (score >= 80) return '#10B981';
    if (score >= 50) return '#F59E0B';
    return '#EF4444';
  };

  const pillars = [
    {
      label: 'Quiz Performance',
      score: data.quizScore,
      icon: FaBrain,
      accent: '#7C6FF7',
      color: 'purple',
      detail: data.quizzesTaken > 0
        ? `${data.quizzesTaken} quiz${data.quizzesTaken !== 1 ? 'zes' : ''} taken`
        : 'No quizzes taken yet',
      weight: '30%',
      weightNum: 0.3
    },
    {
      label: 'Course Completion',
      score: data.completionScore,
      icon: FaBookOpen,
      accent: '#3B82F6',
      color: 'blue',
      detail: `${data.completedCourses} of ${data.totalEnrollments} courses completed`,
      weight: '40%',
      weightNum: 0.4
    },
    {
      label: 'Compliance',
      score: data.complianceScore,
      icon: FaShieldAlt,
      accent: '#10B981',
      color: 'teal',
      detail: data.complianceCourses > 0
        ? `${data.onTimeCompliance} of ${data.complianceCourses} completed on time`
        : 'No compliance courses assigned',
      weight: '30%',
      weightNum: 0.3
    }
  ];

  const overallAccent = scoreHex(data.overallScore);
  const overallRadius = 66;
  const overallCirc = 2 * Math.PI * overallRadius;
  const overallOffset = overallCirc - ((data.overallScore || 0) / 100) * overallCirc;
  const trackStroke = useColorModeValue('#EEF2F6', 'rgba(255,255,255,0.08)');
  const subSurface = useColorModeValue('#F8FAFC', 'rgba(255,255,255,0.03)');

  return (
    <Box fontFamily="'Outfit', sans-serif">
      {/* Header */}
      <Flex align="center" gap={3.5} mb={7}>
        <Flex
          w="48px"
          h="48px"
          bg="linear-gradient(135deg, #7C6FF7 0%, #5B52D6 100%)"
          borderRadius="2xl"
          color="white"
          align="center"
          justify="center"
          boxShadow="0 10px 24px rgba(124, 111, 247, 0.28)"
          flexShrink={0}
        >
          <FaChartLine size={20} />
        </Flex>
        <Box>
          <Heading size="lg" fontFamily="'Outfit', sans-serif" fontWeight="800" color={textDark} letterSpacing="-0.5px">
            My Insights
          </Heading>
          <Text fontSize="sm" color={textMuted} fontWeight="500">
            Your learning performance across quizzes, courses, and compliance.
          </Text>
        </Box>
      </Flex>

      {/* AI Summary */}
      <Box
        bg={summaryBg}
        border="1px solid"
        borderColor="rgba(124, 111, 247, 0.22)"
        borderRadius="2xl"
        p={5}
        mb={6}
        position="relative"
        overflow="hidden"
      >
        <Box position="absolute" left={0} top={0} bottom={0} w="4px" bg="linear-gradient(180deg, #7C6FF7 0%, #A78BFA 100%)" />
        <Flex align="center" gap={2} mb={2.5}>
          <Flex w="24px" h="24px" borderRadius="lg" bg="rgba(124, 111, 247, 0.16)" align="center" justify="center">
            <FaRobot color="#7c3aed" size={13} />
          </Flex>
          <Text fontWeight="800" fontSize="11px" color="purple.600" letterSpacing="1px" textTransform="uppercase">
            AI Performance Summary
          </Text>
        </Flex>
        {summaryLoading ? (
          <Flex align="center" gap={3}>
            <Spinner size="sm" color="purple.500" />
            <Text fontSize="sm" color={textMuted}>Generating your summary...</Text>
          </Flex>
        ) : (
          <Text fontSize="sm" color={summaryText} lineHeight={1.75} fontWeight="500">
            {summary || 'Your personalized performance summary is ready once you begin your learning modules.'}
          </Text>
        )}
      </Box>

      {/* Overall Score Bento Card */}
      <Box
        bg={cardBg}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="3xl"
        p={{ base: 6, md: 8 }}
        mb={7}
        boxShadow="0 10px 34px rgba(15, 23, 42, 0.05)"
        position="relative"
        overflow="hidden"
      >
        <Box
          position="absolute"
          top="-60px"
          left="-40px"
          w="220px"
          h="220px"
          borderRadius="full"
          bg={overallAccent}
          opacity={0.08}
          filter="blur(40px)"
          pointerEvents="none"
        />

        <Grid templateColumns={{ base: '1fr', lg: 'auto 1fr' }} gap={{ base: 6, lg: 10 }} alignItems="center" position="relative" zIndex={1}>
          {/* Radial Score Gauge */}
          <Flex direction="column" align="center" justify="center" px={{ base: 0, lg: 6 }}>
            <Box position="relative" w="168px" h="168px">
              <svg width="168" height="168" viewBox="0 0 168 168" style={{ transform: 'rotate(-90deg)' }}>
                <circle
                  cx="84"
                  cy="84"
                  r={overallRadius}
                  fill="none"
                  stroke={trackStroke}
                  strokeWidth="12"
                />
                <circle
                  cx="84"
                  cy="84"
                  r={overallRadius}
                  fill="none"
                  stroke={overallAccent}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={overallCirc}
                  strokeDashoffset={overallOffset}
                  style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
              </svg>
              <Flex position="absolute" inset={0} direction="column" align="center" justify="center">
                <Text fontSize="10px" fontWeight="800" color={textMuted} letterSpacing="1px" textTransform="uppercase">
                  Overall
                </Text>
                <Text fontSize="4xl" fontWeight="900" color={textDark} lineHeight="1.05" letterSpacing="-1px">
                  {data.overallScore}%
                </Text>
              </Flex>
            </Box>
            <Badge
              mt={3}
              bg={`${overallAccent}1A`}
              color={overallAccent}
              border="1px solid"
              borderColor={`${overallAccent}44`}
              borderRadius="full"
              px={4}
              py={1}
              fontSize="xs"
              fontWeight="800"
            >
              {scoreLabel(data.overallScore)}
            </Badge>
          </Flex>

          {/* Weighted Contribution Breakdown */}
          <Box>
            <Flex justify="space-between" align="center" mb={4} wrap="wrap" gap={2}>
              <Box>
                <Heading size="md" fontFamily="'Outfit', sans-serif" fontWeight="800" color={textDark} letterSpacing="-0.3px">
                  Performance Index Breakdown
                </Heading>
                <Text fontSize="xs" color={textMuted} fontWeight="500" mt={0.5}>
                  Weighted composite score calculated from your three learning pillars.
                </Text>
              </Box>
              <Badge colorScheme="purple" variant="subtle" borderRadius="lg" px={2.5} py={1} fontSize="10px" fontWeight="700">
                Max 100 pts
              </Badge>
            </Flex>

            <Grid templateColumns={{ base: '1fr', sm: 'repeat(3, 1fr)' }} gap={3.5}>
              {pillars.map(({ label, score, accent, weight, weightNum }) => {
                const earnedPts = Math.round(score * weightNum);
                const maxPts = Math.round(100 * weightNum);
                return (
                  <Box
                    key={`brk-${label}`}
                    bg={subSurface}
                    border="1px solid"
                    borderColor={borderColor}
                    borderRadius="2xl"
                    p={4}
                  >
                    <Flex justify="space-between" align="center" mb={2}>
                      <Flex align="center" gap={1.5}>
                        <Box w="8px" h="8px" borderRadius="full" bg={accent} />
                        <Text fontSize="xs" fontWeight="700" color={textDark} noOfLines={1}>{label}</Text>
                      </Flex>
                      <Text fontSize="10px" fontWeight="800" color={textMuted}>{weight}</Text>
                    </Flex>
                    <Flex align="baseline" gap={1} mb={2}>
                      <Text fontSize="xl" fontWeight="800" color={textDark}>{earnedPts}</Text>
                      <Text fontSize="xs" fontWeight="600" color={textMuted}>/ {maxPts} pts</Text>
                    </Flex>
                    <Progress value={score} size="xs" borderRadius="full" bg={trackStroke} sx={{ '& > div': { bg: accent } }} />
                  </Box>
                );
              })}
            </Grid>
          </Box>
        </Grid>
      </Box>

      {/* Three Unique Pillar KPI Cards */}
      <Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={6}>
        {pillars.map(({ label, score, icon: Icon, accent, detail, weight }) => {
          const pRadius = 22;
          const pCirc = 2 * Math.PI * pRadius;
          const pOffset = pCirc - ((score || 0) / 100) * pCirc;
          const statusAccent = scoreHex(score);

          return (
            <Box
              key={label}
              bg={cardBg}
              border="1px solid"
              borderColor={borderColor}
              borderRadius="2xl"
              p={6}
              position="relative"
              overflow="hidden"
              boxShadow="0 4px 20px rgba(15, 23, 42, 0.04)"
              transition="all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
              _hover={{ transform: 'translateY(-4px)', boxShadow: '0 16px 32px rgba(15, 23, 42, 0.08)', borderColor: accent }}
            >
              {/* Radial corner glow */}
              <Box
                position="absolute"
                top="-28px"
                right="-28px"
                w="100px"
                h="100px"
                borderRadius="full"
                bg={accent}
                opacity={0.14}
                filter="blur(20px)"
                pointerEvents="none"
              />

              {/* Watermark icon */}
              <Box position="absolute" bottom="-8px" right="12px" opacity={0.045} color={accent} pointerEvents="none">
                <Icon size={70} />
              </Box>

              {/* Header */}
              <Flex align="center" justify="space-between" mb={5} position="relative" zIndex={1}>
                <Flex align="center" gap={3}>
                  <Flex
                    w="38px"
                    h="38px"
                    borderRadius="xl"
                    bg={`${accent}1A`}
                    color={accent}
                    align="center"
                    justify="center"
                    border="1px solid"
                    borderColor={`${accent}33`}
                  >
                    <Icon size={16} />
                  </Flex>
                  <Box>
                    <Text fontWeight="800" fontSize="sm" color={textDark} lineHeight="1.2">{label}</Text>
                    <Text fontSize="10px" fontWeight="700" color={textMuted} textTransform="uppercase" letterSpacing="0.5px">
                      Weight {weight}
                    </Text>
                  </Box>
                </Flex>

                <Badge
                  bg={`${statusAccent}1A`}
                  color={statusAccent}
                  borderRadius="full"
                  px={2.5}
                  py={0.5}
                  fontSize="10px"
                  fontWeight="800"
                >
                  {scoreLabel(score)}
                </Badge>
              </Flex>

              {/* Score + Mini Ring */}
              <Flex align="center" justify="space-between" mb={4} position="relative" zIndex={1}>
                <Box>
                  <Text fontSize="4xl" fontWeight="900" color={textDark} lineHeight="1" letterSpacing="-1px">
                    {score}%
                  </Text>
                  <Text fontSize="xs" color={textMuted} fontWeight="600" mt={1.5}>
                    {detail}
                  </Text>
                </Box>

                <Box position="relative" w="56px" h="56px" flexShrink={0}>
                  <svg width="56" height="56" viewBox="0 0 56 56" style={{ transform: 'rotate(-90deg)' }}>
                    <circle cx="28" cy="28" r={pRadius} fill="none" stroke={trackStroke} strokeWidth="5.5" />
                    <circle
                      cx="28"
                      cy="28"
                      r={pRadius}
                      fill="none"
                      stroke={accent}
                      strokeWidth="5.5"
                      strokeLinecap="round"
                      strokeDasharray={pCirc}
                      strokeDashoffset={pOffset}
                      style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                    />
                  </svg>
                  <Flex position="absolute" inset={0} align="center" justify="center">
                    <Text fontSize="10px" fontWeight="800" color={accent}>{score}%</Text>
                  </Flex>
                </Box>
              </Flex>

              {/* Bottom Bar */}
              <Progress
                value={score}
                size="xs"
                borderRadius="full"
                bg={trackStroke}
                position="relative"
                zIndex={1}
                sx={{ '& > div': { bg: accent } }}
              />
            </Box>
          );
        })}
      </Grid>
    </Box>
  );
};

export default MyInsights;
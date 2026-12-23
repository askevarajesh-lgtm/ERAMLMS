import React, { useState, useEffect } from 'react';
import {
  Box,
  Heading,
  Text,
  VStack,
  HStack,
  Badge,
  Button,
  Progress,
  Flex,
  Spinner,
} from '@chakra-ui/react';
import { ArrowBackIcon, ArrowForwardIcon, CheckIcon } from '@chakra-ui/icons';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import BackButton from '../components/shared/BackButton';
import QuizAttemptBreakdown from '../components/shared/QuizAttemptBreakdown';
import { useModalToast } from '../context/GlobalModalToast';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const CourseFinalQuiz = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useModalToast();

  const [courseTitle, setCourseTitle] = useState(location.state?.courseTitle || '');
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState(null);

  const prepareQuestions = (rawContent) => {
    let rawQuestions = [];
    if (Array.isArray(rawContent)) {
      rawQuestions = [...rawContent];
    } else if (rawContent && typeof rawContent === 'object') {
      rawQuestions = [...(rawContent.questions || rawContent.quiz || Object.values(rawContent)[0] || [])];
    }
    for (let i = rawQuestions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rawQuestions[i], rawQuestions[j]] = [rawQuestions[j], rawQuestions[i]];
    }
    setQuestions(rawQuestions.slice(0, 10));
  };

  useEffect(() => {
    const passedContent = location.state?.quizContent;
    if (passedContent && (Array.isArray(passedContent) ? passedContent.length > 0 : true)) {
      prepareQuestions(passedContent);
      setLoading(false);
      return;
    }

    const fetchCourseQuiz = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('user'))?.token || '';
        const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/courses/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const course = res.data?.course || res.data;
        setCourseTitle(course?.title || 'Final Certification Quiz');
        const quizSection = course?.sections?.find((s) => s.type === 'quiz');
        if (quizSection?.content) {
          prepareQuestions(quizSection.content);
        }
      } catch (err) {
        toast({ title: 'Error loading quiz', status: 'error' });
        navigate(`/course/${id}`);
      } finally {
        setLoading(false);
      }
    };

    fetchCourseQuiz();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleOptionSelect = (optionIdx) => {
    setAnswers((prev) => ({ ...prev, [currentIndex]: optionIdx }));
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex((prev) => prev - 1);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) setCurrentIndex((prev) => prev + 1);
  };

  const handleSubmit = async () => {
    const missing = questions
      .map((_, idx) => (answers[idx] === undefined || answers[idx] === null ? idx + 1 : null))
      .filter(Boolean);

    if (missing.length > 0) {
      toast({
        title: 'Incomplete Quiz',
        description: `Please answer all questions before submitting. Missing: Question ${missing.join(', ')}.`,
        status: 'warning',
        duration: 4000,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || '';
      const structuredAnswers = questions.map((q, idx) => ({
        questionText: q.question,
        answerIndex: answers[idx],
      }));

      const res = await axios.post(
        `${process.env.REACT_APP_API_URL}/api/enrollments/submit-quiz`,
        { courseId: id, answers: structuredAnswers },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.passed) {
        toast({
          title: 'Quiz Passed!',
          description: `Score: ${res.data.score}%`,
          status: 'success',
          duration: 5000,
        });
      }
      setQuizResult({
        passed: Boolean(res.data.passed),
        score: res.data.score,
        correctCount: res.data.correctCount,
        totalQuestions: res.data.totalQuestions ?? questions.length,
        detailedAnswers: res.data.detailedAnswers || [],
      });
    } catch (err) {
      toast({
        title: 'Submission Failed',
        description: 'Failed to submit quiz. Please try again.',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetry = () => {
    setCurrentIndex(0);
    setAnswers({});
    setQuizResult(null);
  };

  if (loading) {
    return (
      <Flex justify="center" align="center" minH="300px">
        <Spinner size="xl" color="purple.500" thickness="4px" />
      </Flex>
    );
  }

  if (questions.length === 0) {
    return (
      <Box w="100%" pb={10}>
        <BackButton label="Back to Course" to={`/course/${id}`} mb={4} />
        <Box bg="app.surface" border="1px solid" borderColor="app.border" p={8} borderRadius="3xl" textAlign="center">
          <Heading size="md" color="app.text" mb={2}>No Quiz Questions Available</Heading>
          <Text fontSize="sm" color="app.textMuted">This course does not have a final certification quiz yet.</Text>
        </Box>
      </Box>
    );
  }

  if (quizResult) {
    const total = quizResult.totalQuestions || quizResult.detailedAnswers?.length || questions.length;
    const correct = quizResult.correctCount ?? quizResult.detailedAnswers?.filter((a) => a.isCorrect).length ?? 0;

    return (
      <Box w="100%" pb={10}>
        <Flex justify="space-between" align="center" mb={6} wrap="wrap" gap={3}>
          <BackButton label="Back to Course" to={`/course/${id}`} />
          <HStack spacing={3}>
            <Badge
              colorScheme={quizResult.passed ? 'green' : 'red'}
              px={3}
              py={1}
              borderRadius="full"
              fontSize="xs"
              fontWeight="800"
            >
              {quizResult.passed ? 'Passed' : 'Not Passed'}
            </Badge>
            <Heading size="md" color="purple.500">
              Score: {correct} / {total} ({quizResult.score}%)
            </Heading>
          </HStack>
        </Flex>

        <Box
          bg="app.surface"
          border="1px solid"
          borderColor="app.border"
          p={6}
          borderRadius="2xl"
          mb={6}
          boxShadow="sm"
        >
          <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
            <Box>
              <Heading size="md" color={quizResult.passed ? 'green.500' : 'red.500'} mb={1}>
                {quizResult.passed ? 'Congratulations! You Passed' : 'Quiz Not Passed'}
              </Heading>
              <Text fontSize="sm" color="app.textMuted">
                {quizResult.passed
                  ? 'You have completed this course and unlocked your certificate.'
                  : 'Review your answers below and retry when ready.'}
              </Text>
            </Box>
            <HStack spacing={3}>
              {!quizResult.passed && (
                <Button variant="crmPrimary" borderRadius="xl" onClick={handleRetry}>
                  Retry Quiz
                </Button>
              )}
              <Button variant="crmSecondary" borderRadius="xl" onClick={() => navigate(`/course/${id}`)}>
                Back to Course
              </Button>
            </HStack>
          </Flex>
        </Box>

        <QuizAttemptBreakdown
          detailedAnswers={quizResult.detailedAnswers || []}
          categoryLabel={courseTitle || 'Final Quiz'}
        />
      </Box>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).filter((k) => answers[k] !== undefined && answers[k] !== null).length;
  const isLastQuestion = currentIndex === questions.length - 1;
  const progressPercent = Math.round(((currentIndex + 1) / questions.length) * 100);

  return (
    <Box w="100%" pb={10}>
      <BackButton label="Back to Course" to={`/course/${id}`} mb={4} />

      {/* Progress Header */}
      <Flex justify="space-between" align="center" mb={2.5} wrap="wrap" gap={2}>
        <HStack spacing={2.5}>
          <Badge
            bg="app.primaryTint"
            color="app.primary"
            px={3}
            py={1}
            borderRadius="full"
            fontSize="xs"
            fontWeight="800"
          >
            Question {currentIndex + 1} of {questions.length}
          </Badge>
          <Text fontSize="xs" fontWeight="700" color="app.textMuted">
            {progressPercent}%
          </Text>
        </HStack>
        <Text fontSize="sm" fontWeight="700" color="app.textMuted">
          {courseTitle || 'Final Certification Quiz'}
        </Text>
      </Flex>

      <Progress
        value={progressPercent}
        size="sm"
        colorScheme="purple"
        bg="app.raised"
        mb={6}
        borderRadius="full"
      />

      {/* Question Card */}
      <Box
        bg="app.surface"
        border="1px solid"
        borderColor="app.border"
        p={{ base: 6, md: 8 }}
        borderRadius="3xl"
        boxShadow="sm"
      >
        <Badge
          bg="app.primaryTint"
          color="app.primary"
          borderRadius="full"
          px={3}
          py={1}
          fontSize="10px"
          fontWeight="800"
          mb={3}
          textTransform="uppercase"
          letterSpacing="0.5px"
        >
          Final Assessment
        </Badge>

        <Heading size="lg" color="app.text" fontWeight="800" mb={7} lineHeight="1.35">
          {currentQuestion.question}
        </Heading>

        <VStack spacing={3.5} align="stretch">
          {(currentQuestion.options || []).map((opt, idx) => {
            const isSelected = answers[currentIndex] === idx;
            const letter = LETTERS[idx] || String(idx + 1);
            return (
              <Button
                key={idx}
                variant="unstyled"
                display="flex"
                alignItems="center"
                w="full"
                h="auto"
                py={4}
                px={5}
                justifyContent="flex-start"
                textAlign="left"
                whiteSpace="normal"
                bg={isSelected ? 'app.primary' : 'app.raised'}
                color={isSelected ? 'white' : 'app.text'}
                border="1px solid"
                borderColor={isSelected ? 'app.primary' : 'app.border'}
                borderRadius="2xl"
                boxShadow={isSelected ? 'md' : 'none'}
                transition="all 0.15s ease"
                role="group"
                _hover={{
                  bg: 'app.primary',
                  color: 'white',
                  borderColor: 'app.primary',
                  transform: 'translateY(-1px)',
                  boxShadow: 'md',
                }}
                _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                onClick={() => handleOptionSelect(idx)}
                isDisabled={isSubmitting}
              >
                <Flex
                  align="center"
                  justify="center"
                  w="30px"
                  h="30px"
                  borderRadius="lg"
                  bg={isSelected ? 'whiteAlpha.200' : 'app.primaryTint'}
                  color={isSelected ? 'white' : 'app.primary'}
                  fontWeight="800"
                  fontSize="xs"
                  mr={4}
                  flexShrink={0}
                  _groupHover={{ bg: 'whiteAlpha.200', color: 'white' }}
                >
                  {letter}
                </Flex>
                <Text fontSize="sm" fontWeight="600" lineHeight="1.4">
                  {opt}
                </Text>
              </Button>
            );
          })}
        </VStack>

        {/* Prev / Next / Submit Navigation */}
        <Flex justify="space-between" align="center" mt={8} pt={6} borderTop="1px solid" borderColor="app.border">
          <Button
            leftIcon={<ArrowBackIcon />}
            variant="crmSecondary"
            size="md"
            borderRadius="xl"
            onClick={handlePrev}
            isDisabled={currentIndex === 0 || isSubmitting}
          >
            Prev
          </Button>

          <Text fontSize="xs" fontWeight="700" color="app.textMuted">
            {answeredCount} / {questions.length} Answered
          </Text>

          {isLastQuestion ? (
            <Button
              rightIcon={<CheckIcon />}
              variant="crmPrimary"
              size="md"
              borderRadius="xl"
              onClick={handleSubmit}
              isLoading={isSubmitting}
              loadingText="Submitting..."
            >
              Submit Quiz
            </Button>
          ) : (
            <Button
              rightIcon={<ArrowForwardIcon />}
              variant="crmPrimary"
              size="md"
              borderRadius="xl"
              onClick={handleNext}
              isDisabled={isSubmitting}
            >
              Next
            </Button>
          )}
        </Flex>
      </Box>
    </Box>
  );
};

export default CourseFinalQuiz;

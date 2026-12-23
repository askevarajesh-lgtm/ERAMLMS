import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Heading,
  Text,
  VStack,
  HStack,
  Badge,
  Button,
  Progress,
  useToast,
  Flex,
  Spinner,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
  useDisclosure,
} from '@chakra-ui/react';
import { ArrowBackIcon, ArrowForwardIcon, CheckIcon } from '@chakra-ui/icons';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import BackButton from '../components/shared/BackButton';

const TakeLnaQuiz = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [finalResult, setFinalResult] = useState(null);
  const token = JSON.parse(localStorage.getItem('user'))?.token || "";
  const toast = useToast();
  const { isOpen: isExitOpen, onOpen: onExitOpen, onClose: onExitClose } = useDisclosure();
  const cancelRef = useRef();
  const hasPushedGuardRef = useRef(false);
  const isExitingRef = useRef(false);

  const hasUnsavedProgress = answers.length > 0 && !quizFinished;

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedProgress && !isExitingRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedProgress]);

  useEffect(() => {
    if (hasUnsavedProgress && !hasPushedGuardRef.current) {
      window.history.pushState({ lnaQuizGuard: true }, '', window.location.href);
      hasPushedGuardRef.current = true;
    }
  }, [hasUnsavedProgress]);

  useEffect(() => {
    const handlePopState = () => {
      if (hasUnsavedProgress && !isExitingRef.current) {
        window.history.pushState({ lnaQuizGuard: true }, '', window.location.href);
        onExitOpen();
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [hasUnsavedProgress, onExitOpen]);

  const handleBackClick = () => {
    if (hasUnsavedProgress) {
      onExitOpen();
    } else {
      navigate('/lna-quizzes');
    }
  };

  const handleConfirmExit = () => {
    isExitingRef.current = true;
    setAnswers([]);
    setCurrentIndex(0);
    onExitClose();
    navigate('/lna-quizzes', { replace: true });
  };

  useEffect(() => {
    fetchQuiz();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchQuiz = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/standalone-quiz/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setQuiz(res.data);
    } catch (err) {
      toast({ title: 'Error fetching quiz', status: 'error' });
      navigate('/home');
    }
  };

  const handleOptionSelect = (optionKey) => {
    const currentQuestionId = quiz.questions[currentIndex]._id;
    const newAnswers = [...answers];
    const existingIndex = newAnswers.findIndex(a => a.questionId === currentQuestionId);

    if (existingIndex >= 0) {
      newAnswers[existingIndex] = { questionId: currentQuestionId, selectedOption: `Option ${optionKey}` };
    } else {
      newAnswers.push({ questionId: currentQuestionId, selectedOption: `Option ${optionKey}` });
    }
    setAnswers(newAnswers);
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < quiz.questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handleFinishAndSubmit = () => {
    const missingQuestions = quiz.questions
      .map((q, idx) => (answers.some(a => a.questionId === q._id) ? null : idx + 1))
      .filter(Boolean);

    if (missingQuestions.length > 0) {
      toast({
        title: 'Please answer all questions',
        description: `Missing answer for Question ${missingQuestions.join(', ')}.`,
        status: 'warning',
        duration: 4000,
        isClosable: true,
      });
      return;
    }

    submitQuiz(answers);
  };

  const submitQuiz = async (finalAnswers) => {
    setIsSubmitting(true);
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/standalone-quiz/submit`, {
        quizId: quiz._id,
        answers: finalAnswers
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setFinalResult(res.data);
      setQuizFinished(true);
      toast({ title: 'Quiz Submitted!', description: 'Your LNA profile has been updated.', status: 'success' });
    } catch (err) {
      toast({ title: 'Failed to submit quiz', status: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!quiz) {
    return (
      <Flex justify="center" align="center" minH="300px">
        <Spinner size="xl" color="purple.500" thickness="4px" />
      </Flex>
    );
  }

  if (quizFinished && finalResult) {
    navigate(`/lna-quiz/${quiz._id}/result`);
    return null;
  }

  const currentQuestion = quiz.questions[currentIndex];
  const currentAnswer = answers.find(a => a.questionId === currentQuestion._id)?.selectedOption;
  const isLastQuestion = currentIndex === quiz.questions.length - 1;
  const progressPercent = Math.round(((currentIndex + 1) / quiz.questions.length) * 100);

  return (
    <Box w="100%" pb={10}>
      <BackButton label="Back to Quizzes" mb={4} onClick={handleBackClick} />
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
            Question {currentIndex + 1} of {quiz.questions.length}
          </Badge>
          <Text fontSize="xs" fontWeight="700" color="app.textMuted">
            {progressPercent}%
          </Text>
        </HStack>
        <Text fontSize="sm" fontWeight="700" color="app.textMuted">
          {quiz.title}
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
          {currentQuestion.topic}
        </Badge>

        <Heading size="lg" color="app.text" fontWeight="800" mb={7} lineHeight="1.35">
          {currentQuestion.questionText}
        </Heading>

        <VStack spacing={3.5} align="stretch">
          {['A', 'B', 'C', 'D']
            .filter(key => currentQuestion.options?.[key])
            .map(key => {
            const isSelected = currentAnswer === `Option ${key}`;
            return (
              <Button
                key={key}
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
                bg={isSelected ? "app.primary" : "app.raised"}
                color={isSelected ? "white" : "app.text"}
                border="1px solid"
                borderColor={isSelected ? "app.primary" : "app.border"}
                borderRadius="2xl"
                boxShadow={isSelected ? "md" : "none"}
                transition="all 0.15s ease"
                role="group"
                _hover={{
                  bg: "app.primary",
                  color: "white",
                  borderColor: "app.primary",
                  transform: "translateY(-1px)",
                  boxShadow: "md",
                }}
                _disabled={{ opacity: 0.6, cursor: "not-allowed" }}
                onClick={() => handleOptionSelect(key)}
                isDisabled={isSubmitting}
              >
                <Flex
                  align="center"
                  justify="center"
                  w="30px"
                  h="30px"
                  borderRadius="lg"
                  bg={isSelected ? "whiteAlpha.200" : "app.primaryTint"}
                  color={isSelected ? "white" : "app.primary"}
                  fontWeight="800"
                  fontSize="xs"
                  mr={4}
                  flexShrink={0}
                  _groupHover={{ bg: "whiteAlpha.200", color: "white" }}
                >
                  {key}
                </Flex>
                <Text fontSize="sm" fontWeight="600" lineHeight="1.4">
                  {currentQuestion.options[key]}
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
            {answers.length} / {quiz.questions.length} Answered
          </Text>

          {isLastQuestion ? (
            <Button
              rightIcon={<CheckIcon />}
              variant="crmPrimary"
              size="md"
              borderRadius="xl"
              onClick={handleFinishAndSubmit}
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

      {/* Exit / Cancel Quiz Confirmation */}
      <AlertDialog
        isOpen={isExitOpen}
        leastDestructiveRef={cancelRef}
        onClose={onExitClose}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent borderRadius="2xl" bg="app.surface" border="1px solid" borderColor="app.border">
            <AlertDialogHeader fontSize="lg" fontWeight="800" color="app.text">
              Cancel Quiz?
            </AlertDialogHeader>

            <AlertDialogBody color="app.textMuted" fontSize="sm">
              You have answered {answers.length} of {quiz.questions.length} questions. If you cancel now, all your answers and progress will be discarded and the quiz will start from Question 1 next time.
            </AlertDialogBody>

            <AlertDialogFooter gap={3}>
              <Button ref={cancelRef} variant="crmSecondary" borderRadius="xl" onClick={onExitClose}>
                Continue Quiz
              </Button>
              <Button colorScheme="red" borderRadius="xl" onClick={handleConfirmExit}>
                Cancel &amp; Discard
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
};

export default TakeLnaQuiz;

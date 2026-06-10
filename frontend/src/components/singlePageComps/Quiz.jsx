import React, { useState } from 'react';
import {
  Box,
  Button,
  VStack,
  Heading,
  Text,
  Radio,
  RadioGroup,
  Stack,
  useToast,
  useColorModeValue} from '@chakra-ui/react';
import axios from 'axios';
import { useModalToast } from "../../context/GlobalModalToast";

const Quiz = ({ courseId, quizContent, onComplete }) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);
  const { toast } = useModalToast();

  const bgColor = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");

  // Normalize quizContent to always be an array of questions
  let normalizedQuestions = [];
  if (Array.isArray(quizContent)) {
    normalizedQuestions = quizContent;
  } else if (quizContent && typeof quizContent === 'object') {
    normalizedQuestions = quizContent.questions || quizContent.quiz || Object.values(quizContent)[0] || [];
  }

  const handleNext = () => {
    const newAnswers = [...answers];
    newAnswers[currentQuestion] = selectedOption;
    setAnswers(newAnswers);

    if (currentQuestion < normalizedQuestions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedOption(null);
    } else {
      submitQuiz(newAnswers);
    }
  };

  const submitQuiz = async (finalAnswers) => {
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/submit-quiz`, {
        courseId,
        answers: finalAnswers
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.passed) {
        toast({
          title: 'Quiz Passed!',
          description: `Score: ${res.data.score}%`,
          status: 'success',
          duration: 5000});
        onComplete();
      } else {
        toast({
          title: 'Quiz Failed',
          description: `Score: ${res.data.score}%. Passing score is required for certificate.`,
          status: 'error',
          duration: 5000});
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!normalizedQuestions || normalizedQuestions.length === 0) {
    return (
      <Box p={8} textAlign="center">
        <Text fontSize="lg" mb={4}>Preparing your corporate certification quiz...</Text>
        <Text color="gray.500">Generating 10 MCQs based on course content.</Text>
      </Box>
    );
  }

  const currentQuizData = normalizedQuestions[currentQuestion];

  if (!currentQuizData) {
    return <Box p={8} textAlign="center">Error loading question data. Please refresh.</Box>;
  }

  return (
    <Box p={8} borderWidth={1} borderColor={borderColor} borderRadius="lg" bg={bgColor} shadow="md">
      <VStack spacing={6} align="stretch">
        <Heading size="md">Question {currentQuestion + 1} of {normalizedQuestions.length}</Heading>
        <Text fontSize="lg" fontWeight="bold">{currentQuizData.question}</Text>
        
        <RadioGroup onChange={(val) => setSelectedOption(parseInt(val))} value={selectedOption?.toString()}>
          <Stack spacing={4}>
            {currentQuizData.options.map((opt, idx) => (
              <Radio key={idx} value={idx.toString()}>{opt}</Radio>
            ))}
          </Stack>
        </RadioGroup>

        <Button 
          colorScheme="blue" 
          onClick={handleNext} 
          disabled={selectedOption === null}
        >
          {currentQuestion < normalizedQuestions.length - 1 ? 'Next Question' : 'Submit Quiz'}
        </Button>
      </VStack>
    </Box>
  );
};

export default Quiz;

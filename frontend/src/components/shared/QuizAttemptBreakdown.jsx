import React from "react";
import { Box, Heading, Text, VStack, Flex, Badge, useColorModeValue } from "@chakra-ui/react";
import { FaCheckCircle, FaTimesCircle } from "react-icons/fa";

const QuizAttemptBreakdown = ({ detailedAnswers = [], categoryLabel = "Quiz Question" }) => {
  const answerBoxBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const correctTextColor = useColorModeValue("green.600", "green.300");
  const wrongTextColor = useColorModeValue("red.600", "red.300");
  const labelMuted = useColorModeValue("gray.500", "gray.400");

  if (!detailedAnswers || detailedAnswers.length === 0) {
    return (
      <Box bg="app.surface" border="1px solid" borderColor="app.border" p={6} borderRadius="2xl" textAlign="center">
        <Text fontSize="sm" color="app.textMuted">
          Question-level breakdown is not available for this attempt.
        </Text>
      </Box>
    );
  }

  return (
    <VStack spacing={5} align="stretch">
      {detailedAnswers.map((ans, idx) => (
        <Box
          key={idx}
          bg="app.surface"
          p={6}
          borderRadius="2xl"
          border="1px solid"
          borderColor="app.border"
          boxShadow="sm"
        >
          <Flex justify="space-between" align="center" mb={3} gap={2} wrap="wrap">
            <Badge colorScheme="purple" borderRadius="md" px={2.5} py={0.5} fontSize="11px" fontWeight="700">
              {categoryLabel} {idx + 1}
            </Badge>
            {ans.isCorrect ? (
              <Badge colorScheme="green" display="inline-flex" alignItems="center" gap={1.5} px={2.5} py={1} borderRadius="md">
                <FaCheckCircle /> Correct
              </Badge>
            ) : (
              <Badge colorScheme="red" display="inline-flex" alignItems="center" gap={1.5} px={2.5} py={1} borderRadius="md">
                <FaTimesCircle /> Incorrect
              </Badge>
            )}
          </Flex>

          <Heading size="md" mb={4} color="app.text" fontWeight="700">
            {idx + 1}. {ans.questionText}
          </Heading>

          <Box mb={3} p={3.5} bg={answerBoxBg} borderRadius="xl" border="1px solid" borderColor="app.border">
            <Text fontWeight="bold" color={labelMuted} fontSize="xs" mb={1}>
              Your Answer:
            </Text>
            <Text fontWeight="600" color={ans.isCorrect ? correctTextColor : wrongTextColor}>
              {ans.userAnswer || "No answer"}
            </Text>
          </Box>

          {!ans.isCorrect && (
            <Box mb={ans.explanation ? 3 : 0} p={3.5} bg="green.900" borderRadius="xl">
              <Text fontWeight="bold" color="green.200" fontSize="xs" mb={1}>
                Correct Answer:
              </Text>
              <Text fontWeight="600" color="green.50">
                {ans.correctAnswer || "N/A"}
              </Text>
            </Box>
          )}

          {ans.explanation && (
            <Box p={3.5} bg="purple.900" borderRadius="xl">
              <Text fontWeight="bold" color="purple.200" fontSize="xs" mb={1}>
                Explanation:
              </Text>
              <Text color="purple.100" fontSize="sm">
                {ans.explanation}
              </Text>
            </Box>
          )}
        </Box>
      ))}
    </VStack>
  );
};

export default QuizAttemptBreakdown;

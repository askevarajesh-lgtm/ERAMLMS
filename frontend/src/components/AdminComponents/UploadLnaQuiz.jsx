import React, { useState, useEffect } from 'react';
import { Box, Button, Heading, Text, VStack, useToast, Table, Thead, Tbody, Tr, Th, Td, Input, FormControl, FormLabel, Flex, Grid, Badge, Icon, useColorModeValue } from '@chakra-ui/react';
import * as XLSX from 'xlsx';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaDownload, FaUpload, FaMedal, FaTrophy, FaTrash, FaEye } from 'react-icons/fa';

const UploadLnaQuiz = () => {
  const [file, setFile] = useState(null);
  const [quizTitle, setQuizTitle] = useState('');
  const [parsedData, setParsedData] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true);
  const [adminQuizzes, setAdminQuizzes] = useState([]);
  const [isLoadingQuizzes, setIsLoadingQuizzes] = useState(true);
  
  const toast = useToast();
  const navigate = useNavigate();
  const token = JSON.parse(localStorage.getItem('user'))?.token || "";

  const cardBg = useColorModeValue("white", "var(--bg-surface, #161428)");
  const cardBorder = useColorModeValue("gray.200", "rgba(255, 255, 255, 0.08)");
  const textDark = useColorModeValue("#0a2628", "var(--text-main, #EDE9FF)");
  const textMuted = useColorModeValue("#7a9c9f", "var(--text-muted, #9B98BC)");

  useEffect(() => {
    fetchLeaderboard();
    fetchAdminQuizzes();
  }, []);

  const fetchAdminQuizzes = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/standalone-quiz/admin/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAdminQuizzes(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingQuizzes(false);
    }
  };

  const handleDeleteQuiz = async (id) => {
    if (!window.confirm("Are you sure you want to delete this quiz?")) return;
    try {
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/standalone-quiz/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ title: 'Quiz deleted successfully', status: 'success', duration: 3000 });
      fetchAdminQuizzes();
    } catch (err) {
      toast({ title: 'Failed to delete quiz', status: 'error', duration: 3000 });
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/standalone-quiz/leaderboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLeaderboard(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingLeaderboard(false);
    }
  };

  const handleDownloadTemplate = () => {
    const ws_data = [
      ['Department', 'Topic', 'Question', 'Option A', 'Option B', 'Option C', 'Option D', 'Correct Answer', 'Explanation'],
      ['IT', 'React', 'What is React?', 'A library', 'A framework', 'A database', 'A language', 'Option A', 'React is a library for building user interfaces.']
    ];
    const ws = XLSX.utils.aoa_to_sheet(ws_data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "LNA Template");
    XLSX.writeFile(wb, "LNA_Quiz_Template.xlsx");
  };

  const handleFileUpload = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setQuizTitle(selectedFile.name.replace(/\.[^/.]+$/, "")); // Default title to filename
      parseExcel(selectedFile);
    }
  };

  const parseExcel = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const json = XLSX.utils.sheet_to_json(worksheet);
      setParsedData(json);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleSubmit = async () => {
    if (!parsedData || parsedData.length === 0) {
      toast({ title: 'No valid data found in Excel', status: 'error', duration: 3000, isClosable: true });
      return;
    }
    if (!quizTitle.trim()) {
      toast({ title: 'Please enter a quiz title', status: 'warning', duration: 3000, isClosable: true });
      return;
    }

    const department = parsedData[0].Department || parsedData[0].department || 'General';

    setIsUploading(true);
    try {
      const payload = {
        title: quizTitle,
        department,
        questions: parsedData
      };

      await axios.post(`${process.env.REACT_APP_API_URL}/api/standalone-quiz/upload`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast({ title: 'Quiz uploaded successfully!', status: 'success', duration: 3000, isClosable: true });
      setParsedData(null);
      setFile(null);
      setQuizTitle('');
      fetchAdminQuizzes();
    } catch (err) {
      console.error(err);
      toast({ 
        title: 'Upload failed', 
        description: err.response?.data?.message || err.message, 
        status: 'error', 
        duration: 4000, 
        isClosable: true 
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Box p={{ base: 4, md: 8 }} w="full">
      <Flex justify="space-between" align="center" mb={8} wrap="wrap" gap={4}>
        <Box>
          <Heading size="lg" color={textDark} fontWeight="900" letterSpacing="-1px">
            Admin LNA Quizzes
          </Heading>
          <Text color={textMuted} mt={1} fontWeight="600">
            Manage standalone quizzes and view company-wide Leaderboard metrics.
          </Text>
        </Box>
        <Button 
          leftIcon={<FaDownload />} 
          colorScheme="blue" 
          variant="outline" 
          borderRadius="full"
          onClick={handleDownloadTemplate}
        >
          Download Excel Template
        </Button>
      </Flex>

      <Grid templateColumns={{ base: "1fr", lg: "1fr 1fr" }} gap={8}>
        
        {/* Upload Column */}
        <Box bg={cardBg} border="1px solid" borderColor={cardBorder} borderRadius="2xl" p={6} boxShadow="sm">
          <Flex align="center" gap={3} mb={6}>
            <Box p={3} bg="purple.50" borderRadius="xl" color="purple.500">
              <FaUpload size={20} />
            </Box>
            <Heading size="md" color={textDark}>Upload New Quiz</Heading>
          </Flex>

          <VStack spacing={5} align="flex-start">
            <FormControl>
              <FormLabel fontWeight="bold" fontSize="sm" color={textDark}>1. Select Excel File (.xlsx)</FormLabel>
              <Input 
                type="file" 
                accept=".xlsx, .xls" 
                onChange={handleFileUpload} 
                p={1.5} 
                border="1px dashed" 
                borderColor="purple.300"
                _hover={{ borderColor: "purple.500" }}
                borderRadius="md"
              />
            </FormControl>

            {parsedData && (
              <FormControl>
                <FormLabel fontWeight="bold" fontSize="sm" color={textDark}>2. Confirm Quiz Title</FormLabel>
                <Input 
                  value={quizTitle} 
                  onChange={(e) => setQuizTitle(e.target.value)} 
                  placeholder="e.g. Q3 Compliance Quiz" 
                  borderRadius="md"
                />
              </FormControl>
            )}

            {parsedData && (
              <Button 
                w="full" 
                colorScheme="purple" 
                onClick={handleSubmit} 
                isLoading={isUploading}
                borderRadius="md"
              >
                Upload {parsedData.length} Questions
              </Button>
            )}
          </VStack>

          {parsedData && parsedData.length > 0 && (
            <Box mt={6}>
              <Text fontSize="xs" fontWeight="bold" color={textMuted} mb={2} textTransform="uppercase">Preview</Text>
              <Box overflowX="auto" border="1px solid" borderColor={cardBorder} borderRadius="md">
                <Table variant="simple" size="sm">
                  <Thead bg="blackAlpha.50">
                    <Tr>
                      <Th>Dept</Th>
                      <Th>Topic</Th>
                      <Th>Question</Th>
                      <Th>Correct</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {parsedData.slice(0, 3).map((row, i) => (
                      <Tr key={i}>
                        <Td fontSize="xs">{row.Department || row.department}</Td>
                        <Td fontSize="xs">{row.Topic || row.topic}</Td>
                        <Td fontSize="xs">{(row.Question || row.questionText)?.substring(0, 30)}...</Td>
                        <Td fontSize="xs" color="green.500" fontWeight="bold">{row['Correct Answer'] || row.correctAnswer}</Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </Box>
              {parsedData.length > 3 && <Text mt={2} fontSize="xs" color={textMuted} textAlign="center">Showing first 3 of {parsedData.length} rows</Text>}
            </Box>
          )}
        </Box>

        {/* Leaderboard Column */}
        <Box bg={cardBg} border="1px solid" borderColor={cardBorder} borderRadius="2xl" p={6} boxShadow="sm">
          <Flex align="center" gap={3} mb={6}>
            <Box p={3} bg="yellow.50" borderRadius="xl" color="yellow.500">
              <FaTrophy size={20} />
            </Box>
            <Heading size="md" color={textDark}>Global Leaderboard</Heading>
          </Flex>

          {isLoadingLeaderboard ? (
            <Text>Loading...</Text>
          ) : leaderboard.length === 0 ? (
            <Text color={textMuted}>No scores available yet.</Text>
          ) : (
            <Box overflowX="auto">
              <Table variant="simple" size="sm">
                <Thead>
                  <Tr>
                    <Th>Rank</Th>
                    <Th>Employee</Th>
                    <Th>Dept</Th>
                    <Th isNumeric>Score</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {leaderboard.map((user, idx) => (
                    <Tr key={user.userId}>
                      <Td>
                        {idx === 0 && <Icon as={FaMedal} color="yellow.400" mr={2} />}
                        {idx === 1 && <Icon as={FaMedal} color="gray.400" mr={2} />}
                        {idx === 2 && <Icon as={FaMedal} color="orange.400" mr={2} />}
                        {idx + 1}
                      </Td>
                      <Td fontWeight="bold" color={textDark}>{user.name}</Td>
                      <Td fontSize="xs">{user.department}</Td>
                      <Td isNumeric fontWeight="bold" color="purple.500">{user.totalScore}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
          )}
        </Box>

      </Grid>

      {/* Admin Quizzes List */}
      <Box mt={8} bg={cardBg} border="1px solid" borderColor={cardBorder} borderRadius="2xl" p={6} boxShadow="sm">
        <Heading size="md" color={textDark} mb={6}>Uploaded Quizzes</Heading>
        {isLoadingQuizzes ? (
          <Text color={textMuted}>Loading quizzes...</Text>
        ) : adminQuizzes.length === 0 ? (
          <Text color={textMuted}>No quizzes uploaded yet.</Text>
        ) : (
          <Box overflowX="auto">
            <Table variant="simple" size="sm">
              <Thead>
                <Tr>
                  <Th>Title</Th>
                  <Th>Department</Th>
                  <Th>Created At</Th>
                  <Th>Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {adminQuizzes.map((quiz) => (
                  <Tr key={quiz._id}>
                    <Td fontWeight="bold" color={textDark}>{quiz.title}</Td>
                    <Td fontSize="xs">{quiz.department}</Td>
                    <Td fontSize="xs">{new Date(quiz.createdAt).toLocaleDateString()}</Td>
                    <Td>
                      <Flex gap={2}>
                        <Button size="xs" colorScheme="blue" leftIcon={<FaEye />} onClick={() => navigate(`/lna-quiz/${quiz._id}`)}>
                          View
                        </Button>
                        <Button size="xs" colorScheme="red" leftIcon={<FaTrash />} onClick={() => handleDeleteQuiz(quiz._id)}>
                          Delete
                        </Button>
                      </Flex>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default UploadLnaQuiz;

/* eslint-disable */
import React, { useState } from 'react';
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  Button,
  Text,
  Slider,
  SliderTrack,
  SliderFilledTrack,
  SliderThumb,
  SliderMark,
  VStack,
  useToast,
  useColorModeValue,
  Icon,
  Heading,
  Box
} from '@chakra-ui/react';
import { FaGraduationCap } from 'react-icons/fa';
import axios from 'axios';

const PostCourseSurvey = ({ isOpen, onClose, enrollmentId, onComplete }) => {
  const [score, setScore] = useState(50);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const bgModal = useColorModeValue("white", "gray.800");
  const textColor = useColorModeValue("gray.600", "gray.300");

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      await axios.post(`${process.env.REACT_APP_API_URL}/api/lna/post-course`, {
        enrollmentId,
        difficultyScore: score
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast({
        title: "Feedback Saved",
        description: "Thank you! Your feedback helps us improve the curriculum.",
        status: "success",
        duration: 3000,
      });
      onClose();
      if (onComplete) onComplete();
    } catch (err) {
      toast({
        title: "Error saving feedback",
        status: "error",
        duration: 3000,
      });
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} closeOnOverlayClick={false} size="lg" isCentered>
      <ModalOverlay backdropFilter="blur(5px)" bg="blackAlpha.600" />
      <ModalContent bg={bgModal} borderRadius="3xl" p={6} boxShadow="2xl">
        <ModalHeader textAlign="center">
          <Icon as={FaGraduationCap} w={12} h={12} color="green.500" mb={4} />
          <Heading size="lg" mb={2}>Course Completed!</Heading>
          <Text fontSize="md" color={textColor} fontWeight="normal">
            Before you grab your certificate, how difficult did you find this material to master?
          </Text>
        </ModalHeader>
        <ModalBody py={8}>
          <Box pt={6} pb={2}>
            <Slider 
              aria-label='slider-ex-6' 
              defaultValue={50} 
              min={0} 
              max={100} 
              step={10}
              onChange={(val) => setScore(val)}
            >
              <SliderMark value={0} mt='4' ml='-2.5' fontSize='xs' fontWeight="bold" color="green.500">
                Too Easy
              </SliderMark>
              <SliderMark value={50} mt='4' ml='-2.5' fontSize='xs' fontWeight="bold" color="blue.500">
                Just Right
              </SliderMark>
              <SliderMark value={100} mt='4' ml='-10' fontSize='xs' fontWeight="bold" color="red.500">
                Very Difficult
              </SliderMark>
              <SliderMark
                value={score}
                textAlign='center'
                bg='purple.500'
                color='white'
                mt='-10'
                ml='-5'
                w='10'
                borderRadius="md"
                fontWeight="bold"
              >
                {score}
              </SliderMark>
              <SliderTrack bg='gray.200' h={3} borderRadius="full">
                <SliderFilledTrack bgGradient="linear(to-r, green.400, yellow.400, red.400)" />
              </SliderTrack>
              <SliderThumb boxSize={6} bg="white" border="2px solid" borderColor="purple.500" />
            </Slider>
          </Box>
        </ModalBody>
        <ModalFooter justify="center" mt={8}>
          <Button 
            w="full"
            bgGradient="linear(to-r, purple.500, blue.500)"
            color="white"
            borderRadius="xl"
            h="50px"
            fontSize="lg"
            isLoading={loading}
            onClick={handleSubmit}
            _hover={{ bgGradient: "linear(to-r, purple.600, blue.600)", transform: "translateY(-2px)" }}
            transition="all 0.2s"
          >
            Submit & Get Certificate
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default PostCourseSurvey;

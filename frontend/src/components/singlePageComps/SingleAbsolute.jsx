/* eslint-disable */
import { Box, Image, Text, VStack, Divider, Button, HStack, useColorModeValue } from "@chakra-ui/react";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const SingleAbsolute = ({ props }) => {
  const [random, setRandom] = useState(0);

  const { onOpen, price, img } = props;
  
  const widgetBg = useColorModeValue("white", "gray.800");
  const textColor = useColorModeValue("gray.800", "gray.100");
  const subTextColor = useColorModeValue("gray.600", "gray.400");
  const borderColor = useColorModeValue("gray.200", "gray.600");
  const buttonBg = useColorModeValue("blue.600", "blue.500");
  const buttonHoverBg = useColorModeValue("blue.700", "blue.400");
  const enrolledBg = useColorModeValue("green.50", "rgba(72, 187, 120, 0.1)");
  const enrolledTextColor = useColorModeValue("green.700", "green.200");

  function handlePayment() {
    onOpen();
  }
  useEffect(()=>{
   setRandom( (Math.random()*20).toFixed())
  },[])


  return (
    <Box 
      bg={widgetBg} 
      color={textColor} 
      borderWidth="1px" 
      borderColor={borderColor} 
      borderRadius="xl" 
      overflow="hidden" 
      boxShadow="lg" 
      maxW={{ base: "100%", xl: "280px" }}
    >
      <Box>
        <Image src={img} w="full" objectFit="cover" />
      </Box>
      <Divider borderColor={borderColor} />
      
      <Box px={6} py={4}>
        <Text fontWeight="bold" fontFamily="serif" fontSize="lg" lineHeight="tight" mb={2}>
          Subscribe to SkillUp's top training modules
        </Text>
        <Text fontSize="xs" color={subTextColor} mb={4}>
          Master new skills with this expert-led corporate training module.
        </Text>
        
        {!props.isEnrolled ? (
          <>
            <Button 
              w="full" 
              bg={buttonBg} 
              color="white" 
              _hover={{ bg: buttonHoverBg }} 
              onClick={onOpen}
              mb={4}
            >
              Enroll Now
            </Button>
            <VStack spacing={1}>
              <Text fontSize="10px" fontWeight="bold" color="green.500">Free for Employees</Text>
              <Text fontSize="9px" color={subTextColor}>Sponsored by Corporate Sector</Text>
            </VStack>
          </>
        ) : (
          <Box textAlign="center" py={4} bg={enrolledBg} borderRadius="md" border="1px solid" borderColor="green.500" my={4}>
            <Text fontWeight="bold" color={enrolledTextColor}>You are enrolled!</Text>
            <Text fontSize="xs" color={enrolledTextColor} fontWeight="500">Happy Learning</Text>
          </Box>
        )}

        <VStack spacing={1} mt={6} pt={4} borderTop="1px solid" borderColor={borderColor} align="flex-start" fontSize="xs" color={subTextColor}>
          <Text>✓ 100% Online & Flexible</Text>
          <Text>✓ Earn a Company Certificate</Text>
          <Text>✓ Mobile & Desktop Access</Text>
        </VStack>

        <HStack spacing={4} justify="center" mt={6} fontSize="11px" fontWeight="bold" color={subTextColor}>
          <Link to='' style={{ textDecoration: 'underline' }}>Share</Link>
          <Link to='' style={{ textDecoration: 'underline' }}>Gift this course</Link>
          <Link to='' style={{ textDecoration: 'underline' }}>Apply Coupon</Link>
        </HStack>
      </Box>
    </Box>
  );
};

export default SingleAbsolute;

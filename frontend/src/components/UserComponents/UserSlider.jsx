/* eslint-disable */
import { Box, Flex, Heading, Text, Badge, Button, Grid } from "@chakra-ui/react";
import React, { useEffect, useState } from "react";
import { FaGraduationCap, FaChevronLeft, FaChevronRight, FaTrophy, FaLightbulb, FaBriefcase } from "react-icons/fa";
import { Rocket } from "lucide-react";

const UserSlider = () => {
  const slides = [
    {
      title: "Collaborative Training Hub",
      tag: "SkillUp Growth",
      description: "Empowering ERAM Group departments to connect, share expertise, and synchronize professional compliance goals seamlessly across global branches.",
      icon: <FaGraduationCap size="32" />,
      gradient: "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)"
    },
    {
      title: "Structured Internal Credentials",
      tag: "Career Paths",
      description: "Advance your technical and managerial career using tailored internal learning modules mapped directly to our annual HR evaluations.",
      icon: <FaBriefcase size="32" />,
      gradient: "linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)"
    },
    {
      title: "Continuous Innovation & Insights",
      tag: "Next-Gen Skills",
      description: "Unlocking access to top industry certifications, AI-assisted learning assistants, and cross-functional technical compliance training.",
      icon: <FaLightbulb size="32" />,
      gradient: "linear-gradient(135deg, #10b981 0%, #059669 100%)"
    }
  ];

  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  useEffect(() => {
    const interval = setInterval(handleNext, 6000);
    return () => clearInterval(interval);
  }, []);

  const slide = slides[currentIndex];

  return (
    <Box px={{ base: 4, md: 12 }} pt={6} w="full">
      <Box
        className="glass-card"
        p={{ base: 8, md: 10 }}
        borderRadius="3xl"
        bg="rgba(255, 255, 255, 0.45)"
        border="1px solid rgba(255, 255, 255, 0.5)"
        boxShadow="var(--shadow-premium)"
        backdropFilter="blur(20px)"
        position="relative"
        overflow="hidden"
      >
        {/* Decorative Blurred Gradient Light in Card */}
        <Box 
          position="absolute"
          top="-20%"
          right="-10%"
          w="400px"
          h="400px"
          bg="radial-gradient(circle, rgba(37, 99, 235, 0.08) 0%, rgba(255, 255, 255, 0) 70%)"
          zIndex={0}
          pointerEvents="none"
        />

        <Grid templateColumns={{ base: "1fr", lg: "1.4fr 1fr" }} gap={8} align="center" position="relative" zIndex={1}>
          {/* Left Text Column */}
          <Flex direction="column" justify="center" align="flex-start" textAlign="left" gap={4}>
            <Badge 
              colorScheme="blue" 
              variant="solid" 
              px={3} 
              py={1} 
              borderRadius="full" 
              fontSize="9px" 
              fontWeight="800"
              letterSpacing="1px"
              textTransform="uppercase"
              display="inline-flex"
              alignItems="center"
              gap={1.5}
            >
              <Rocket size={11} /> {slide.tag}
            </Badge>
            
            <Heading
              fontSize={{ base: "2xl", md: "4xl" }}
              fontWeight="850"
              color="gray.800"
              lineHeight="1.15"
              letterSpacing="-1px"
            >
              {slide.title}
            </Heading>
            
            <Text fontSize={{ base: "sm", md: "md" }} color="var(--text-muted)" lineHeight="1.6" maxW="600px">
              {slide.description}
            </Text>

            <Flex gap={3} mt={4} align="center">
              <Button
                variant="outline"
                borderColor="rgba(0,0,0,0.06)"
                bg="white"
                borderRadius="full"
                w="44px"
                h="44px"
                p={0}
                boxShadow="var(--shadow-sm)"
                _hover={{ bg: "gray.50" }}
                onClick={handlePrevious}
              >
                <FaChevronLeft size="12" color="gray" />
              </Button>
              
              {/* Dot Indicators */}
              <Flex gap={2}>
                {slides.map((_, i) => (
                  <Box
                    key={i}
                    w={i === currentIndex ? "24px" : "8px"}
                    h="8px"
                    borderRadius="full"
                    bg={i === currentIndex ? "var(--primary)" : "gray.300"}
                    transition="all 0.3s"
                    cursor="pointer"
                    onClick={() => setCurrentIndex(i)}
                  />
                ))}
              </Flex>

              <Button
                variant="outline"
                borderColor="rgba(0,0,0,0.06)"
                bg="white"
                borderRadius="full"
                w="44px"
                h="44px"
                p={0}
                boxShadow="var(--shadow-sm)"
                _hover={{ bg: "gray.50" }}
                onClick={handleNext}
              >
                <FaChevronRight size="12" color="gray" />
              </Button>
            </Flex>
          </Flex>

          {/* Right Visual Dashboard Widget Column */}
          <Flex justify="center" align="center" w="full">
            <Box
              w="full"
              maxW="380px"
              h="220px"
              borderRadius="2xl"
              background={slide.gradient}
              p={6}
              position="relative"
              color="white"
              boxShadow="0 15px 35px rgba(0,0,0,0.12)"
              className="hover-lift"
            >
              {/* Decorative Vector Logo Ring */}
              <Box 
                position="absolute" 
                top="-15%" 
                right="-15%" 
                w="150px" 
                h="150px" 
                borderRadius="full" 
                border="25px solid rgba(255, 255, 255, 0.05)" 
              />
              
              <Flex direction="column" justify="space-between" h="full">
                <Flex justify="space-between" align="start">
                  <Flex w="52px" h="52px" borderRadius="xl" bg="rgba(255,255,255,0.15)" backdropFilter="blur(5px)" align="center" justify="center">
                    {slide.icon}
                  </Flex>
                  <Flex align="center" gap={1.5} bg="rgba(255,255,255,0.2)" backdropFilter="blur(5px)" px={3} py={1} borderRadius="full" fontSize="10px" fontWeight="800">
                    <FaTrophy size="10" />
                    <Text>COMPLIANCE APPROVED</Text>
                  </Flex>
                </Flex>

                <Box>
                  <Text fontSize="10px" fontWeight="700" opacity={0.8} letterSpacing="1px" textTransform="uppercase">ERAM Enterprise Standard</Text>
                  <Heading size="md" fontWeight="800" mt={0.5} letterSpacing="-0.5px">Level 4 Performance Roster</Heading>
                </Box>
              </Flex>
            </Box>
          </Flex>
        </Grid>
      </Box>
    </Box>
  );
};

export default UserSlider;

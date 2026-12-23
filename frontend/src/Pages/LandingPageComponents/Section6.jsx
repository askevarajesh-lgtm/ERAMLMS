/* eslint-disable */
import { Button, Flex, Text, Box, Grid, Badge } from "@chakra-ui/react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { FaAward, FaUsers, FaArrowRight } from "react-icons/fa";
import { TrendingUp } from "lucide-react";

const Section6 = () => {
  const navigate = useNavigate();
  return (
    <Flex
      my={10}
      mx={{ base: 4, md: 12 }}
      className="glass-card"
      p={{ base: 8, md: 16 }}
      borderRadius="3xl"
      bg="rgba(255, 255, 255, 0.45)"
      border="1px solid rgba(255, 255, 255, 0.6)"
      boxShadow="var(--shadow-premium)"
      backdropFilter="blur(20px)"
      direction={{ base: "column", lg: "row" }}
      gap={12}
      align="center"
    >
      {/* Metrics Columns - Pure CSS dashboard visuals replacing hardcoded image */}
      <Flex 
        flex={1} 
        w="full"
        direction="column" 
        gap={6}
      >
        <Grid templateColumns="repeat(2, 1fr)" gap={6}>
          <Box 
            bg="rgba(255,255,255,0.7)" 
            p={6} 
            borderRadius="2xl" 
            border="1px solid rgba(255,255,255,0.8)" 
            boxShadow="var(--shadow-sm)"
            className="hover-lift"
          >
            <Text fontSize="4xl" fontWeight="900" className="text-gradient">87%</Text>
            <Text fontSize="xs" fontWeight="800" color="gray.700" mt={1}>Direct Career Benefit</Text>
            <Text fontSize="10px" color="gray.400" mt={1}>Reported tangible promo & growth rate</Text>
          </Box>

          <Box 
            bg="rgba(255,255,255,0.7)" 
            p={6} 
            borderRadius="2xl" 
            border="1px solid rgba(255,255,255,0.8)" 
            boxShadow="var(--shadow-sm)"
            className="hover-lift"
          >
            <Text fontSize="4xl" fontWeight="900" color="blue.500">94%</Text>
            <Text fontSize="xs" fontWeight="800" color="gray.700" mt={1}>Skills Compliance</Text>
            <Text fontSize="10px" color="gray.400" mt={1}>Successfully certified departments</Text>
          </Box>
        </Grid>

        <Box 
          bg="rgba(255,255,255,0.7)" 
          p={6} 
          borderRadius="2xl" 
          border="1px solid rgba(255,255,255,0.8)" 
          boxShadow="var(--shadow-sm)"
          className="hover-lift"
        >
          <Flex align="center" gap={4}>
            <Flex w="50px" h="50px" borderRadius="xl" bg="purple.50" align="center" justify="center" color="purple.500">
              <FaAward size="24" />
            </Flex>
            <Box>
              <Text fontSize="sm" fontWeight="800" color="gray.850">Certified Standard</Text>
              <Text fontSize="xs" color="gray.500" mt={0.5}>Mapped directly to annual HR evaluation metrics</Text>
            </Box>
          </Flex>
        </Box>
      </Flex>

      {/* Description Columns */}
      <Flex
        flex={1.2}
        direction="column"
        gap={6}
        justify="center"
      >
        <Box>
          <Badge 
            colorScheme="blue" 
            variant="solid" 
            px={3} 
            py={1} 
            borderRadius="full" 
            fontSize="10px" 
            fontWeight="800"
            letterSpacing="0.5px"
            textTransform="uppercase"
            mb={4}
            display="inline-flex"
            alignItems="center"
            gap={1.5}
          >
            <TrendingUp size={12} /> Proven Impact
          </Badge>
          <Text
            fontSize={{ base: "3xl", md: "4xl" }}
            fontWeight="850"
            lineHeight="1.1"
            letterSpacing="-1.5px"
            color="gray.800"
          >
            Driving Success at <br />
            <Text as="span" style={{ color: "#1e3a8a" }}>ERAM </Text>
            <Text as="span" className="text-gradient">SkillUp</Text>
          </Text>
        </Box>

        <Text
          fontSize={{ base: "sm", md: "md" }}
          color="var(--text-muted)"
          lineHeight="1.6"
        >
          According to the latest compliance and corporate learning outcomes reports, <b>an impressive 87% of our team members reported immediate work benefits</b> after completing their assigned paths. 
          This includes noticeable process efficiency improvements, higher cross-functional versatility, and smoother transitions into specialized technical divisions. 
          Our internal curriculum directly prepares our enterprise to exceed quality standards.
        </Text>

        <Flex mt={2}>
          <Button
            className="premium-gradient hover-lift"
            color="white"
            rightIcon={<FaArrowRight />}
            px={8}
            py={6}
            borderRadius="full"
            fontWeight="700"
            fontSize="sm"
            onClick={() => window.alert("Please access the LMS directly from your HCM Dashboard.")}
            _hover={{ transform: "translateY(-2px)", boxShadow: "0 10px 25px rgba(37,99,235,0.25)" }}
          >
            Access Roster Catalog
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
};

export default Section6;

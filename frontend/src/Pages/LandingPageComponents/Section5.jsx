import { Flex, Grid, Text, Box, Badge } from "@chakra-ui/react";
import React from "react";
import { FaLaptopCode, FaChartBar, FaLock, FaUserTie, FaMoneyCheckAlt, FaBullhorn, FaCalculator, FaLanguage } from "react-icons/fa";
import { BookOpen } from "lucide-react";

const Section5 = () => {
  const pillars = [
    {
      title: "Data Science & AI",
      count: "18 Active Modules",
      icon: <FaChartBar size="22" />,
      gradient: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
      color: "blue.500"
    },
    {
      title: "Business & Strategy",
      count: "24 Active Modules",
      icon: <FaUserTie size="22" />,
      gradient: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
      color: "orange.500"
    },
    {
      title: "Software Engineering",
      count: "32 Active Modules",
      icon: <FaLaptopCode size="22" />,
      gradient: "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)",
      color: "purple.500"
    },
    {
      title: "Cybersecurity & IT",
      count: "15 Active Modules",
      icon: <FaLock size="22" />,
      gradient: "linear-gradient(135deg, #ec4899 0%, #be185d 100%)",
      color: "pink.500"
    },
    {
      title: "Finance & Accounting",
      count: "12 Active Modules",
      icon: <FaMoneyCheckAlt size="22" />,
      gradient: "linear-gradient(135deg, #10b981 0%, #047857 100%)",
      color: "emerald.500"
    },
    {
      title: "Marketing & Relations",
      count: "10 Active Modules",
      icon: <FaBullhorn size="22" />,
      gradient: "linear-gradient(135deg, #eab308 0%, #a16207 100%)",
      color: "amber.500"
    },
    {
      title: "Quantitative Analytics",
      count: "8 Active Modules",
      icon: <FaCalculator size="22" />,
      gradient: "linear-gradient(135deg, #14b8a6 0%, #0f766e 100%)",
      color: "teal.500"
    },
    {
      title: "Corporate Languages",
      count: "6 Active Modules",
      icon: <FaLanguage size="22" />,
      gradient: "linear-gradient(135deg, #6366f1 0%, #4338ca 100%)",
      color: "indigo.500"
    }
  ];

  return (
    <Flex
      direction="column"
      py={20}
      px={{ base: 6, md: 12 }}
      gap={12}
      w="full"
      position="relative"
    >
      <Box>
        <Badge 
          colorScheme="purple" 
          variant="subtle" 
          px={3} 
          py={1} 
          borderRadius="full" 
          fontSize="10px" 
          fontWeight="800"
          letterSpacing="0.5px"
          textTransform="uppercase"
          mb={3}
          display="inline-flex"
          alignItems="center"
          gap={1.5}
        >
          <BookOpen size={12} /> Internal Curriculum
        </Badge>
        <Text
          fontSize={{ base: "3xl", md: "4xl" }}
          fontWeight="850"
          letterSpacing="-1.5px"
          color="gray.800"
        >
          Explore Corporate Training Pillars
        </Text>
        <Text fontSize="sm" color="gray.500" mt={1}>
          Standardized learning tracks mapped to departments and performance metrics
        </Text>
      </Box>

      <Grid
        w="full"
        templateColumns={{
          base: "1fr",
          sm: "repeat(2, 1fr)",
          md: "repeat(2, 1fr)",
          lg: "repeat(4, 1fr)",
        }}
        gap={6}
      >
        {pillars.map((pillar, idx) => (
          <Flex
            key={idx}
            className="glass-card hover-lift"
            w="full"
            h="110px"
            p={5}
            gap={4}
            borderRadius="2xl"
            bg="rgba(255, 255, 255, 0.45)"
            border="1px solid rgba(255, 255, 255, 0.5)"
            boxShadow="var(--shadow-md)"
            align="center"
          >
            {/* Classy Gradient Icon Circle */}
            <Flex 
              w="50px" 
              h="50px" 
              borderRadius="xl" 
              bg={pillar.color}
              background={pillar.gradient}
              align="center" 
              justify="center" 
              color="white"
              boxShadow="0 4px 15px rgba(0,0,0,0.06)"
              flexShrink={0}
            >
              {pillar.icon}
            </Flex>
            
            <Flex direction="column" justify="center">
              <Text 
                fontSize="sm" 
                fontWeight="800" 
                color="gray.850"
                lineHeight="1.2"
                letterSpacing="-0.2px"
              >
                {pillar.title}
              </Text>
              <Text
                fontSize="11px"
                color="var(--text-muted)"
                fontWeight="700"
                mt={1}
                letterSpacing="0.2px"
              >
                {pillar.count}
              </Text>
            </Flex>
          </Flex>
        ))}
      </Grid>
    </Flex>
  );
};

export default Section5;

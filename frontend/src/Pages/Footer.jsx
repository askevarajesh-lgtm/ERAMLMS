import React from "react";
import { Box, Grid, Heading, Link, Flex, Text } from "@chakra-ui/react";
import { FaGraduationCap, FaShieldAlt, FaEnvelope, FaGlobe } from "react-icons/fa";

const Footer = () => {
  return (
    <Box 
      px={{ base: 4, md: 12 }} 
      pb={10} 
      pt={6} 
      w="full"
      mt={12}
    >
      <Flex
        className="glass-card"
        p={{ base: 8, md: 12 }}
        borderRadius="3xl"
        bg="rgba(255, 255, 255, 0.45)"
        border="1px solid rgba(255, 255, 255, 0.5)"
        boxShadow="var(--shadow-premium)"
        backdropFilter="blur(20px)"
        direction="column"
        gap={10}
      >
        <Grid
          templateColumns={{
            base: "1fr",
            md: "repeat(2, 1fr)",
            lg: "repeat(3, 1fr)",
          }}
          gap={10}
        >
          {/* Column 1: Corporate Overview & ERAM Logo */}
          <Flex direction="column" gap={4}>
            <Flex align="center">
              <svg width="32" height="32" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '10px' }}>
                <circle cx="50" cy="50" r="45" stroke="url(#eramGradFooter)" strokeWidth="8" fill="none" />
                <path d="M25 50C25 35 37.5 22.5 52.5 22.5C67.5 22.5 75 35 75 50C75 65 62.5 77.5 47.5 77.5C32.5 77.5 25 65 25 50Z" fill="url(#eramGradFooter)" opacity="0.8" />
                <path d="M35 50C35 42 41 36 48.5 36C56 36 65 42 65 50C65 58 59 64 51.5 64C44 64 35 58 35 50Z" fill="#ffffff" />
                <defs>
                  <linearGradient id="eramGradFooter" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#1e3a8a" />
                    <stop offset="0.5" stopColor="#2563eb" />
                    <stop offset="1" stopColor="#0ea5e9" />
                  </linearGradient>
                </defs>
              </svg>
              <Text
                fontSize="2xl"
                fontWeight="850"
                letterSpacing="-1px"
                display="flex"
                alignItems="center"
              >
                <span style={{ color: "#1e3a8a", marginRight: "4px" }}>ERAM</span>
                <span className="text-gradient">SkillUp</span>
              </Text>
            </Flex>
            <Text fontSize="xs" color="var(--text-muted)" lineHeight="1.6" maxW="320px">
              SkillUp is the official unified training, onboarding, and continuous learning catalog for 
              <b> ERAM Group</b> operations. We aim to equip all employees with top-tier tools for continuous professional development.
            </Text>
          </Flex>

          {/* Column 2: Internal Resources */}
          <Flex direction="column" gap={4}>
            <Heading as="h6" size="xs" fontWeight="800" color="gray.700" letterSpacing="0.5px" textTransform="uppercase">
              Internal Resources
            </Heading>
            <Flex direction="column" gap={2.5}>
              <Link href="/home" fontSize="xs" color="gray.500" fontWeight="600" _hover={{ color: "var(--primary)" }}>
                Employee Dashboard
              </Link>
              <Link href="/profile" fontSize="xs" color="gray.500" fontWeight="600" _hover={{ color: "var(--primary)" }}>
                Personal Profile
              </Link>
              <Link href="/login" fontSize="xs" color="gray.500" fontWeight="600" _hover={{ color: "var(--primary)" }}>
                System Access Roster
              </Link>

            </Flex>
          </Flex>

          {/* Column 3: Corporate Integrity & Support */}
          <Flex direction="column" gap={4}>
            <Heading as="h6" size="xs" fontWeight="800" color="gray.700" letterSpacing="0.5px" textTransform="uppercase">
              Ethics & Compliance
            </Heading>
            <Flex direction="column" gap={2.5}>
              <Flex align="center" gap={2} fontSize="xs" color="gray.500">
                <FaShieldAlt />
                <Text fontWeight="600">Privacy & Internal Security Policies</Text>
              </Flex>
              <Flex align="center" gap={2} fontSize="xs" color="gray.500">
                <FaGraduationCap />
                <Text fontWeight="600">Professional Code of Conduct</Text>
              </Flex>
              <Flex align="center" gap={2} fontSize="xs" color="gray.500">
                <FaEnvelope />
                <Text fontWeight="600">IT Help Desk & Roster Support</Text>
              </Flex>
              <Flex align="center" gap={2} fontSize="xs" color="gray.500">
                <FaGlobe />
                <Text fontWeight="600">ERAM Group Global Portal</Text>
              </Flex>
            </Flex>
          </Flex>
        </Grid>

        {/* Bottom Bar */}
        <Flex
          pt={6}
          borderTop="1px solid rgba(0,0,0,0.05)"
          direction={{ base: "column", sm: "row" }}
          justify="space-between"
          align="center"
          gap={4}
        >
          <Text fontSize="11px" fontWeight="600" color="gray.400">
            © {new Date().getFullYear()} ERAM Group. All rights reserved. ERAM SkillUp Corporate LMS.
          </Text>
          <Text fontSize="11px" fontWeight="700" color="var(--primary)" letterSpacing="0.5px" textTransform="uppercase">
            INTERNAL ENTERPRISE USE ONLY ● CONFIDENTIAL
          </Text>
        </Flex>
      </Flex>
    </Box>
  );
};

export default Footer;

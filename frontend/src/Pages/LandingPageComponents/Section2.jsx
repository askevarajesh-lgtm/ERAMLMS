/* eslint-disable */
import { Flex, Text, Box, Grid } from "@chakra-ui/react";

const Section2 = () => {
  const clients = [
    { name: "Stanford University", type: "Academy" },
    { name: "Google Cloud", type: "Technology" },
    { name: "University of Michigan", type: "Academy" },
    { name: "IBM Enterprise", type: "Technology" },
    { name: "Imperial College", type: "Academy" },
    { name: "Duke University", type: "Academy" },
    { name: "Penn State", type: "Academy" },
    { name: "Illinois Tech", type: "Technology" }
  ];

  return (
    <Flex
      direction="column"
      gap={8}
      py={16}
      px={8}
      justifyContent="center"
      alignItems="center"
      position="relative"
      w="full"
    >
      <Text
        fontSize={{ base: "lg", md: "xl" }}
        fontWeight="700"
        color="var(--text-muted)"
        letterSpacing="0.5px"
        textTransform="uppercase"
        textAlign="center"
      >
        Trusted by internal experts, academies, and departments globally
      </Text>
      
      <Grid 
        templateColumns={{ 
          base: "repeat(2, 1fr)", 
          sm: "repeat(3, 1fr)", 
          md: "repeat(4, 1fr)", 
          lg: "repeat(8, 1fr)" 
        }} 
        gap={4}
        maxW="1400px"
        w="full"
      >
        {clients.map((client, idx) => (
          <Flex 
            key={idx}
            className="glass-card hover-lift"
            justify="center"
            align="center"
            direction="column"
            p={5}
            h="90px"
            borderRadius="2xl"
            bg="rgba(255,255,255,0.4)"
            border="1px solid rgba(255,255,255,0.5)"
            boxShadow="var(--shadow-sm)"
            textAlign="center"
          >
            <Text 
              fontSize="xs" 
              fontWeight="800" 
              color="gray.700" 
              letterSpacing="-0.3px"
              lineHeight="1.2"
            >
              {client.name}
            </Text>
            <Text 
              fontSize="9px" 
              fontWeight="700" 
              color="var(--primary)" 
              mt={1}
              opacity={0.8}
              letterSpacing="0.5px"
              textTransform="uppercase"
            >
              {client.type}
            </Text>
          </Flex>
        ))}
      </Grid>
    </Flex>
  );
};

export default Section2;

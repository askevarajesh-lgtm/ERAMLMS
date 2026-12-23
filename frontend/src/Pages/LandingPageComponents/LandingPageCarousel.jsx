import React, { useEffect, useState } from "react";
import { Box, Heading, Text, Badge, Grid, useColorModeValue } from "@chakra-ui/react";
import { Flame } from "lucide-react";
import Card from "./Card";
import LoadingComponent from "../LoadingComponents/LoadingComponent";

const LandingPageCarousel = () => {
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState([]);
  const arr = [1, 2, 3, 4];

  useEffect(() => {
    const controller = new AbortController();
    const url = `${process.env.REACT_APP_API_URL}/api/courses`;
    setLoading(true);

    let token = "";
    try {
      token = JSON.parse(localStorage.getItem("user"))?.token || "";
    } catch {
      token = "";
    }
    const headers = {};
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    fetch(url, { headers, signal: controller.signal })
      .then((response) => {
        if (response.ok) {
          return response.json();
        } else {
          throw new Error("Error: " + response.status);
        }
      })
      .then((data) => {
        setCourse(data.course || []);
        setLoading(false);
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        console.warn("Unable to load courses:", error.message);
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const headingColor = useColorModeValue("gray.800", "white");
  const subColor = useColorModeValue("gray.500", "gray.400");

  return (
    <Box py={6} px={0} w="full" fontFamily="'Outfit', sans-serif">
      <Box mb={6}>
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
          mb={2.5}
          display="inline-flex"
          alignItems="center"
          gap={1.5}
        >
          <Flame size={12} />
          <span>Top Programs</span>
        </Badge>
        <Heading
          size="md"
          fontFamily="'Outfit', sans-serif"
          fontWeight="800"
          letterSpacing="-0.3px"
          color={headingColor}
        >
          Popular Training Modules
        </Heading>
        <Text fontSize="xs" color={subColor} mt={1}>
          Highly rated courses recommended for professional credentials and team compliance
        </Text>
      </Box>

      <Grid
        templateColumns={{ base: "1fr", md: "repeat(2, 1fr)", xl: "repeat(3, 1fr)", "2xl": "repeat(4, 1fr)" }}
        gap={5}
        w="full"
      >
        {!loading
          ? course?.map((el) => <Card {...el} key={el._id} />)
          : arr.map((el, i) => <LoadingComponent key={i} />)}
      </Grid>
    </Box>
  );
};

export default LandingPageCarousel;

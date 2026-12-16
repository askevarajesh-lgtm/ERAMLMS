/* eslint-disable */
import React, { useEffect, useState } from "react";
import { Box, Flex, Heading, Text, Badge, Spinner, useColorModeValue } from "@chakra-ui/react";
import { FolderOpen } from "lucide-react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "../../Pages/LandingPageComponents/LandingPageComponent.css";
import Card from "../../Pages/LandingPageComponents/Card";
import LoadingComponent from "../../Pages/LoadingComponents/LoadingComponent";
import axios from "axios";
import { FaBookmark } from "react-icons/fa";

const InProgressCarousel = () => {
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState([]);
  const arr = [1, 2, 3, 4];
  
  var settings = {
    swipe: true,
    dots: true,
    infinite: course.length > 4,
    speed: 500,
    slidesToShow: Math.min(course.length || 4, 4),
    slidesToScroll: 1,
    responsive: [
      {
        breakpoint: 1200,
        settings: {
          slidesToShow: Math.min(course.length || 4, 4),
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 1024,
        settings: {
          slidesToShow: Math.min(course.length || 3, 3),
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 800,
        settings: {
          slidesToShow: Math.min(course.length || 2, 2),
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 500,
        settings: {
          slidesToShow: 1,
          slidesToScroll: 1,
        },
      },
    ],
  };

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user || !user.userId) {
      setLoading(false);
      return;
    }
    const url = `${process.env.REACT_APP_API_URL}/api/auth/userCourse/${user.userId}`;

    axios
      .get(url, {
        headers: {
          Authorization: `Bearer ${user.token}`
        }
      })
      .then((res) => {
        setLoading(false);
        setCourse(res.data.course || []);
      })
      .catch((err) => {
        setLoading(false);
        console.error(err);
      });
  }, []);

  const headingColor = useColorModeValue("gray.800", "white");
  const subTextColor = useColorModeValue("gray.500", "gray.400");
  const emptyBg = useColorModeValue("rgba(255, 255, 255, 0.35)", "whiteAlpha.100");
  const emptyBorder = useColorModeValue("rgba(255, 255, 255, 0.45)", "whiteAlpha.200");

  return (
    <Flex direction="column" py={10} px={{ base: 4, md: 8 }} w="full">
      <Box mb={6} px={4}>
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
        >
          <Flex align="center" gap={1.5}>
            <FolderOpen size={12} />
            <span>Enrolled Modules</span>
          </Flex>
        </Badge>
        <Heading
          fontSize={{ base: "2xl", md: "3xl" }}
          fontWeight="850"
          letterSpacing="-1px"
          color={headingColor}
        >
          My Self-Enrolled Programs
        </Heading>
        <Text fontSize="xs" color={subTextColor} mt={0.5}>
          Courses you have personally subscribed to from the public catalog
        </Text>
      </Box>

      {loading ? (
        <Flex justify="center" py={12}>
          <Spinner size="md" color="purple.500" />
        </Flex>
      ) : course && course.length > 0 ? (
        <Box px={2}>
          <Slider {...settings}>
            {course.map((el) => <Card {...el} key={el._id} />)}
          </Slider>
        </Box>
      ) : (
        <Box px={4}>
          <Flex
            className="glass-card"
            p={10}
            borderRadius="2xl"
            bg={emptyBg}
            border="1px solid"
            borderColor={emptyBorder}
            boxShadow="var(--shadow-sm)"
            direction="column"
            align="center"
            justify="center"
            textAlign="center"
            gap={4}
            py={12}
          >
            <Flex w="56px" h="56px" borderRadius="2xl" bg="purple.50" align="center" justify="center" color="purple.500" boxShadow="var(--shadow-sm)">
              <FaBookmark size="22" />
            </Flex>
            <Box>
              <Text fontSize="md" fontWeight="800" color={headingColor}>No Self-Enrolled Courses</Text>
              <Text fontSize="xs" color={subTextColor} mt={1} maxW="450px" mx="auto" lineHeight="1.5">
                You haven't subscribed to any public courses yet. Browse the master catalog below to enroll in specialized tracks!
              </Text>
            </Box>
          </Flex>
        </Box>
      )}
    </Flex>
  );
};

export default InProgressCarousel;

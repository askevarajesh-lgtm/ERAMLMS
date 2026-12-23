import { Box, Flex, Text, Heading, Badge, Avatar, useColorModeValue } from "@chakra-ui/react";
import { Play, ArrowUpRight, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";

const Card = ({ title, category, description, _id, img, thumbnail, sections, teacher }) => {
  const displayImg = thumbnail || img;

  const cardBg = useColorModeValue("white", "#161428");
  const borderColor = useColorModeValue("rgba(15, 23, 42, 0.08)", "rgba(255, 255, 255, 0.08)");
  const cardHeadingColor = useColorModeValue("#111827", "#F3F4F6");
  const cardTextColor = useColorModeValue("#6B7280", "#9CA3AF");
  const footerBg = useColorModeValue("#F9FAFB", "rgba(255, 255, 255, 0.03)");

  const fallbackGradients = [
    "linear-gradient(135deg, #4F46E5 0%, #0EA5E9 100%)",
    "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)",
    "linear-gradient(135deg, #059669 0%, #0D9488 100%)",
    "linear-gradient(135deg, #D97706 0%, #E11D48 100%)",
  ];

  const charSum = (_id || "").split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const selectedGradient = fallbackGradients[charSum % fallbackGradients.length];
  const instructorName = teacher || "Eram Faculty";

  return (
    <Link to={`/course/${_id}`} style={{ display: "block", textDecoration: "none", height: "100%" }}>
      <Flex
        role="group"
        direction="column"
        h="100%"
        bg={cardBg}
        border="1px solid"
        borderColor={borderColor}
        borderRadius="2xl"
        boxShadow="0 4px 20px rgba(15, 23, 42, 0.04)"
        overflow="hidden"
        fontFamily="'Outfit', sans-serif"
        p={2.5}
        transition="all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
        _hover={{
          transform: "translateY(-5px)",
          boxShadow: "0 16px 36px rgba(107, 92, 231, 0.14)",
          borderColor: "purple.400",
        }}
      >
        {/* Inset Cover Media */}
        <Box w="full" h="164px" position="relative" overflow="hidden" borderRadius="xl">
          {displayImg ? (
            <Box
              bgImage={`url(${displayImg})`}
              bgSize="cover"
              bgPos="center"
              w="full"
              h="full"
              transition="transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)"
              _groupHover={{ transform: "scale(1.06)" }}
            />
          ) : (
            <Flex
              w="full"
              h="full"
              background={selectedGradient}
              position="relative"
              align="center"
              justify="center"
              p={5}
              textAlign="center"
            >
              <Box
                position="absolute"
                inset={0}
                opacity={0.18}
                backgroundImage="radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)"
                backgroundSize="16px 16px"
              />
              <Text
                position="relative"
                fontFamily="'Outfit', sans-serif"
                fontSize="lg"
                fontWeight="800"
                color="white"
                letterSpacing="-0.3px"
                noOfLines={2}
              >
                {title}
              </Text>
            </Flex>
          )}

          {/* Bottom-up vignette */}
          <Box
            position="absolute"
            inset={0}
            bg="linear-gradient(180deg, rgba(15,12,34,0.08) 0%, rgba(15,12,34,0.68) 100%)"
            pointerEvents="none"
          />

          {/* Top-left Category Pill */}
          <Badge
            position="absolute"
            top={3}
            left={3}
            bg="rgba(17, 15, 36, 0.72)"
            backdropFilter="blur(8px)"
            border="1px solid rgba(255,255,255,0.16)"
            color="white"
            px={2.5}
            py={1}
            borderRadius="lg"
            fontSize="10px"
            fontWeight="700"
            textTransform="uppercase"
            letterSpacing="0.5px"
          >
            {category || "Corporate"}
          </Badge>

          {/* Bottom-left Module Count Pill */}
          <Flex
            position="absolute"
            bottom={3}
            left={3}
            align="center"
            gap={1.5}
            bg="rgba(255, 255, 255, 0.16)"
            backdropFilter="blur(8px)"
            border="1px solid rgba(255,255,255,0.22)"
            color="white"
            px={2.5}
            py={1}
            borderRadius="full"
            fontSize="11px"
            fontWeight="700"
          >
            <BookOpen size={12} />
            <Text>{sections?.length || 0} Modules</Text>
          </Flex>

          {/* Bottom-right Play Button */}
          <Flex
            position="absolute"
            bottom={3}
            right={3}
            w="36px"
            h="36px"
            borderRadius="full"
            bg="white"
            color="#5B52D6"
            align="center"
            justify="center"
            boxShadow="0 6px 18px rgba(0, 0, 0, 0.25)"
            transition="transform 0.22s ease"
            _groupHover={{ transform: "scale(1.1)" }}
          >
            <Play size={14} fill="#5B52D6" />
          </Flex>
        </Box>

        {/* Body */}
        <Flex direction="column" justify="space-between" flex={1} px={2.5} pt={3.5} pb={2}>
          <Box mb={3}>
            <Heading
              as="h4"
              size="sm"
              fontFamily="'Outfit', sans-serif"
              fontWeight="800"
              color={cardHeadingColor}
              lineHeight="1.35"
              noOfLines={2}
              mb={1.5}
            >
              {title}
            </Heading>
            <Text fontSize="xs" color={cardTextColor} noOfLines={2} lineHeight="1.5">
              {description || "Structured corporate training module designed for role mastery."}
            </Text>
          </Box>

          <Flex
            justify="space-between"
            align="center"
            bg={footerBg}
            px={3}
            py={2}
            borderRadius="xl"
            fontSize="xs"
          >
            <Flex align="center" gap={2} minW={0}>
              <Avatar
                size="2xs"
                name={instructorName}
                bg="purple.500"
                color="white"
                fontWeight="700"
              />
              <Text fontWeight="600" color={cardTextColor} noOfLines={1}>
                {instructorName}
              </Text>
            </Flex>
            <Flex align="center" gap={1} fontWeight="700" color="purple.500" flexShrink={0}>
              <Text>Open</Text>
              <ArrowUpRight size={14} />
            </Flex>
          </Flex>
        </Flex>
      </Flex>
    </Link>
  );
};

export default Card;

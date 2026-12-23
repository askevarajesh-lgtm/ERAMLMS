import React from "react";
import { Box, Flex, Heading, Text, useColorMode, useColorModeValue } from "@chakra-ui/react";

const KPICard = ({
  accent,
  glowColor,
  iconBgColor,
  iconColor,
  icon: IconComp,
  title,
  value,
  subtext,
  ringPercent,
}) => {
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const cardBg = useColorModeValue("white", "var(--bg-surface, #161428)");
  const borderColor = useColorModeValue("#eef2f0", "var(--border-soft, rgba(255, 255, 255, 0.08))");
  const textDark = useColorModeValue("#0a2628", "var(--text-main, #EDE9FF)");
  const textMuted = useColorModeValue("#7a9c9f", "var(--text-muted, #9B98BC)");

  const r = 20;
  const circ = 2 * Math.PI * r;
  const offset = circ - ((ringPercent || 0) / 100) * circ;

  return (
    <Box
      bg={cardBg}
      p={5}
      borderRadius="2xl"
      border="1px solid"
      borderColor={borderColor}
      position="relative"
      overflow="hidden"
      boxShadow="0 4px 20px rgba(15, 23, 42, 0.04)"
      _hover={{ transform: "translateY(-3px)", boxShadow: "0 14px 30px rgba(15, 23, 42, 0.08)", borderColor: accent }}
      transition="all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
      fontFamily="'Outfit', sans-serif"
    >
      {/* Soft radial corner glow */}
      <Box
        position="absolute"
        top="-30px"
        right="-30px"
        w="110px"
        h="110px"
        borderRadius="full"
        bg={glowColor || accent}
        filter="blur(22px)"
        opacity={0.45}
        pointerEvents="none"
      />

      {/* Subtle background watermark icon */}
      {IconComp && (
        <Box
          position="absolute"
          bottom="-10px"
          right="10px"
          opacity={0.045}
          color={accent}
          pointerEvents="none"
        >
          <IconComp size={72} />
        </Box>
      )}

      <Flex justify="space-between" align="center" position="relative" zIndex={1} gap={2}>
        <Box minW={0}>
          <Flex align="center" gap={2} mb={2.5}>
            <Box w="8px" h="8px" borderRadius="full" bg={accent} flexShrink={0} />
            <Text fontSize="11px" fontWeight="700" color={textMuted} textTransform="uppercase" letterSpacing="0.7px">
              {title}
            </Text>
          </Flex>
          <Heading
            size="xl"
            fontFamily="'Outfit', sans-serif"
            fontWeight="800"
            color={textDark}
            letterSpacing="-0.8px"
            lineHeight="1"
            mb={1.5}
          >
            {value}
          </Heading>
          <Text fontSize="xs" fontWeight="600" color={textMuted}>
            {subtext}
          </Text>
        </Box>

        {typeof ringPercent === "number" ? (
          <Box position="relative" w="52px" h="52px" flexShrink={0}>
            <svg width="52" height="52" viewBox="0 0 52 52" style={{ transform: "rotate(-90deg)" }}>
              <circle cx="26" cy="26" r={r} fill="none" stroke={isDark ? "rgba(255,255,255,0.08)" : "#EEF2F6"} strokeWidth="5" />
              <circle
                cx="26"
                cy="26"
                r={r}
                fill="none"
                stroke={accent}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={offset}
                style={{ transition: "stroke-dashoffset 0.6s ease" }}
              />
            </svg>
            {IconComp && (
              <Flex position="absolute" inset={0} align="center" justify="center" color={iconColor || accent}>
                <IconComp size={16} />
              </Flex>
            )}
          </Box>
        ) : (
          IconComp && (
            <Flex
              w="46px"
              h="46px"
              borderRadius="xl"
              bg={iconBgColor}
              border="1px solid"
              borderColor={isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.03)"}
              color={iconColor || accent}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <IconComp size={20} />
            </Flex>
          )
        )}
      </Flex>
    </Box>
  );
};

export default KPICard;

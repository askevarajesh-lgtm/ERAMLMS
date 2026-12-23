import React from "react";
import { Box, Flex, Heading, Text } from "@chakra-ui/react";

/**
 * Consistent page header used across all management & analytics modules.
 */
const PageHeader = ({ icon, title, subtitle, actions, mb = 6, mt = 2 }) => {
  return (
    <Flex justify="space-between" align="center" mb={mb} mt={mt} wrap="wrap" gap={4}>
      <Flex align="center" gap={3.5}>
        {icon && (
          <Box
            p={3}
            bg="app.primaryTint"
            borderRadius="2xl"
            color="app.primary"
            display="flex"
            alignItems="center"
            justifyContent="center"
            flexShrink={0}
          >
            {icon}
          </Box>
        )}
        <Box>
          <Heading size="lg" fontWeight="900" letterSpacing="-0.5px" color="app.text">
            {title}
          </Heading>
          {subtitle && (
            <Text fontSize="sm" color="app.textMuted" fontWeight="500" mt={0.5}>
              {subtitle}
            </Text>
          )}
        </Box>
      </Flex>
      {actions && <Box>{actions}</Box>}
    </Flex>
  );
};

export default PageHeader;

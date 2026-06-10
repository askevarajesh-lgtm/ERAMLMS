import { Box, Flex, Input, Button, Text, useColorMode, useDisclosure, Switch, FormLabel, IconButton } from "@chakra-ui/react";
import React from "react";
import { Link } from "react-router-dom";
import { IoSearchCircleOutline } from "react-icons/io5";
import { AiOutlineQuestionCircle } from "react-icons/ai";
import { AiOutlineBell } from "react-icons/ai";
import Dropdown from "./UserComponents/Dropdown";
import { FaEnvelope } from "react-icons/fa";
import EmailOutboxDrawer from "./UserComponents/EmailOutboxDrawer";
const AdminNavTop = ({ handleSearch }) => {
  const { colorMode, toggleColorMode } = useColorMode();
  const { isOpen: isOutboxOpen, onOpen: onOutboxOpen, onClose: onOutboxClose } = useDisclosure();
  return (
    <Flex h="10vh" justifyContent={"space-between"} mt="15px">
      <Flex w={"60%"} align="center">
        <Link>
          <IoSearchCircleOutline
            style={{ fontSize: "7vh", color: "gray", marginTop: "3px" }}
          />
        </Link>
        <Box w={"50%"}>
          <Input
            placeholder="Search Anything"
            border={"none"}
            h={"8vh"}
            w="100%"
            onChange={handleSearch}
          />
        </Box>
      </Flex>

      <Flex align="center">
        <Flex align="center" mr={4}>
          <FormLabel htmlFor="admin-mode-switch" mb="0" mr={2} fontSize="sm" fontWeight="bold" cursor="pointer">
            {colorMode === "light" ? "🌙" : "☀️"}
          </FormLabel>
          <Switch
            id="admin-mode-switch"
            colorScheme="purple"
            isChecked={colorMode === "dark"}
            onChange={toggleColorMode}
          />
        </Flex>
        <IconButton
          aria-label="Simulated Outbox"
          icon={<FaEnvelope />}
          colorScheme="purple"
          variant="ghost"
          mr={3}
          fontSize="xl"
          onClick={onOutboxOpen}
          position="relative"
          _hover={{ transform: "scale(1.08)" }}
          transition="all 0.2s"
        />
        <Box>
          <Dropdown />
        </Box>
      </Flex>
      <EmailOutboxDrawer isOpen={isOutboxOpen} onClose={onOutboxClose} />
    </Flex>
  );
};

export default AdminNavTop;

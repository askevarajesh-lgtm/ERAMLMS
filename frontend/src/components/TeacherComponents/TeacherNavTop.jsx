import { Box, Input, InputGroup, InputLeftElement } from "@chakra-ui/react";
import React from "react";
import { Search } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

const TeacherNavTop = ({ handleSearch, placeholder }) => {
  const { t } = useLanguage();

  return (
    <Box mb={4}>
      <InputGroup maxW={{ base: "100%", md: "300px" }} size="sm">
        <InputLeftElement pointerEvents="none">
          <Search size={14} color="gray" />
        </InputLeftElement>
        <Input
          placeholder={placeholder || t("Search...")}
          borderRadius="xl"
          bg="app.surface"
          borderColor="app.border"
          color="app.text"
          _placeholder={{ color: "app.textMuted" }}
          onChange={handleSearch}
        />
      </InputGroup>
    </Box>
  );
};

export default TeacherNavTop;

import React, { useState } from "react";
import { Input, InputGroup, InputRightElement, IconButton } from "@chakra-ui/react";
import { Eye, EyeOff } from "lucide-react";

const PasswordInput = ({ size, ...props }) => {
  const [show, setShow] = useState(false);

  return (
    <InputGroup size={size}>
      <Input
        {...props}
        type={show ? "text" : "password"}
        pr="2.75rem"
      />
      <InputRightElement h="full">
        <IconButton
          aria-label={show ? "Hide password" : "Show password"}
          icon={show ? <EyeOff size={16} /> : <Eye size={16} />}
          size="sm"
          variant="ghost"
          color="app.textMuted"
          _hover={{ color: "app.text", bg: "transparent" }}
          onClick={() => setShow((prev) => !prev)}
          tabIndex={-1}
        />
      </InputRightElement>
    </InputGroup>
  );
};

export default PasswordInput;

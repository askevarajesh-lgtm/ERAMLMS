import React from "react";
import { Button } from "@chakra-ui/react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

/**
 * Consistent back navigation button for View / Edit / Detail sub-routes.
 */
const BackButton = ({ label = "Back", to, mb = 4, size = "sm", onClick }) => {
  const navigate = useNavigate();

  const handleClick = (e) => {
    if (onClick) {
      onClick(e);
      return;
    }
    if (to) {
      navigate(to);
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/home");
    }
  };

  return (
    <Button
      leftIcon={<ArrowLeft size={15} />}
      variant="crmSecondary"
      size={size}
      borderRadius="xl"
      mb={mb}
      onClick={handleClick}
    >
      {label}
    </Button>
  );
};

export default BackButton;

import React, { useState, useEffect } from "react";
import {
  Box,
  Flex,
  HStack,
  Text,
  Button,
  IconButton,
  Spinner,
  Center,
} from "@chakra-ui/react";
import { CheckCircle2, Eye, EyeOff, Trash2 } from "lucide-react";

const getYouTubeEmbedUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : "";
};

const ModuleFilePreview = ({
  url,
  type,
  fileName,
  onRemove,
  inputBg = "white",
  textMain = "gray.700",
  cardBorder = "gray.200",
}) => {
  const [showPreview, setShowPreview] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState("");
  const [loadingPdf, setLoadingPdf] = useState(false);

  const youtubeEmbedUrl = type === "youtube" ? getYouTubeEmbedUrl(url) : "";

  useEffect(() => {
    setShowPreview(false);
  }, [type, url]);

  useEffect(() => {
    if (!showPreview || type !== "documentation" || !url) {
      setPdfBlobUrl("");
      return;
    }

    let revoked = false;
    let createdUrl = "";

    const loadPdf = async () => {
      setLoadingPdf(true);
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to fetch PDF");
        const raw = await res.blob();
        const pdfBlob = new Blob([raw], { type: "application/pdf" });
        createdUrl = URL.createObjectURL(pdfBlob);
        if (!revoked) {
          setPdfBlobUrl(createdUrl);
        } else {
          URL.revokeObjectURL(createdUrl);
        }
      } catch {
        if (!revoked) {
          setPdfBlobUrl(url);
        }
      } finally {
        if (!revoked) setLoadingPdf(false);
      }
    };

    loadPdf();

    return () => {
      revoked = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [showPreview, type, url]);

  if (!url) return null;
  if (type === "youtube" && !youtubeEmbedUrl) return null;

  const getIframeSrc = () => {
    if (type === "youtube") {
      return youtubeEmbedUrl;
    }
    if (type === "powerpoint") {
      return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
    }
    if (type === "documentation") {
      return pdfBlobUrl || url;
    }
    return url;
  };

  return (
    <Box mt={3}>
      <Flex
        p={2.5}
        px={3.5}
        borderRadius="xl"
        bg={inputBg}
        border="1px solid"
        borderColor="green.300"
        align="center"
        justify="space-between"
        gap={2}
      >
        <HStack spacing={2} minW={0} flex={1}>
          <CheckCircle2 size={16} color="#10B981" style={{ flexShrink: 0 }} />
          <Text fontSize="xs" fontWeight="bold" color={textMain} isTruncated>
            {fileName}
          </Text>
        </HStack>
        <HStack spacing={1} flexShrink={0}>
          <Button
            size="xs"
            variant="ghost"
            colorScheme="purple"
            leftIcon={showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
            onClick={() => setShowPreview((prev) => !prev)}
          >
            {showPreview ? "Hide" : "Preview"}
          </Button>
          {onRemove && (
            <IconButton
              size="xs"
              variant="ghost"
              colorScheme="red"
              icon={<Trash2 size={14} />}
              aria-label="Remove uploaded file"
              onClick={() => {
                setShowPreview(false);
                onRemove();
              }}
            />
          )}
        </HStack>
      </Flex>

      {showPreview && (
        <Box
          mt={3}
          borderRadius="xl"
          overflow="hidden"
          border="1px solid"
          borderColor={cardBorder}
          bg={type === "video" || type === "youtube" ? "black" : "white"}
        >
          {type === "documentation" && loadingPdf ? (
            <Center h="340px" bg="gray.50">
              <HStack spacing={2}>
                <Spinner size="sm" color="purple.500" />
                <Text fontSize="xs" color="gray.600" fontWeight="semibold">
                  Loading PDF preview...
                </Text>
              </HStack>
            </Center>
          ) : (
            <iframe
              src={getIframeSrc()}
              title={`${type} preview`}
              style={{
                width: "100%",
                height: "340px",
                border: "none",
                display: "block",
              }}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          )}
        </Box>
      )}
    </Box>
  );
};

export default ModuleFilePreview;

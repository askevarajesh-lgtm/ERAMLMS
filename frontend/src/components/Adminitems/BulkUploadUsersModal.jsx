/* eslint-disable */
import React, { useRef, useState } from "react";
import {
  Box,
  Button,
  Flex,
  Grid,
  HStack,
  IconButton,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Spinner,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  Badge,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import {
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  X,
} from "lucide-react";
import { DEFAULT_COMPANY } from "../../constants/branches";
import { useModalToast } from "../../context/GlobalModalToast";

const BulkUploadUsersModal = ({ isOpen, onClose, onSuccess }) => {
  const { toast } = useModalToast();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [isChecking, setIsChecking] = useState(false);
  const [checkResult, setCheckResult] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  const resetState = () => {
    setSelectedFile(null);
    setCheckResult(null);
    setUploadResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClose = () => {
    resetState();
    onClose?.();
  };

  const handleDownloadSample = async () => {
    setIsDownloading(true);
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const res = await axios.get(
        `${process.env.REACT_APP_API_URL}/api/auth/bulk-upload/template`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: "blob",
        }
      );

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "user_bulk_upload_template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast({
        title: "Download Failed",
        description: err?.response?.data?.message || "Could not download sample template.",
        status: "error",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFileSelected = async (file) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".xlsx") && !lower.endsWith(".xls") && !lower.endsWith(".csv")) {
      toast({
        title: "Invalid File Type",
        description: "Please upload an .xlsx, .xls, or .csv file.",
        status: "warning",
      });
      return;
    }

    setSelectedFile(file);
    setCheckResult(null);
    setUploadResult(null);
    setIsChecking(true);

    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const formData = new FormData();
      formData.append("file", file);

      const res = await axios.post(
        `${process.env.REACT_APP_API_URL}/api/auth/bulk-upload/check`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );
      setCheckResult(res.data);
    } catch (err) {
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast({
        title: "File Check Failed",
        description: err?.response?.data?.message || "Could not validate the uploaded file.",
        status: "error",
      });
    } finally {
      setIsChecking(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !checkResult || checkResult.newCount === 0) {
      toast({
        title: "Nothing to Upload",
        description: "No new records found to upload.",
        status: "warning",
      });
      return;
    }

    setIsUploading(true);
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token || "";
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await axios.post(
        `${process.env.REACT_APP_API_URL}/api/auth/bulk-upload`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const imported = (res.data.createdCount || 0) + (res.data.reactivatedCount || 0);
      const skipped = res.data.skippedCount || 0;
      if (imported > 0 && !res.data.failedCount) {
        onSuccess?.();
        toast({
          title: "Bulk Upload Complete",
          description: `${imported} new user(s) imported${skipped ? `, ${skipped} existing skipped` : ""}.`,
          status: "success",
        });
        handleClose();
      } else if (imported > 0) {
        setUploadResult(res.data);
        onSuccess?.();
        toast({
          title: "Bulk Upload Complete",
          description: `${imported} new user(s) imported, ${res.data.failedCount} failed${skipped ? `, ${skipped} existing skipped` : ""}.`,
          status: "warning",
        });
      } else {
        setUploadResult(res.data);
        toast({
          title: "No Users Imported",
          description: "Please review the summary below.",
          status: "warning",
        });
      }
    } catch (err) {
      toast({
        title: "Upload Failed",
        description: err?.response?.data?.message || "Failed to process bulk upload.",
        status: "error",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="3xl" scrollBehavior="inside" isCentered>
      <ModalOverlay backdropFilter="blur(4px)" />
      <ModalContent borderRadius="2xl" bg="app.surface" color="app.text" maxW="780px" w="92vw" maxH="88vh">
        <ModalHeader borderBottom="1px solid" borderColor="app.border" py={4}>
          <Flex align="center" gap={3}>
            <Flex
              w={9}
              h={9}
              borderRadius="xl"
              bg="app.primaryTint"
              color="app.primary"
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Upload size={18} />
            </Flex>
            <Box>
              <Text fontWeight="800" fontSize="md" lineHeight="1.2">
                Bulk Upload Employees
              </Text>
              <Text fontSize="xs" fontWeight="400" color="app.textMuted" mt={0.5}>
                Import multiple employees at once using an Excel or CSV template.
              </Text>
            </Box>
          </Flex>
        </ModalHeader>
        <ModalCloseButton top={4} right={4} />

        <ModalBody py={5}>
          <VStack spacing={5} align="stretch">
            {/* Step 1: Download Sample Template */}
            <Flex
              p={4}
              borderRadius="xl"
              bg="app.raised"
              border="1px solid"
              borderColor="app.border"
              justify="space-between"
              align="center"
              gap={4}
              flexWrap={{ base: "wrap", sm: "nowrap" }}
            >
              <Box>
                <Text fontWeight="700" fontSize="sm">
                  1. Download Sample Template
                </Text>
                <Text fontSize="xs" color="app.textMuted" mt={0.5}>
                  Includes Company (default {DEFAULT_COMPANY}), Branch dropdown, and optional Password.
                </Text>
              </Box>
              <Button
                size="sm"
                leftIcon={<Download size={14} />}
                onClick={handleDownloadSample}
                isLoading={isDownloading}
                variant="crmOutline"
                flexShrink={0}
              >
                Download Sample
              </Button>
            </Flex>

            {/* Step 2: File Picker */}
            <Box>
              <Text fontWeight="700" fontSize="sm" mb={2}>
                2. Upload Filled File (.xlsx, .xls, .csv)
              </Text>
              <Box
                p={selectedFile ? 4 : 6}
                border="1.5px dashed"
                borderColor={selectedFile ? "app.primary" : "app.border"}
                borderRadius="xl"
                bg="app.raised"
                cursor="pointer"
                transition="all 0.15s ease"
                _hover={{ borderColor: "app.primary" }}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileSelected(e.dataTransfer.files?.[0]);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  style={{ display: "none" }}
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />

                {selectedFile ? (
                  <Flex align="center" justify="space-between" gap={3}>
                    <HStack spacing={3} minW={0}>
                      <Flex
                        w={10}
                        h={10}
                        borderRadius="lg"
                        bg="app.primaryTint"
                        color="app.primary"
                        align="center"
                        justify="center"
                        flexShrink={0}
                      >
                        <FileSpreadsheet size={20} />
                      </Flex>
                      <Box minW={0}>
                        <Text fontWeight="700" fontSize="sm" noOfLines={1}>
                          {selectedFile.name}
                        </Text>
                        <Text fontSize="xs" color="app.textMuted">
                          {isChecking
                            ? "Checking records against existing users..."
                            : checkResult
                            ? `${checkResult.totalRows} row(s) detected • Click to replace`
                            : "Click to replace file"}
                        </Text>
                      </Box>
                    </HStack>
                    <IconButton
                      aria-label="Remove file"
                      icon={<X size={15} />}
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        resetState();
                      }}
                    />
                  </Flex>
                ) : (
                  <VStack spacing={2} textAlign="center">
                    <Flex
                      w={11}
                      h={11}
                      borderRadius="full"
                      bg="app.primaryTint"
                      color="app.primary"
                      align="center"
                      justify="center"
                    >
                      <FileSpreadsheet size={22} />
                    </Flex>
                    <Text fontWeight="600" fontSize="sm">
                      Click to choose a file or drag & drop here
                    </Text>
                    <Text fontSize="xs" color="app.textMuted">
                      Password is optional — you can set passwords later by editing each employee.
                    </Text>
                  </VStack>
                )}
              </Box>
            </Box>

            {/* Pre-Upload Check Loading */}
            {isChecking && (
              <Flex align="center" justify="center" gap={2} py={3}>
                <Spinner size="sm" color="purple.500" />
                <Text fontSize="xs" color="app.textMuted" fontWeight="500">
                  Checking for existing records...
                </Text>
              </Flex>
            )}

            {/* Pre-Upload Check Results */}
            {checkResult && !uploadResult && (
              <VStack spacing={4} align="stretch">
                {/* 3-Column Stat Strip */}
                <Grid
                  templateColumns={{
                    base: "repeat(2, 1fr)",
                    sm: checkResult.invalidCount > 0 ? "repeat(4, 1fr)" : "repeat(3, 1fr)",
                  }}
                  gap={3}
                >
                  <Box p={3} borderRadius="xl" bg="app.raised" border="1px solid" borderColor="app.border">
                    <Text fontSize="11px" fontWeight="600" color="app.textMuted" textTransform="uppercase">
                      Total Rows
                    </Text>
                    <Text fontSize="xl" fontWeight="800" mt={0.5}>
                      {checkResult.totalRows}
                    </Text>
                  </Box>

                  <Box p={3} borderRadius="xl" bg="app.raised" border="1px solid" borderColor="green.200">
                    <Text fontSize="11px" fontWeight="600" color="green.600" textTransform="uppercase">
                      New to Upload
                    </Text>
                    <Text fontSize="xl" fontWeight="800" color="green.500" mt={0.5}>
                      {checkResult.newCount}
                    </Text>
                  </Box>

                  <Box p={3} borderRadius="xl" bg="app.raised" border="1px solid" borderColor="orange.200">
                    <Text fontSize="11px" fontWeight="600" color="orange.600" textTransform="uppercase">
                      Will Be Skipped
                    </Text>
                    <Text fontSize="xl" fontWeight="800" color="orange.500" mt={0.5}>
                      {checkResult.existingCount}
                    </Text>
                  </Box>

                  {checkResult.invalidCount > 0 && (
                    <Box p={3} borderRadius="xl" bg="app.raised" border="1px solid" borderColor="red.200">
                      <Text fontSize="11px" fontWeight="600" color="red.500" textTransform="uppercase">
                        Invalid Rows
                      </Text>
                      <Text fontSize="xl" fontWeight="800" color="red.500" mt={0.5}>
                        {checkResult.invalidCount}
                      </Text>
                    </Box>
                  )}
                </Grid>

                {/* Existing Records Table */}
                {checkResult.existingRecords?.length > 0 && (
                  <Box
                    borderRadius="xl"
                    border="1px solid"
                    borderColor="orange.200"
                    overflow="hidden"
                    bg="app.surface"
                  >
                    <Flex
                      px={4}
                      py={2.5}
                      bg="orange.50"
                      borderBottom="1px solid"
                      borderColor="orange.200"
                      align="center"
                      justify="space-between"
                    >
                      <HStack spacing={2}>
                        <AlertTriangle size={15} color="#dd6b20" />
                        <Text fontWeight="700" fontSize="xs" color="orange.700">
                          Existing / Duplicate Records (Will Be Skipped)
                        </Text>
                      </HStack>
                      <Badge colorScheme="orange" borderRadius="full" fontSize="10px" px={2.5}>
                        {checkResult.existingRecords.length} skipped
                      </Badge>
                    </Flex>
                    <Box maxH="190px" overflowY="auto">
                      <Table size="sm" variant="simple">
                        <Thead bg="app.raised">
                          <Tr>
                            <Th py={2.5} px={4} fontSize="11px" w="70px">Row</Th>
                            <Th py={2.5} px={4} fontSize="11px">Name</Th>
                            <Th py={2.5} px={4} fontSize="11px">Email</Th>
                            <Th py={2.5} px={4} fontSize="11px" isNumeric>Status</Th>
                          </Tr>
                        </Thead>
                        <Tbody>
                          {checkResult.existingRecords.map((rec, idx) => (
                            <Tr key={idx}>
                              <Td py={2.5} px={4} fontSize="xs" fontWeight="700" color="app.textMuted">
                                #{rec.row}
                              </Td>
                              <Td py={2.5} px={4} fontSize="xs" fontWeight="600" whiteSpace="nowrap">
                                {rec.fullName}
                              </Td>
                              <Td py={2.5} px={4} fontSize="xs" color="app.textSecondary">
                                {rec.email}
                              </Td>
                              <Td py={2.5} px={4} isNumeric>
                                <Badge
                                  colorScheme="orange"
                                  variant="subtle"
                                  borderRadius="full"
                                  fontSize="10px"
                                  px={2.5}
                                  py={0.5}
                                  whiteSpace="nowrap"
                                >
                                  {rec.reason}
                                </Badge>
                              </Td>
                            </Tr>
                          ))}
                        </Tbody>
                      </Table>
                    </Box>
                  </Box>
                )}

                {/* Invalid Records Table */}
                {checkResult.invalidRecords?.length > 0 && (
                  <Box
                    borderRadius="xl"
                    border="1px solid"
                    borderColor="red.200"
                    overflow="hidden"
                    bg="app.surface"
                  >
                    <Flex
                      px={4}
                      py={2.5}
                      bg="red.50"
                      borderBottom="1px solid"
                      borderColor="red.200"
                      align="center"
                      gap={2}
                    >
                      <AlertCircle size={15} color="#e53e3e" />
                      <Text fontWeight="700" fontSize="xs" color="red.600">
                        Invalid Rows (Will Not Be Uploaded)
                      </Text>
                    </Flex>
                    <Box maxH="150px" overflowY="auto">
                      <Table size="sm">
                        <Thead bg="app.raised">
                          <Tr>
                            <Th py={2.5} px={4} fontSize="11px" w="70px">Row</Th>
                            <Th py={2.5} px={4} fontSize="11px">Email</Th>
                            <Th py={2.5} px={4} fontSize="11px">Reason</Th>
                          </Tr>
                        </Thead>
                        <Tbody>
                          {checkResult.invalidRecords.map((rec, idx) => (
                            <Tr key={idx}>
                              <Td py={2.5} px={4} fontSize="xs" fontWeight="700">#{rec.row}</Td>
                              <Td py={2.5} px={4} fontSize="xs">{rec.email}</Td>
                              <Td py={2.5} px={4} fontSize="xs" color="red.500">{rec.reason}</Td>
                            </Tr>
                          ))}
                        </Tbody>
                      </Table>
                    </Box>
                  </Box>
                )}
              </VStack>
            )}

            {/* Result Summary */}
            {uploadResult && (
              <Box
                p={4}
                borderRadius="xl"
                bg="app.raised"
                border="1px solid"
                borderColor="app.border"
              >
                <HStack spacing={2.5} mb={uploadResult.errors?.length ? 3 : 0} flexWrap="wrap">
                  <HStack spacing={1.5}>
                    <CheckCircle2 size={16} color="#22c55e" />
                    <Text fontWeight="700" fontSize="sm">
                      Import Summary:
                    </Text>
                  </HStack>
                  <Badge colorScheme="green" borderRadius="full" px={2.5} py={0.5}>
                    Created: {uploadResult.createdCount || 0}
                  </Badge>
                  {uploadResult.reactivatedCount > 0 && (
                    <Badge colorScheme="blue" borderRadius="full" px={2.5} py={0.5}>
                      Reactivated: {uploadResult.reactivatedCount}
                    </Badge>
                  )}
                  {uploadResult.skippedCount > 0 && (
                    <Badge colorScheme="orange" borderRadius="full" px={2.5} py={0.5}>
                      Skipped (Existing): {uploadResult.skippedCount}
                    </Badge>
                  )}
                  {uploadResult.failedCount > 0 && (
                    <Badge colorScheme="red" borderRadius="full" px={2.5} py={0.5}>
                      Failed: {uploadResult.failedCount}
                    </Badge>
                  )}
                </HStack>

                {uploadResult.errors?.length > 0 && (
                  <Box maxH="200px" overflowY="auto" borderRadius="lg" border="1px solid" borderColor="app.border" mt={3}>
                    <Table size="sm">
                      <Thead bg="app.surface">
                        <Tr>
                          <Th py={2} px={4} fontSize="11px">Row</Th>
                          <Th py={2} px={4} fontSize="11px">Email</Th>
                          <Th py={2} px={4} fontSize="11px">Reason</Th>
                        </Tr>
                      </Thead>
                      <Tbody>
                        {uploadResult.errors.map((err, idx) => (
                          <Tr key={idx}>
                            <Td py={2} px={4} fontSize="xs" fontWeight="700">#{err.row}</Td>
                            <Td py={2} px={4} fontSize="xs">{err.email}</Td>
                            <Td py={2} px={4} fontSize="xs" color="red.500">
                              <HStack spacing={1}>
                                <AlertCircle size={12} />
                                <Text as="span">{err.reason}</Text>
                              </HStack>
                            </Td>
                          </Tr>
                        ))}
                      </Tbody>
                    </Table>
                  </Box>
                )}
              </Box>
            )}
          </VStack>
        </ModalBody>

        <ModalFooter borderTop="1px solid" borderColor="app.border" py={3.5} gap={3}>
          <Button variant="crmSecondary" size="sm" onClick={handleClose}>
            {uploadResult ? "Close" : "Cancel"}
          </Button>
          {!uploadResult && (
            <Button
              variant="crmPrimary"
              size="sm"
              leftIcon={<Upload size={14} />}
              onClick={handleUpload}
              isLoading={isUploading}
              isDisabled={!selectedFile || isChecking || !checkResult || checkResult.newCount === 0}
            >
              {checkResult && checkResult.newCount > 0
                ? `Upload ${checkResult.newCount} New Record${checkResult.newCount === 1 ? "" : "s"}`
                : "Upload New Records"}
            </Button>
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default BulkUploadUsersModal;

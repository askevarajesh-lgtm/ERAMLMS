/* eslint-disable */
/* eslint-disable no-restricted-globals, no-undef */
import {
  Box,
  Button,
  ButtonGroup,
  Flex,
  Grid,
  IconButton,
  Select,
  Text,
  VStack,
  HStack,
  Badge,
  Progress,
  useColorModeValue,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  Spinner,
  UnorderedList,
  ListItem
} from "@chakra-ui/react";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { Table, Thead, Tbody, Tr, Th, Td } from "@chakra-ui/react";
import { AddIcon, EditIcon } from "@chakra-ui/icons";
import { useDispatch, useSelector } from "react-redux";
import { Select as AntSelect, Table as AntTable, Dropdown as AntDropdown, Tag as AntTag } from "antd";
import { MoreVertical, Edit3, Trash2, BarChart2, Users as UsersIcon, Upload } from "lucide-react";
import PageHeader from "../shared/PageHeader";
import convertDateFormat, {
  deleteUsers,
  getUser,
} from "../../Redux/AdminReducer/action";
import AdminNavTop from "../AdminNavTop";
import { useModalToast } from "../../context/GlobalModalToast";
import AddUser from "./AddUser";
import EditUser from "./EditUsers";
import BulkUploadUsersModal from "./BulkUploadUsersModal";
import { BRANCHES, DEFAULT_COMPANY } from "../../constants/branches";

const ROLE_COLORS = {
  super_admin: "gold",
  admin: "red",
  instructor: "purple",
  employee: "blue",
  teacher: "purple",
  student: "blue",
  user: "gray",
};

const Users = () => {
  const store = useSelector((store) => store.AdminReducer.users);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast, confirm } = useModalToast();
  const [page, setPage] = useState(1);
  const [tablePage, setTablePage] = useState(1);
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState("");
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const limit = 10;

  const { isOpen: isLnaOpen, onOpen: onLnaOpen, onClose: onLnaClose } = useDisclosure();
  const { isOpen: isAddOpen, onOpen: onAddOpen, onClose: onAddClose } = useDisclosure();
  const { isOpen: isEditOpen, onOpen: onEditOpen, onClose: onEditClose } = useDisclosure();
  const { isOpen: isBulkOpen, onOpen: onBulkOpen, onClose: onBulkClose } = useDisclosure();
  const [editingUserId, setEditingUserId] = useState(null);
  const [lnaLogs, setLnaLogs] = useState([]);
  const [isLoadingLna, setIsLoadingLna] = useState(false);
  const [activeLnaUser, setActiveLnaUser] = useState("");
  const [expandedProgress, setExpandedProgress] = useState({});

  const handleViewLna = async (userId, userName) => {
    setActiveLnaUser(userName);
    onLnaOpen();
    setIsLoadingLna(true);
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.token || "";
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/auth/lna-results/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLnaLogs(res.data);
    } catch (err) {
      toast({ title: "Error", description: "Failed to fetch LNA results.", status: "error" });
    } finally {
      setIsLoadingLna(false);
    }
  };

  const userRole = useSelector(state => state.UserReducer.role);

  const handleSearch = (e) => {
    setSearch(e.target.value);
  };

  const handleSelect = (e) => {
    const { value } = e.target;
    setOrder(value);
  };

  useEffect(() => {
    setTablePage(1);
    dispatch(getUser(page, limit, search, order, selectedCompany, selectedRole, selectedBranch));
  }, [page, search, order, selectedCompany, selectedRole, selectedBranch, dispatch]);

  useEffect(() => {
    if (userRole === "super_admin") {
      const fetchCompanies = async () => {
        try {
          const token = JSON.parse(localStorage.getItem("user"))?.token || "";
          const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/auth/companies`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setCompanies(res.data);
        } catch (err) {
          console.error("Failed to fetch companies", err);
        }
      };
      fetchCompanies();
    }
  }, [userRole]);

  const handleDelete = async (id, name, role) => {
    const confirmed = await confirm({
      title: `Delete ${name}`,
      description: `Are you sure you want to delete ${name}?`,
      confirmText: "Yes",
      cancelText: "No",
      status: "warning",
    });
    if (!confirmed) return;

    dispatch(deleteUsers(id, false));
    toast({ title: `${name} Deleted`, description: "User and associated data will be removed.", status: "success", duration: 3000 });
  };

  // Pagination is handled client-side by AntTable (default pageSize: 10)

  const normalizeRole = (role) => {
    if (role === "teacher") return "instructor";
    if (role === "student") return "employee";
    return role || "employee";
  };

  const bgMain = "transparent";
  const textMain = "app.text";
  const textSub = "app.textMuted";
  const cardBg = "app.surface";
  const cardBorder = "app.border";
  const tableHeaderBg = "app.raised";

  return (
    <Box mx="auto" w="100%" bg={bgMain} color={textMain}>
      <Box>
        <PageHeader
          icon={<UsersIcon size={22} />}
          title="Employee Management"
          subtitle="Manage employees, instructors, roles, and track course progress."
          mb={5}
        />
        <AdminNavTop handleSearch={handleSearch} placeholder="Search employees..." />
        <Box>
          <Flex
            align="center"
            justify="end"
            flexWrap="wrap"
            gap={4}
            my={4}
          >
    
            <Flex gap={3} flexWrap="wrap" align="center">
              <AntSelect
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="All Branches"
                style={{ width: 170 }}
                value={selectedBranch || undefined}
                onChange={(val) => setSelectedBranch(val || "")}
                options={BRANCHES.map(b => ({ value: b, label: b }))}
              />
              <AntSelect
                allowClear
                placeholder="All Roles"
                style={{ width: 150 }}
                value={selectedRole || undefined}
                onChange={(val) => setSelectedRole(val || "")}
                options={[
                  { value: "employee", label: "Employee" },
                  { value: "instructor", label: "Instructor" },
                  { value: "admin", label: "Admin" },
                  { value: "super_admin", label: "Super Admin" },
                ]}
              />
              <AntSelect
                allowClear
                placeholder="Sort By"
                style={{ width: 150 }}
                onChange={(val) => handleSelect({ target: { value: val || "" } })}
                options={[
                  { value: "asc", label: "Name A → Z" },
                  { value: "desc", label: "Name Z → A" },
                ]}
              />
              <Button onClick={onBulkOpen} leftIcon={<Upload size={14} />} variant="crmSecondary" size="sm" whiteSpace="nowrap">
                Bulk Upload
              </Button>
              <Button onClick={onAddOpen} variant="crmPrimary" size="sm" whiteSpace="nowrap">
                + Add Employee
              </Button>
            </Flex>
          </Flex>
          <Box
            w="100%"
            minW={0}
            bg="app.surface"
            borderRadius="2xl"
            border="1px solid"
            borderColor="app.border"
            overflowX="auto"
            boxShadow="sm"
            mb={4}
          >
            <AntTable
              rowKey="_id"
              dataSource={store || []}
              pagination={{
                current: tablePage,
                pageSize: 10,
                showSizeChanger: false,
                onChange: (p) => setTablePage(p),
              }}
              scroll={{ x: 900 }}
              locale={{ emptyText: "No employees found." }}
              columns={[
                {
                  title: "Employee Name",
                  key: "name",
                  render: (_, el) => (
                    <Text fontWeight="700" fontSize="sm" color={textMain}>
                      {el.fullName || el.name}
                    </Text>
                  ),
                },
                {
                  title: "Role",
                  key: "role",
                  width: 140,
                  render: (_, el) => {
                    const displayRole = normalizeRole(el.role);
                    const label = displayRole === "super_admin" ? "Super Admin" : displayRole;
                    return (
                      <AntTag
                        color={ROLE_COLORS[displayRole] || "default"}
                        style={{ display: "inline-flex", alignItems: "center", borderRadius: 6, fontSize: 11, fontWeight: 600, margin: 0, padding: "2px 10px", textTransform: "capitalize" }}
                      >
                        {label}
                      </AntTag>
                    );
                  },
                },
                {
                  title: "Email",
                  dataIndex: "email",
                  key: "email",
                },
                {
                  title: "Company",
                  dataIndex: "companyName",
                  key: "companyName",
                  render: (val) => (
                    <Text fontWeight="600" color="app.primary" fontSize="sm">
                      {val || DEFAULT_COMPANY}
                    </Text>
                  ),
                },
                {
                  title: "Branch",
                  dataIndex: "branch",
                  key: "branch",
                  render: (val) => (
                    <Text fontWeight="500" fontSize="sm">
                      {val || "—"}
                    </Text>
                  ),
                },
                {
                  title: "Department",
                  dataIndex: "department",
                  key: "department",
                  render: (val) => val || "N/A",
                },
                {
                  title: "Nationality",
                  dataIndex: "nationality",
                  key: "nationality",
                  render: (val) => val || "Global",
                },
                {
                  title: "Course Progress",
                  key: "progress",
                  render: (_, el) =>
                    el.progressList && el.progressList.length > 0 ? (
                      <VStack align="start" spacing={1}>
                        {(expandedProgress[el._id]
                          ? el.progressList
                          : el.progressList.slice(0, 3)
                        ).map((prog, idx) => (
                          <Text key={idx} fontSize="xs" fontWeight="600">
                            • {prog.courseTitle}:{" "}
                            <Text
                              as="span"
                              color={prog.progress === 100 ? "green.400" : "app.primary"}
                            >
                              {prog.progress}%
                            </Text>
                          </Text>
                        ))}
                        {el.progressList.length > 3 && (
                          <Text
                            fontSize="xs"
                            color="app.primary"
                            cursor="pointer"
                            fontWeight="600"
                            onClick={() =>
                              setExpandedProgress((prev) => ({
                                ...prev,
                                [el._id]: !prev[el._id],
                              }))
                            }
                          >
                            {expandedProgress[el._id]
                              ? "Show less"
                              : `+${el.progressList.length - 3} more`}
                          </Text>
                        )}
                      </VStack>
                    ) : (
                      <Text fontSize="xs" color={textSub}>
                        Not Enrolled
                      </Text>
                    ),
                },
                {
                  title: "Actions",
                  key: "actions",
                  align: "right",
                  width: 80,
                  render: (_, el) => {
                    const items = [
                      {
                        key: "lna",
                        icon: <BarChart2 size={14} />,
                        label: "LNA Results",
                        onClick: () => handleViewLna(el._id, el.fullName || el.name),
                      },
                      {
                        key: "edit",
                        icon: <Edit3 size={14} />,
                        label: "Edit Employee",
                        onClick: () => {
                          setEditingUserId(el._id);
                          onEditOpen();
                        },
                      },
                      { type: "divider" },
                      {
                        key: "delete",
                        danger: true,
                        icon: <Trash2 size={14} />,
                        label: "Delete Employee",
                        onClick: () => handleDelete(el._id, el.fullName || el.name, el.role),
                      },
                    ];
                    return (
                      <AntDropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
                        <IconButton
                          icon={<MoreVertical size={16} />}
                          variant="ghost"
                          size="sm"
                          aria-label="User actions"
                          color="app.textMuted"
                          _hover={{ bg: "app.raised", color: "app.text" }}
                        />
                      </AntDropdown>
                    );
                  },
                },
              ]}
            />
          </Box>
      </Box>
      </Box>

      {/* LNA Results Modal */}
      <Modal isOpen={isLnaOpen} onClose={onLnaClose} size="lg" scrollBehavior="inside" isCentered>
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="2xl" bg={cardBg} color={textMain}>
          <ModalHeader borderBottom="1px solid" borderColor={cardBorder}>
            LNA Results: {activeLnaUser}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody py={5}>
            {isLoadingLna ? (
              <Flex justify="center" p={6}><Spinner color="purple.500" /></Flex>
            ) : lnaLogs.length === 0 ? (
              <Text color={textSub} fontSize="sm">This employee has not submitted an LNA survey or quiz yet.</Text>
            ) : (
              (() => {
                const quizMap = {};
                const surveyTopics = new Set();

                lnaLogs.forEach((log) => {
                  const topic = log.topic || "General";
                  if (log.source === "StandaloneQuiz") {
                    if (!quizMap[topic]) {
                      quizMap[topic] = { totalScore: 0, count: 0 };
                    }
                    quizMap[topic].totalScore += Number(log.score || 0);
                    quizMap[topic].count += 1;
                  } else {
                    surveyTopics.add(topic);
                  }
                });

                const quizEntries = Object.entries(quizMap).map(([topic, data]) => ({
                  topic,
                  count: data.count,
                  avgScore: Math.round(data.totalScore / data.count),
                }));

                return (
                  <VStack spacing={6} align="stretch">
                    {quizEntries.length > 0 && (
                      <Box>
                        <Text fontWeight="800" fontSize="xs" textTransform="uppercase" letterSpacing="0.5px" color={textSub} mb={3}>
                          LNA Quiz Topic Performance
                        </Text>
                        <VStack spacing={3} align="stretch">
                          {quizEntries.map((item) => {
                            const scheme = item.avgScore >= 80 ? "green" : item.avgScore >= 50 ? "orange" : "red";
                            return (
                              <Box
                                key={item.topic}
                                p={3.5}
                                borderRadius="xl"
                                bg={tableHeaderBg}
                                border="1px solid"
                                borderColor={cardBorder}
                              >
                                <Flex justify="space-between" align="center" mb={1.5}>
                                  <HStack spacing={2}>
                                    <Text fontWeight="700" fontSize="sm" color={textMain}>
                                      {item.topic}
                                    </Text>
                                    <Badge borderRadius="full" fontSize="10px" colorScheme="purple" variant="subtle">
                                      {item.count} {item.count === 1 ? "question" : "questions"}
                                    </Badge>
                                  </HStack>
                                  <Text fontWeight="800" fontSize="sm" color={`${scheme}.500`}>
                                    {item.avgScore}%
                                  </Text>
                                </Flex>
                                <Progress value={item.avgScore} size="xs" colorScheme={scheme} borderRadius="full" />
                              </Box>
                            );
                          })}
                        </VStack>
                      </Box>
                    )}

                    {surveyTopics.size > 0 && (
                      <Box>
                        <Text fontWeight="800" fontSize="xs" textTransform="uppercase" letterSpacing="0.5px" color={textSub} mb={3}>
                          Selected Struggles & Interests
                        </Text>
                        <Flex wrap="wrap" gap={2}>
                          {Array.from(surveyTopics).map((topic) => (
                            <AntTag
                              key={topic}
                              color="purple"
                              style={{ borderRadius: 8, fontSize: 12, fontWeight: 600, padding: "4px 10px", margin: 0 }}
                            >
                              {topic}
                            </AntTag>
                          ))}
                        </Flex>
                      </Box>
                    )}
                  </VStack>
                );
              })()
            )}
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Add Employee Modal */}
      <Modal isOpen={isAddOpen} onClose={onAddClose} size="xl" scrollBehavior="inside" isCentered>
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent h="78vh" maxH="82vh">
          <ModalHeader>Add Corporate Employee</ModalHeader>
          <ModalCloseButton />
          <ModalBody py={5}>
            <AddUser
              isModal
              onClose={onAddClose}
              onSuccess={() => dispatch(getUser(page, limit, search, order, selectedCompany, selectedRole, selectedBranch))}
            />
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Bulk Upload Modal */}
      <BulkUploadUsersModal
        isOpen={isBulkOpen}
        onClose={onBulkClose}
        onSuccess={() => dispatch(getUser(page, limit, search, order, selectedCompany, selectedRole, selectedBranch))}
      />

      {/* Edit Employee Modal */}
      <Modal isOpen={isEditOpen} onClose={onEditClose} size="xl" scrollBehavior="inside" isCentered>
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent h="78vh" maxH="82vh">
          <ModalHeader>Edit Employee Profile</ModalHeader>
          <ModalCloseButton />
          <ModalBody py={5}>
            {editingUserId && (
              <EditUser
                key={editingUserId}
                isModal
                userId={editingUserId}
                onClose={onEditClose}
                onSuccess={() => dispatch(getUser(page, limit, search, order, selectedCompany, selectedRole, selectedBranch))}
              />
            )}
          </ModalBody>
        </ModalContent>
      </Modal>

    </Box>
  );
};

export default Users;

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
  Badge,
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
import { MoreVertical, Edit3, Trash2, BarChart2 } from "lucide-react";
import convertDateFormat, {
  deleteUsers,
  getUser,
} from "../../Redux/AdminReducer/action";
import Pagination from "./Pagination";
import AdminNavTop from "../AdminNavTop";
import { useModalToast } from "../../context/GlobalModalToast";
import AddUser from "./AddUser";
import EditUser from "./EditUsers";

const ROLE_COLORS = {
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
  const { toast, confirm, prompt } = useModalToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState("");
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const limit = 4;

  const { isOpen: isLnaOpen, onOpen: onLnaOpen, onClose: onLnaClose } = useDisclosure();
  const { isOpen: isAddOpen, onOpen: onAddOpen, onClose: onAddClose } = useDisclosure();
  const { isOpen: isEditOpen, onOpen: onEditOpen, onClose: onEditClose } = useDisclosure();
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
    dispatch(getUser(page, limit, search, order, selectedCompany, selectedRole));
  }, [page, search, order, selectedCompany, selectedRole, dispatch]);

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
    let keepCourses = false;
    const lowerRole = role ? role.toLowerCase() : '';
    
    if (lowerRole === 'instructor' || lowerRole === 'teacher') {
      const action = await prompt({
        title: `Delete ${name}`,
        description: "Type 'keep' to delete the user but KEEP their courses.\nType 'erase' to completely ERASE the user AND their courses.",
        placeholder: "keep or erase",
        confirmText: "Proceed",
        status: "warning",
      });
      
      if (action && action.trim().toLowerCase() === 'keep') {
        keepCourses = true;
      } else if (action && action.trim().toLowerCase() === 'erase') {
        keepCourses = false;
      } else {
        return; // Abort deletion
      }
    } else {
      const confirmed = await confirm({
        title: "Delete User",
        description: `Are you sure you want to completely erase ${name} and their enrollments?`,
        confirmText: "Delete",
        status: "warning",
      });
      if (!confirmed) return;
    }

    dispatch(deleteUsers(id, keepCourses));
    toast({ title: `${name} Deleted`, description: "User and associated data will be removed.", status: "success", duration: 3000 });
  };

  const handlePageChange = (page) => {
    setPage(page);
  };

  const count = 2;

  const handlePageButton = (val) => {
    setPage((prev) => prev + val);
  };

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
        <AdminNavTop handleSearch={handleSearch} />
        <Box>
          <Flex
            align="center"
            justify="space-between"
            flexWrap="wrap"
            gap={4}
            my={4}
          >
            <Text fontWeight="bold" fontSize="lg" color={textMain}>Employee Management</Text>
            <Flex gap={3} flexWrap="wrap" align="center">
              {userRole === "super_admin" && (
                <AntSelect
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="All Branches"
                  style={{ width: 170 }}
                  value={selectedCompany || undefined}
                  onChange={(val) => setSelectedCompany(val || "")}
                  options={companies.map(c => ({ value: c.companyId, label: c.companyName }))}
                />
              )}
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
              <Button onClick={onAddOpen} variant="crmPrimary" size="sm" whiteSpace="nowrap">
                + Add Employee
              </Button>
            </Flex>
          </Flex>
          <Box
            w="100%"
            bg="app.surface"
            borderRadius="2xl"
            border="1px solid"
            borderColor="app.border"
            overflow="hidden"
            boxShadow="sm"
            mb={4}
          >
            <AntTable
              rowKey="_id"
              dataSource={store || []}
              pagination={false}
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
                  width: 120,
                  render: (_, el) => {
                    const displayRole = normalizeRole(el.role);
                    return (
                      <AntTag
                        color={ROLE_COLORS[displayRole] || "default"}
                        style={{ display: "inline-flex", alignItems: "center", borderRadius: 6, fontSize: 11, fontWeight: 600, margin: 0, padding: "2px 10px", textTransform: "capitalize" }}
                      >
                        {displayRole}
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
                  title: "Branch/Company",
                  dataIndex: "companyName",
                  key: "companyName",
                  render: (val) => (
                    <Text fontWeight="600" color="app.primary" fontSize="sm">
                      {val || "Global"}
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
          <Box textAlign={{ xl: "right", lg: "right", base: "left" }} display="flex" gap={2} justifyContent={{ xl: "flex-end", lg: "flex-end", base: "flex-start" }} alignItems="center">
            <Button
              variant="crmSecondary"
              size="sm"
              isDisabled={page <= 1}
              onClick={() => handlePageButton(-1)}
            >
              Prev
            </Button>
            <Pagination
              totalCount={count}
              current_page={page}
              handlePageChange={handlePageChange}
            />
            <Button
              variant="crmSecondary"
              size="sm"
              isDisabled={page >= count}
              onClick={() => handlePageButton(1)}
            >
              Next
            </Button>
        </Box>
      </Box>
      </Box>

      {/* LNA Results Modal */}
      <Modal isOpen={isLnaOpen} onClose={onLnaClose} isCentered>
        <ModalOverlay />
        <ModalContent borderRadius="xl">
          <ModalHeader>LNA Results: {activeLnaUser}</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            {isLoadingLna ? (
              <Flex justify="center" p={4}><Spinner color="purple.500" /></Flex>
            ) : lnaLogs.length === 0 ? (
              <Text color="gray.500">This employee has not submitted an LNA survey yet.</Text>
            ) : (
              <Box>
                <Text fontWeight="bold" mb={2} color="purple.600">Selected Struggles & Interests:</Text>
                <UnorderedList spacing={2}>
                  {lnaLogs.map((log, idx) => (
                    <ListItem key={idx} fontWeight="500">{log.topic}</ListItem>
                  ))}
                </UnorderedList>
              </Box>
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
              onSuccess={() => dispatch(getUser(page, limit, search, order, selectedCompany, selectedRole))}
            />
          </ModalBody>
        </ModalContent>
      </Modal>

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
                onSuccess={() => dispatch(getUser(page, limit, search, order, selectedCompany, selectedRole))}
              />
            )}
          </ModalBody>
        </ModalContent>
      </Modal>

    </Box>
  );
};

export default Users;

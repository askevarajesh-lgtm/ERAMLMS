/* eslint-disable */
import {
    Box,
    Button,
    ButtonGroup,
    Flex,
    Grid,
    IconButton,
    Select,
    Text,
    useBreakpointValue,
  } from "@chakra-ui/react";
  import React, { useEffect, useState } from "react";
  import { Link, useNavigate } from "react-router-dom";
  import { Table, Thead, Tbody, Tr, Th, Td } from "@chakra-ui/react";
  import { AddIcon, EditIcon } from "@chakra-ui/icons";
  import { useDispatch, useSelector } from "react-redux";
  import convertDateFormat, {
    deleteProduct,
    getProduct,
  } from "../../Redux/AdminReducer/action";
  import { Pagination as AntPagination } from "antd";
  import AdminNavTop from "../AdminNavTop";
  import Navbar from "../UserComponents/UserNavbar";

const Add = () => {

    const store = useSelector((store) => store.AdminReducer.data);
    const dispatch = useDispatch();
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [order, setOrder] = useState("");
    const limit = 10;
    const tableSize = useBreakpointValue({ base: "sm", sm: "md", md: "lg" });
    const courseSize = useBreakpointValue({ base: "md", sm: "lg", md: "xl" });
  
    const handleSearch = (e) => {
      setSearch(e.target.value);
      // console.log(search)
    };
    const handleSelect = (e) => {
      const { value } = e.target;
      setOrder(value);
    };
    // console.log(order)
  
    useEffect(() => {
      dispatch(getProduct(page, limit, search, order));
    }, [page, search, order, limit]);

    const navigate = useNavigate();
  
    const handleVideos = (id, title) => {
        navigate(`/admin/edit/${id}`, { state: { id, title } });
      };
  
    const handlePageChange = (page) => {
      setPage(page);
    };
    // console.log("store.length",store.length)
    const count = 4;
    // console.log("count",count)
  
    const handlePageButton = (val) => {
      setPage((prev) => prev + val);
    };

  return (

    <Grid className="Nav" h={"99vh"} w="94%" gap={10}>
      <Box mt='90px'>
          <AdminNavTop handleSearch={handleSearch} />
        {/*  */}
        <Box className={`course ${courseSize}`}>
          <Grid
            templateColumns={{
              xl: "repeat(3,20% 60% 20%)",
              lg: "repeat(3,20% 60% 20%)",
              base: "repeat(1,1fr)",
            }}
            gap={{ xl: 0, lg: 0, base: 7 }}
          >
            <Text fontWeight={"bold"}>Welcome To Course</Text>
            <Box></Box>
            <Box fontWeight={"bold"}>
              <Link to="/admin/addCourse">Create</Link>
            </Box>
          </Grid>
          <Box
            w={{ xl: "100%", lg: "90%", md: "80%", base: "80%" }}
            overflowX="auto"
          >
            <Table
              variant="striped"
              borderRadius="md"
              w="100%"
              size={tableSize}
            >
              <Thead>
                <Tr>
                  <Th>Title</Th>
                  <Th>Date</Th>
                  <Th>Category</Th>
                  <Th>Description</Th>
                  <Th>Teacher</Th>
                </Tr>
              </Thead>
              {store?.length > 0 &&
                store?.slice((page - 1) * limit, page * limit).map((el, i) => {
                  return (
                    <Tbody key={i}>
                      <Tr>
                        <Td>{el.title}</Td>
                        <Td>{convertDateFormat(el.createdAt)}</Td>
                        <Td>{el.category}</Td>
                        <Td>{el.description}</Td>
                        <Td>{el.teacher}</Td>
                        <Box>
                          <Button
                            colorScheme="purple"
                            borderRadius="xl"
                            size="sm"
                            onClick={() => handleVideos(el._id, el.title)}
                          >
                            Add Module
                          </Button>
                        </Box>
                      </Tr>
                    </Tbody>
                  );
                })}
            </Table>
          </Box>
          <Flex justify={{ xl: "flex-end", lg: "flex-end", base: "flex-start" }} mt={4}>
            <AntPagination
              current={page}
              pageSize={limit}
              total={store?.length || 0}
              onChange={(p) => handlePageChange(p)}
              showSizeChanger={false}
            />
          </Flex>
        </Box>
      </Box>
    </Grid>


  )
}

export default Add

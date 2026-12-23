/* eslint-disable */
import React, { useState } from "react";
import {
  Box,
  Heading,
  VStack,
  FormControl,
  FormLabel,
  Input,
  Button,
  Avatar,
  Center,
  Text} from "@chakra-ui/react";
import axios from "axios";
import PasswordInput from "../components/shared/PasswordInput";

import { useDispatch, useSelector } from "react-redux";
import { actionLoginSuccess } from "../Redux/UserReducer/actionType";
import { useNavigate } from 'react-router-dom';
import { useModalToast } from "../context/GlobalModalToast";


const ProfilePage = () => {
  const userStore = useSelector((store) => store.UserReducer);
  const localUser = JSON.parse(localStorage.getItem("user") || "{}");

  const [name, setName] = useState(userStore?.name || localUser?.name || localUser?.user?.fullName || "");
  const [email, setEmail] = useState(userStore?.email || localUser?.email || localUser?.user?.email || "");
  const [password, setPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const dispatch = useDispatch();
  const { toast } = useModalToast();
  const navigate = useNavigate();

  const handleSave = () => {
    if (!name.trim()) {
      toast({ title: "Name Required", description: "Please enter your full name.", status: "warning", duration: 3000 });
      return;
    }

    const obj = {
      name: name.trim(),
      fullName: name.trim(),
      email: email.trim(),
      password: password || undefined
    };

    const id = userStore?.userId || localUser?.userId || localUser?.user?._id;
    const token = userStore?.token || localUser?.token || "";

    setIsSaving(true);
    axios
      .patch(`${process.env.REACT_APP_API_URL}/api/auth/update/${id}`, obj, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then((res) => {
        const updatedUser = res.data.user;
        const updatedName = updatedUser.fullName || updatedUser.name;
        const updatedAuth = {
          email: updatedUser.email,
          name: updatedName,
          role: updatedUser.role,
          token: res.data.token || token,
          isAuth: true,
          userId: updatedUser._id,
          sector: updatedUser.sector,
          department: updatedUser.department
        };
        dispatch(actionLoginSuccess({ ...res.data, user: { ...updatedUser, name: updatedName }, token: updatedAuth.token }));
        localStorage.setItem("user", JSON.stringify(updatedAuth));
        toast({ title: "Profile Updated", description: "Your profile changes have been saved.", status: "success", duration: 3000 });
        navigate(-1);
      })
      .catch((err) => {
        toast({
          title: "Error Updating Profile",
          description: err.response?.data?.message || "Failed to update profile.",
          status: "error",
          duration: 4000
        });
        console.log(err);
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  return (
    <Box pb="2rem" w="100%">
      <Box w="100%">
        <Box
          bg="app.surface"
          borderRadius="2xl"
          border="1px solid"
          borderColor="app.border"
          boxShadow="var(--shadow-sm)"
          p={8}
        >
          <Center mb={6}>
            <Avatar
              size="2xl"
              name={name}
              bg="purple.500"
              color="white"
              fontWeight="800"
            />
          </Center>

          <Heading mb={2} fontSize="xl" textAlign="center" fontWeight="800" color="app.text">
            Edit Profile
          </Heading>
          <Text mb={6} textAlign="center" fontSize="sm" color="app.textMuted">
            {userStore?.role ? `Role: ${userStore.role === 'user' ? 'Employee' : userStore.role.charAt(0).toUpperCase() + userStore.role.slice(1)}` : ""}
            {userStore?.department ? ` · ${userStore.department}` : ""}
          </Text>

          <VStack spacing="4" align="stretch">
            <FormControl isRequired>
              <FormLabel fontWeight="600" fontSize="sm" color="app.text">Full Name</FormLabel>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                borderRadius="xl"
                bg="app.raised"
                borderColor="app.border"
              />
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontWeight="600" fontSize="sm" color="app.text">Corporate Email</FormLabel>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                borderRadius="xl"
                bg="app.raised"
                borderColor="app.border"
              />
            </FormControl>

            <FormControl>
              <FormLabel fontWeight="600" fontSize="sm" color="app.text">New Password (optional)</FormLabel>
              <PasswordInput
                placeholder="Leave blank to keep current password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                borderRadius="xl"
                bg="app.raised"
                borderColor="app.border"
              />
            </FormControl>

            <Button
              mt="4"
              isDisabled={name === "" || email === ""}
              isLoading={isSaving}
              className="premium-gradient hover-lift"
              color="white"
              size="lg"
              borderRadius="xl"
              onClick={handleSave}
            >
              Save Changes
            </Button>
          </VStack>
        </Box>
      </Box>
    </Box>
  );
};

export default ProfilePage;

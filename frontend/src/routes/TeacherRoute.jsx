import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

export const TeacherRoute = ({ children }) => {
  const userStore = useSelector((store) => store.UserReducer);
  const allowedRoles = ['teacher', 'instructor', 'admin', 'super_admin'];
  if (allowedRoles.includes(userStore?.role)) {
    return <>{children}</>;
  }
  return <Navigate to="/home" />;
};

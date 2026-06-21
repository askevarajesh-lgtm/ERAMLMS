import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import {BrowserRouter} from "react-router-dom"
import { Provider } from 'react-redux';
import store from './Redux/Store';
import { CSSReset, ChakraProvider } from '@chakra-ui/react';
import { SpeedInsights } from "@vercel/speed-insights/react"
import { Analytics } from "@vercel/analytics/react"

import { ModalToastProvider } from './context/GlobalModalToast';

import theme from './theme';

// --- Secure SSO Tab-Close Session Storage Isolation Guard ---
// Only enforce SSO session isolation for regular employees (SSO users).
// Super admins and admins use password-based login — their sessions must
// persist across browser restarts. Do NOT wipe their localStorage.
if (localStorage.getItem("user") && !sessionStorage.getItem("isSsoSession")) {
  try {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    const role = storedUser?.role;
    const isBypassAccount = role === "super_admin" || role === "admin";
    if (!isBypassAccount) {
      // Regular employee with no active SSO session token — force re-login via HCM
      localStorage.removeItem("user");
      sessionStorage.clear();
    } else {
      // Admin/SuperAdmin: restore their session flag so the guard won't fire again this tab
      sessionStorage.setItem("isSsoSession", "true");
    }
  } catch (e) {
    // Malformed localStorage — wipe it to be safe
    localStorage.removeItem("user");
    sessionStorage.clear();
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <Provider store={store}>
    <ChakraProvider theme={theme}>
      <ModalToastProvider>
        <BrowserRouter>
          <CSSReset/>
          <App />
          <Analytics />
          <SpeedInsights />
        </BrowserRouter>
      </ModalToastProvider>
    </ChakraProvider>
  </Provider>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();

import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { BrowserRouter } from "react-router-dom";
import { Provider } from 'react-redux';
import store from './Redux/Store';
import { CSSReset, ChakraProvider, ColorModeScript, useColorMode } from '@chakra-ui/react';
import { ConfigProvider, theme as antdTheme } from 'antd';
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Analytics } from "@vercel/analytics/react";

import { ModalToastProvider } from './context/GlobalModalToast';
import theme from './theme';

// --- Secure Session Isolation Guard ---
if (localStorage.getItem("user") && !sessionStorage.getItem("isSsoSession")) {
  localStorage.removeItem("user");
  sessionStorage.clear();
}

const AntdThemeWrapper = ({ children }) => {
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: isDark ? "#7C6FF7" : "#6B5CE7",
          colorBgBase: isDark ? "#0B0A16" : "#F6F7FB",
          colorBgContainer: isDark ? "#1B1933" : "#FFFFFF",
          colorBgElevated: isDark ? "#1B1933" : "#FFFFFF",
          colorBorder: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.14)",
          colorBorderSecondary: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)",
          colorText: isDark ? "#F1EEFF" : "#141226",
          colorTextSecondary: isDark ? "#C5C0E6" : "#47445E",
          colorTextPlaceholder: isDark ? "#656185" : "#9995AE",
          borderRadius: 10,
          controlHeight: 40,
          fontFamily: "'Outfit', sans-serif",
          zIndexPopupBase: 2000,
        },
        components: {
          Table: {
            headerBg: isDark ? "#1B1933" : "#F1F2F8",
            headerColor: isDark ? "#8E89B0" : "#6E6A85",
            rowHoverBg: isDark ? "rgba(157, 148, 248, 0.08)" : "#F7F6FE",
            borderColor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)",
          },
          Select: {
            optionSelectedBg: isDark ? "rgba(124, 111, 247, 0.22)" : "#F1EFFD",
          },
        },
      }}
    >
      {children}
    </ConfigProvider>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <Provider store={store}>
    <ColorModeScript initialColorMode={theme.config.initialColorMode} />
    <ChakraProvider theme={theme}>
      <AntdThemeWrapper>
        <ModalToastProvider>
          <BrowserRouter>
            <CSSReset />
            <App />
            <Analytics />
            <SpeedInsights />
          </BrowserRouter>
        </ModalToastProvider>
      </AntdThemeWrapper>
    </ChakraProvider>
  </Provider>
);

reportWebVitals();

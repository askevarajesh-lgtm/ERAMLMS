import { extendTheme } from '@chakra-ui/react';
import { mode } from '@chakra-ui/theme-tools';

const theme = extendTheme({
  config: {
    initialColorMode: 'dark',
    useSystemColorMode: false,
  },
  semanticTokens: {
    colors: {
      'app.bg': { default: '#ECEAF8', _dark: '#0B0A16' },
      'app.surface': { default: '#FFFFFF', _dark: '#131224' },
      'app.raised': { default: '#F4F2FC', _dark: '#1B1933' },
      'app.subtle': { default: '#E5E1F8', _dark: '#242142' },
      'app.border': { default: 'rgba(107, 92, 231, 0.14)', _dark: 'rgba(255, 255, 255, 0.08)' },
      'app.borderStrong': { default: 'rgba(107, 92, 231, 0.28)', _dark: 'rgba(157, 148, 248, 0.28)' },
      'app.text': { default: '#141226', _dark: '#F1EEFF' },
      'app.textSecondary': { default: '#47445E', _dark: '#C5C0E6' },
      'app.textMuted': { default: '#6E6A85', _dark: '#8E89B0' },
      'app.primary': { default: '#6B5CE7', _dark: '#9D94F8' },
      'app.primaryHover': { default: '#594AD4', _dark: '#B0A8FA' },
      'app.primaryTint': { default: '#EAE6FD', _dark: 'rgba(157, 148, 248, 0.14)' },
      'app.inputBg': { default: '#FFFFFF', _dark: '#1B1933' },
      'app.inputBorder': { default: 'rgba(15, 23, 42, 0.14)', _dark: 'rgba(255, 255, 255, 0.12)' },
    },
  },
  colors: {
    brand: {
      50: '#F1EFFD',
      100: '#DFDBF9',
      200: '#C4BCF4',
      300: '#A99DEF',
      400: '#9D94F8',
      500: '#7C6FF7',
      600: '#6B5CE7',
      700: '#5546CC',
      800: '#3E3399',
      900: '#272066',
    },
    purple: {
      50: '#F5F3FF',
      100: '#E7E2FD',
      200: '#CFC6FB',
      300: '#B5A8F7',
      400: '#9D94F8',
      500: '#7C6FF7',
      600: '#6B5CE7',
      700: '#5546CC',
      800: '#3E3399',
      900: '#272066',
    },
    blue: {
      50: '#EFF4FF',
      100: '#DCE6FD',
      200: '#BBD0FA',
      300: '#94B3F5',
      400: '#6E95EE',
      500: '#4F7BE5',
      600: '#3B62C9',
      700: '#2D4DA3',
      800: '#223A7A',
      900: '#162652',
    },
    orange: {
      50: '#FFF7ED',
      100: '#FFEDD5',
      200: '#FED7AA',
      300: '#FDBA74',
      400: '#FB923C',
      500: '#F97316',
      600: '#EA580C',
      700: '#C2410C',
      800: '#9A3412',
      900: '#7C2D12',
    },
    green: {
      50: '#ECFDF5',
      100: '#D1FAE5',
      200: '#A7F3D0',
      300: '#6EE7B7',
      400: '#34D399',
      500: '#10B981',
      600: '#059669',
      700: '#047857',
      800: '#065F46',
      900: '#064E3B',
    },
    red: {
      50: '#FEF2F2',
      100: '#FEE2E2',
      200: '#FECACA',
      300: '#FCA5A5',
      400: '#F87171',
      500: '#EF4444',
      600: '#DC2626',
      700: '#B91C1C',
      800: '#991B1B',
      900: '#7F1D1D',
    },
    teal: {
      50: '#F0FDFA',
      100: '#CCFBF1',
      200: '#99F6E4',
      300: '#5EEAD4',
      400: '#2DD4BF',
      500: '#14B8A6',
      600: '#0D9488',
      700: '#0F766E',
      800: '#115E59',
      900: '#134E4A',
    },
  },
  fonts: {
    heading: "'Outfit', sans-serif",
    body: "'Outfit', sans-serif",
  },
  styles: {
    global: (props) => ({
      body: {
        bg: mode('#F6F7FB', '#0B0A16')(props),
        color: mode('#141226', '#F1EEFF')(props),
        transition: 'background-color 0.2s ease, color 0.2s ease',
      },
      'option': {
        bg: mode('#FFFFFF', '#1B1933')(props),
        color: mode('#141226', '#F1EEFF')(props),
      },
    }),
  },
  components: {
    Button: {
      baseStyle: {
        borderRadius: 'xl',
        fontWeight: '600',
        letterSpacing: '0.01em',
        transition: 'all 0.18s ease',
      },
      sizes: {
        xs: { h: '28px', px: 3, fontSize: 'xs' },
        sm: { h: '36px', px: 4, fontSize: 'xs' },
        md: { h: '42px', px: 5, fontSize: 'sm' },
        lg: { h: '48px', px: 6, fontSize: 'sm' },
      },
      variants: {
        crmPrimary: (props) => ({
          bg: mode('#6B5CE7', '#7C6FF7')(props),
          color: '#FFFFFF',
          border: '1px solid transparent',
          boxShadow: mode(
            '0 2px 10px rgba(107, 92, 231, 0.22)',
            '0 4px 14px rgba(124, 111, 247, 0.28)'
          )(props),
          _hover: {
            bg: mode('#5546CC', '#8F84FA')(props),
            transform: 'translateY(-1px)',
            boxShadow: mode(
              '0 6px 16px rgba(107, 92, 231, 0.30)',
              '0 6px 20px rgba(124, 111, 247, 0.38)'
            )(props),
            _disabled: {
              bg: mode('#6B5CE7', '#7C6FF7')(props),
              transform: 'none',
            },
          },
          _active: {
            bg: mode('#4A3DB8', '#6B5CE7')(props),
            transform: 'translateY(0)',
          },
          _disabled: {
            opacity: 0.45,
            cursor: 'not-allowed',
            boxShadow: 'none',
          },
        }),
        crmSecondary: (props) => ({
          bg: mode('#FFFFFF', '#1B1933')(props),
          color: mode('#141226', '#F1EEFF')(props),
          border: '1px solid',
          borderColor: mode('rgba(15, 23, 42, 0.14)', 'rgba(255, 255, 255, 0.14)')(props),
          _hover: {
            bg: mode('#F1F2F8', '#242142')(props),
            borderColor: mode('rgba(107, 92, 231, 0.35)', 'rgba(157, 148, 248, 0.40)')(props),
            transform: 'translateY(-1px)',
          },
          _active: {
            bg: mode('#E5E7F2', '#2D2952')(props),
            transform: 'translateY(0)',
          },
          _disabled: {
            opacity: 0.45,
            cursor: 'not-allowed',
          },
        }),
        crmOutline: (props) => ({
          bg: 'transparent',
          color: mode('#6B5CE7', '#A99DEF')(props),
          border: '1px solid',
          borderColor: mode('#6B5CE7', '#7C6FF7')(props),
          _hover: {
            bg: mode('#F1EFFD', 'rgba(124, 111, 247, 0.14)')(props),
            transform: 'translateY(-1px)',
          },
          _active: {
            transform: 'translateY(0)',
          },
        }),
        crmGhost: (props) => ({
          bg: 'transparent',
          color: mode('#47445E', '#C5C0E6')(props),
          _hover: {
            bg: mode('#F1F2F8', '#1B1933')(props),
            color: mode('#141226', '#F1EEFF')(props),
          },
        }),
        crmDanger: (props) => ({
          bg: mode('rgba(239, 68, 68, 0.08)', 'rgba(239, 68, 68, 0.14)')(props),
          color: mode('#DC2626', '#F87171')(props),
          border: '1px solid',
          borderColor: mode('rgba(239, 68, 68, 0.28)', 'rgba(248, 113, 113, 0.30)')(props),
          _hover: {
            bg: mode('rgba(239, 68, 68, 0.16)', 'rgba(239, 68, 68, 0.24)')(props),
            borderColor: mode('#DC2626', '#F87171')(props),
          },
        }),
      },
      defaultProps: {
        variant: 'crmPrimary',
        size: 'md',
      },
    },
    Input: {
      defaultProps: {
        focusBorderColor: 'brand.400',
      },
      variants: {
        outline: (props) => ({
          field: {
            bg: mode('#FFFFFF', '#1B1933')(props),
            borderColor: mode('rgba(15, 23, 42, 0.14)', 'rgba(255, 255, 255, 0.12)')(props),
            color: mode('#141226', '#F1EEFF')(props),
            _placeholder: {
              color: mode('#9995AE', '#6E6991')(props),
            },
            _hover: {
              borderColor: mode('rgba(107, 92, 231, 0.35)', 'rgba(157, 148, 248, 0.35)')(props),
            },
            _focusVisible: {
              borderColor: mode('#6B5CE7', '#9D94F8')(props),
              boxShadow: mode(
                '0 0 0 1px #6B5CE7',
                '0 0 0 1px #9D94F8'
              )(props),
            },
          },
        }),
      },
    },
    Select: {
      defaultProps: {
        focusBorderColor: 'brand.400',
      },
      variants: {
        outline: (props) => ({
          field: {
            bg: mode('#FFFFFF', '#1B1933')(props),
            borderColor: mode('rgba(15, 23, 42, 0.14)', 'rgba(255, 255, 255, 0.12)')(props),
            color: mode('#141226', '#F1EEFF')(props),
            _hover: {
              borderColor: mode('rgba(107, 92, 231, 0.35)', 'rgba(157, 148, 248, 0.35)')(props),
            },
          },
        }),
      },
    },
    Textarea: {
      defaultProps: {
        focusBorderColor: 'brand.400',
      },
      variants: {
        outline: (props) => ({
          bg: mode('#FFFFFF', '#1B1933')(props),
          borderColor: mode('rgba(15, 23, 42, 0.14)', 'rgba(255, 255, 255, 0.12)')(props),
          color: mode('#141226', '#F1EEFF')(props),
          _placeholder: {
            color: mode('#9995AE', '#6E6991')(props),
          },
        }),
      },
    },
    FormLabel: {
      baseStyle: (props) => ({
        color: mode('#36334A', '#D6D2F0')(props),
        fontSize: 'sm',
        fontWeight: '600',
      }),
    },
    Menu: {
      baseStyle: (props) => ({
        list: {
          bg: mode('#FFFFFF', '#1B1933')(props),
          borderColor: mode('rgba(15, 23, 42, 0.10)', 'rgba(255, 255, 255, 0.10)')(props),
          boxShadow: mode(
            '0 10px 30px rgba(15, 23, 42, 0.10)',
            '0 14px 36px rgba(0, 0, 0, 0.55)'
          )(props),
          borderRadius: 'xl',
          py: 2,
        },
        item: {
          bg: 'transparent',
          color: mode('#141226', '#EDE9FF')(props),
          fontSize: 'sm',
          fontWeight: '500',
          _hover: {
            bg: mode('#F1EFFD', 'rgba(157, 148, 248, 0.14)')(props),
          },
          _focus: {
            bg: mode('#F1EFFD', 'rgba(157, 148, 248, 0.14)')(props),
          },
        },
      }),
    },
    Modal: {
      defaultProps: {
        scrollBehavior: 'inside',
        isCentered: true,
      },
      baseStyle: (props) => ({
        dialog: {
          bg: mode('#FFFFFF', '#131224')(props),
          border: '1px solid',
          borderColor: mode('rgba(15, 23, 42, 0.08)', 'rgba(255, 255, 255, 0.10)')(props),
          borderRadius: '2xl',
          maxH: '82vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        },
        header: {
          borderBottom: '1px solid',
          borderColor: mode('rgba(15, 23, 42, 0.08)', 'rgba(255, 255, 255, 0.08)')(props),
          flexShrink: 0,
        },
        body: {
          overflowY: 'auto',
          flex: '1',
        },
        footer: {
          borderTop: '1px solid',
          borderColor: mode('rgba(15, 23, 42, 0.08)', 'rgba(255, 255, 255, 0.08)')(props),
          flexShrink: 0,
        },
      }),
    },
    Drawer: {
      baseStyle: (props) => ({
        dialog: {
          bg: mode('#FFFFFF', '#131224')(props),
        },
      }),
    },
  },
});

export default theme;

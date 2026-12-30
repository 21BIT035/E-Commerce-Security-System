import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ConfigProvider, App as AntApp } from 'antd'
import { MotionConfig } from 'framer-motion'
import '@fontsource-variable/manrope/index.css'
import '@fontsource-variable/inter/index.css'
import './assets/style.css'
import { Store } from './context/Store'
import App from './App'
const theme = {
  token: {
    colorPrimary: '#5855ec',
    colorText: '#111827',
    fontFamily: 'Inter Variable, sans-serif',
    borderRadius: 12,
    controlHeight: 43,
    colorBorder: '#dfe3ef',
    colorBgLayout: '#f8fafc',
  },
  components: {
    Button: { fontWeight: 600, primaryShadow: '0 5px 15px #6366f12b' },
    Card: { paddingLG: 24 },
    Table: { headerBg: '#f3f5fc' },
    Modal: { borderRadiusLG: 22 },
    Input: { activeShadow: '0 0 0 4px #6366f11c' },
  },
}
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ConfigProvider theme={theme}>
      <AntApp>
        <MotionConfig reducedMotion="user">
          <Store>
            <App />
          </Store>
        </MotionConfig>
      </AntApp>
    </ConfigProvider>
  </BrowserRouter>,
)

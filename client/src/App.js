import React, { useState, useEffect } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Box } from '@mui/material';
import io from 'socket.io-client';
import LoginForm from './components/LoginForm';
import MainInterface from './components/MainInterface';
import config from './config';
import './App.css';

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#5865F2',
    },
    background: {
      default: '#36393f',
      paper: '#2f3136',
    },
  },
  typography: {
    fontFamily: '"Whitney", "Helvetica Neue", Helvetica, Arial, sans-serif',
  },
});

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (token) {
      const newSocket = io(config.SOCKET_URL, {
        withCredentials: true
      });
      setSocket(newSocket);
      
      return () => newSocket.close();
    }
  }, [token]);

  const handleLogin = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('token', userToken);
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    if (socket) {
      socket.disconnect();
    }
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
        {!token ? (
          <LoginForm onLogin={handleLogin} />
        ) : (
          <MainInterface 
            user={user} 
            token={token} 
            socket={socket} 
            onLogout={handleLogout} 
          />
        )}
      </Box>
    </ThemeProvider>
  );
}

export default App;

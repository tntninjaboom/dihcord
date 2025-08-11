// Configuration for different environments

const config = {
  development: {
    API_URL: 'http://localhost:5000',
    SOCKET_URL: 'http://localhost:5000'
  },
  production: {
    API_URL: process.env.REACT_APP_API_URL || 'https://dihcord-backend.railway.app',
    SOCKET_URL: process.env.REACT_APP_SOCKET_URL || 'https://dihcord-backend.railway.app'
  }
};

const environment = process.env.NODE_ENV || 'development';

export default config[environment];
import React, { useState, useEffect } from 'react';
import {
  Snackbar,
  Alert,
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Typography,
  Box,
  Divider,
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  Close as CloseIcon,
} from '@mui/icons-material';

function NotificationSystem({ socket, user }) {
  const [notifications, setNotifications] = useState([]);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [currentNotification, setCurrentNotification] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!socket) return;

    socket.on('new-message', (message) => {
      if (message.author._id !== user.id) {
        const notification = {
          id: Date.now(),
          type: 'message',
          title: `New message from ${message.author.username}`,
          content: message.content,
          timestamp: new Date(),
          read: false,
          messageData: message
        };
        
        addNotification(notification);
        showSnackbar(notification);
        
        // Browser notification
        if (Notification.permission === 'granted') {
          new Notification(notification.title, {
            body: notification.content,
            icon: '/favicon.ico'
          });
        }
      }
    });

    socket.on('user-status-updated', (statusData) => {
      const notification = {
        id: Date.now(),
        type: 'status',
        title: 'User Status Update',
        content: `${statusData.username} is now ${statusData.status}`,
        timestamp: new Date(),
        read: false
      };
      
      addNotification(notification);
    });

    return () => {
      socket.off('new-message');
      socket.off('user-status-updated');
    };
  }, [socket, user]);

  useEffect(() => {
    // Request notification permission
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const addNotification = (notification) => {
    setNotifications(prev => [notification, ...prev.slice(0, 49)]);
    setUnreadCount(prev => prev + 1);
  };

  const showSnackbar = (notification) => {
    setCurrentNotification(notification);
    setSnackbarOpen(true);
  };

  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
    setCurrentNotification(null);
  };

  const handleMenuOpen = (event) => {
    setMenuAnchor(event.currentTarget);
    markAllAsRead();
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const clearAllNotifications = () => {
    setNotifications([]);
    setUnreadCount(0);
    handleMenuClose();
  };

  const formatTime = (date) => {
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'message':
        return '💬';
      case 'status':
        return '🟢';
      case 'reaction':
        return '😀';
      default:
        return '📢';
    }
  };

  return (
    <>
      <IconButton
        onClick={handleMenuOpen}
        sx={{ color: '#8e9297' }}
      >
        <Badge badgeContent={unreadCount} color="primary">
          <NotificationsIcon />
        </Badge>
      </IconButton>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        PaperProps={{
          sx: {
            backgroundColor: '#36393f',
            color: 'white',
            maxWidth: 400,
            maxHeight: 500,
            overflow: 'auto'
          }
        }}
      >
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">Notifications</Typography>
            {notifications.length > 0 && (
              <Typography
                variant="caption"
                sx={{ color: '#5865F2', cursor: 'pointer' }}
                onClick={clearAllNotifications}
              >
                Clear All
              </Typography>
            )}
          </Box>
          
          {notifications.length === 0 ? (
            <Typography variant="body2" sx={{ color: '#8e9297', textAlign: 'center', py: 4 }}>
              No notifications yet
            </Typography>
          ) : (
            notifications.slice(0, 20).map((notification, index) => (
              <Box key={notification.id}>
                <MenuItem
                  sx={{
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    backgroundColor: notification.read ? 'transparent' : 'rgba(88, 101, 242, 0.1)',
                    mb: 1,
                    borderRadius: 1,
                    p: 2
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', width: '100%', gap: 1 }}>
                    <Typography sx={{ fontSize: '1.2rem', mt: 0.5 }}>
                      {getNotificationIcon(notification.type)}
                    </Typography>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography
                        variant="subtitle2"
                        sx={{ fontWeight: notification.read ? 'normal' : 'bold' }}
                      >
                        {notification.title}
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          color: '#dcddde',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          mb: 0.5
                        }}
                      >
                        {notification.content}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#8e9297' }}>
                        {formatTime(notification.timestamp)}
                      </Typography>
                    </Box>
                  </Box>
                </MenuItem>
                {index < notifications.length - 1 && <Divider sx={{ backgroundColor: '#40444b' }} />}
              </Box>
            ))
          )}
        </Box>
      </Menu>

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={4000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={handleSnackbarClose}
          severity="info"
          sx={{
            backgroundColor: '#5865F2',
            color: 'white',
            '& .MuiAlert-icon': {
              color: 'white'
            }
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
            {currentNotification?.title}
          </Typography>
          <Typography variant="body2">
            {currentNotification?.content}
          </Typography>
        </Alert>
      </Snackbar>
    </>
  );
}

export default NotificationSystem;
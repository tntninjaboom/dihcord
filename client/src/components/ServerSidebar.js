import config from '../config';
import React, { useState } from 'react';
import {
  Box,
  List,
  ListItem,
  ListItemButton,
  Avatar,
  Tooltip,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  Button,
  Typography,
  IconButton,
  Menu,
  MenuItem,
  Divider,
} from '@mui/material';
import {
  Add as AddIcon,
  Home as HomeIcon,
  Message as MessageIcon,
  AccountCircle as AccountIcon,
  Logout as LogoutIcon,
  Search as SearchIcon,
  PersonAdd as InviteIcon,
  Settings as SettingsIcon,
  Notifications as NotificationsIcon,
  PersonAdd,
} from '@mui/icons-material';

function ServerSidebar({ 
  servers, 
  selectedServer, 
  onServerSelect, 
  onLogout, 
  user, 
  token, 
  onServersUpdate,
  view,
  onViewChange,
  onUserProfileOpen,
  onSearchOpen,
  onInviteDialogOpen,
  onFriendsManagerOpen
}) {
  const [createServerOpen, setCreateServerOpen] = useState(false);
  const [serverForm, setServerForm] = useState({ name: '', description: '' });
  const [userMenuAnchor, setUserMenuAnchor] = useState(null);

  const handleCreateServer = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/servers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(serverForm),
      });

      if (response.ok) {
        setCreateServerOpen(false);
        setServerForm({ name: '', description: '' });
        onServersUpdate();
      }
    } catch (error) {
      console.error('Failed to create server:', error);
    }
  };

  const handleUserMenuOpen = (event) => {
    setUserMenuAnchor(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setUserMenuAnchor(null);
  };

  return (
    <Box
      sx={{
        width: 72,
        backgroundColor: '#202225',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        py: 1,
      }}
    >
      <Tooltip title="Direct Messages" placement="right">
        <ListItemButton
          onClick={() => onViewChange('dms')}
          sx={{
            width: 48,
            height: 48,
            borderRadius: view === 'dms' ? '15px' : '24px',
            mb: 1,
            backgroundColor: view === 'dms' ? '#5865F2' : '#36393f',
            '&:hover': {
              backgroundColor: view === 'dms' ? '#4752c4' : '#5865F2',
              borderRadius: '15px',
            },
            transition: 'all 0.2s ease',
          }}
        >
          <MessageIcon sx={{ color: 'white' }} />
        </ListItemButton>
      </Tooltip>

      <Box
        sx={{
          width: 32,
          height: 2,
          backgroundColor: '#36393f',
          borderRadius: 1,
          mb: 1,
        }}
      />

      <List sx={{ width: '100%', px: 1, flexGrow: 1 }}>
        {servers.map((server) => (
          <ListItem key={server._id} sx={{ px: 0, py: 0.5 }}>
            <Tooltip title={server.name} placement="right">
              <ListItemButton
                onClick={() => onServerSelect(server)}
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: selectedServer?._id === server._id ? '15px' : '24px',
                  backgroundColor: selectedServer?._id === server._id ? '#5865F2' : '#36393f',
                  '&:hover': {
                    backgroundColor: selectedServer?._id === server._id ? '#4752c4' : '#5865F2',
                    borderRadius: '15px',
                  },
                  transition: 'all 0.2s ease',
                  justifyContent: 'center',
                }}
              >
                <Avatar
                  sx={{
                    width: 32,
                    height: 32,
                    backgroundColor: 'transparent',
                    color: 'white',
                    fontSize: '1.2rem',
                    fontWeight: 'bold',
                  }}
                >
                  {server.name.charAt(0).toUpperCase()}
                </Avatar>
              </ListItemButton>
            </Tooltip>
          </ListItem>
        ))}
        
        <ListItem sx={{ px: 0, py: 0.5 }}>
          <Tooltip title="Add a Server" placement="right">
            <Fab
              size="small"
              onClick={() => setCreateServerOpen(true)}
              sx={{
                width: 48,
                height: 48,
                backgroundColor: '#36393f',
                color: '#43b581',
                '&:hover': {
                  backgroundColor: '#43b581',
                  color: 'white',
                  borderRadius: '15px',
                },
                borderRadius: '24px',
                transition: 'all 0.2s ease',
              }}
            >
              <AddIcon />
            </Fab>
          </Tooltip>
        </ListItem>
      </List>

      <Box sx={{ mt: 'auto' }}>
        <Tooltip title={user?.username} placement="right">
          <IconButton
            onClick={handleUserMenuOpen}
            sx={{
              width: 48,
              height: 48,
              backgroundColor: '#36393f',
              '&:hover': { backgroundColor: '#5865F2' },
            }}
          >
            <AccountIcon sx={{ color: 'white' }} />
          </IconButton>
        </Tooltip>
        
        <Menu
          anchorEl={userMenuAnchor}
          open={Boolean(userMenuAnchor)}
          onClose={handleUserMenuClose}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          PaperProps={{
            sx: {
              backgroundColor: '#36393f',
              color: 'white',
              minWidth: 200,
            }
          }}
        >
          <MenuItem onClick={() => { onUserProfileOpen(); handleUserMenuClose(); }}>
            <SettingsIcon sx={{ mr: 1 }} />
            Profile Settings
          </MenuItem>
          
          <MenuItem onClick={() => { onSearchOpen(); handleUserMenuClose(); }}>
            <SearchIcon sx={{ mr: 1 }} />
            Search Messages
          </MenuItem>
          
          <MenuItem onClick={() => { onFriendsManagerOpen(); handleUserMenuClose(); }}>
            <PersonAdd sx={{ mr: 1 }} />
            Friends
          </MenuItem>
          
          <MenuItem onClick={() => { onInviteDialogOpen(); handleUserMenuClose(); }}>
            <InviteIcon sx={{ mr: 1 }} />
            Server Invites
          </MenuItem>
          
          <Divider sx={{ backgroundColor: '#40444b' }} />
          
          <MenuItem onClick={onLogout} sx={{ color: '#f04747' }}>
            <LogoutIcon sx={{ mr: 1 }} />
            Logout
          </MenuItem>
        </Menu>
      </Box>

      <Dialog open={createServerOpen} onClose={() => setCreateServerOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create a Server</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Server Name"
            fullWidth
            variant="outlined"
            value={serverForm.name}
            onChange={(e) => setServerForm({ ...serverForm, name: e.target.value })}
          />
          <TextField
            margin="dense"
            label="Description (Optional)"
            fullWidth
            variant="outlined"
            multiline
            rows={3}
            value={serverForm.description}
            onChange={(e) => setServerForm({ ...serverForm, description: e.target.value })}
            sx={{ mt: 2 }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
            <Button onClick={() => setCreateServerOpen(false)}>Cancel</Button>
            <Button
              onClick={handleCreateServer}
              variant="contained"
              disabled={!serverForm.name.trim()}
            >
              Create
            </Button>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
}

export default ServerSidebar;
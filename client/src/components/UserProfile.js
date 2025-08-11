import config from '../config';
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Avatar,
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Divider,
} from '@mui/material';
import {
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';

function UserProfile({ open, onClose, user, token, socket, onUpdateUser }) {
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    status: 'online',
    customStatus: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        username: user.username || '',
        status: user.status || 'online',
        customStatus: user.customStatus || '',
      });
    }
  }, [user]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${config.API_URL}/api/users/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: formData.status,
          customStatus: formData.customStatus,
        }),
      });

      if (response.ok) {
        const updatedUser = await response.json();
        onUpdateUser(updatedUser);
        
        // Emit status change to socket
        socket?.emit('user-status-change', {
          userId: user.id,
          status: formData.status,
          customStatus: formData.customStatus,
        });
        
        setEditing(false);
      }
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      username: user.username || '',
      status: user.status || 'online',
      customStatus: user.customStatus || '',
    });
    setEditing(false);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'online': return '#43b581';
      case 'away': return '#faa61a';
      case 'busy': return '#f04747';
      case 'invisible': return '#747f8d';
      default: return '#747f8d';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'online': return '🟢';
      case 'away': return '🟡';
      case 'busy': return '🔴';
      case 'invisible': return '⚫';
      default: return '⚫';
    }
  };

  if (!user) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: '#36393f',
          color: 'white',
        }
      }}
    >
      <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
        User Profile
      </DialogTitle>
      
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
          <Box sx={{ position: 'relative' }}>
            <Avatar
              sx={{
                width: 120,
                height: 120,
                backgroundColor: '#5865F2',
                fontSize: '3rem',
                border: `4px solid ${getStatusColor(formData.status)}`,
              }}
            >
              {user.username?.charAt(0).toUpperCase()}
            </Avatar>
            <Box
              sx={{
                position: 'absolute',
                bottom: 8,
                right: 8,
                width: 32,
                height: 32,
                borderRadius: '50%',
                backgroundColor: getStatusColor(formData.status),
                border: '4px solid #36393f',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '16px',
              }}
            >
              {getStatusIcon(formData.status)}
            </Box>
          </Box>

          <Box sx={{ textAlign: 'center', width: '100%' }}>
            {editing ? (
              <TextField
                fullWidth
                label="Username"
                value={formData.username}
                onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                disabled
                sx={{
                  mb: 2,
                  '& .MuiOutlinedInput-root': {
                    backgroundColor: '#40444b',
                    color: 'white',
                  },
                  '& .MuiInputLabel-root': {
                    color: '#8e9297',
                  },
                }}
              />
            ) : (
              <Typography variant="h4" sx={{ mb: 1, fontWeight: 'bold' }}>
                {user.username}
              </Typography>
            )}

            <Chip
              label={formData.status.charAt(0).toUpperCase() + formData.status.slice(1)}
              sx={{
                backgroundColor: getStatusColor(formData.status),
                color: 'white',
                mb: 2,
              }}
            />
          </Box>

          <Divider sx={{ width: '100%', backgroundColor: '#40444b' }} />

          <Box sx={{ width: '100%' }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Status Settings
            </Typography>

            {editing ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <FormControl fullWidth>
                  <InputLabel sx={{ color: '#8e9297' }}>Status</InputLabel>
                  <Select
                    value={formData.status}
                    label="Status"
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                    sx={{
                      backgroundColor: '#40444b',
                      color: 'white',
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: '#40444b',
                      },
                      '&:hover .MuiOutlinedInput-notchedOutline': {
                        borderColor: '#5865F2',
                      },
                      '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                        borderColor: '#5865F2',
                      },
                    }}
                  >
                    <MenuItem value="online">🟢 Online</MenuItem>
                    <MenuItem value="away">🟡 Away</MenuItem>
                    <MenuItem value="busy">🔴 Do Not Disturb</MenuItem>
                    <MenuItem value="invisible">⚫ Invisible</MenuItem>
                  </Select>
                </FormControl>

                <TextField
                  fullWidth
                  label="Custom Status"
                  value={formData.customStatus}
                  onChange={(e) => setFormData(prev => ({ ...prev, customStatus: e.target.value }))}
                  placeholder="What's on your mind?"
                  multiline
                  maxRows={3}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      backgroundColor: '#40444b',
                      color: 'white',
                      '& fieldset': { borderColor: '#40444b' },
                      '&:hover fieldset': { borderColor: '#5865F2' },
                      '&.Mui-focused fieldset': { borderColor: '#5865F2' },
                    },
                    '& .MuiInputLabel-root': {
                      color: '#8e9297',
                    },
                  }}
                />
              </Box>
            ) : (
              <Box>
                <Typography variant="body1" sx={{ mb: 1 }}>
                  <strong>Status:</strong> {getStatusIcon(user.status)} {user.status?.charAt(0).toUpperCase() + user.status?.slice(1)}
                </Typography>
                {user.customStatus && (
                  <Typography variant="body1" sx={{ mb: 2 }}>
                    <strong>Custom Status:</strong> {user.customStatus}
                  </Typography>
                )}
                <Typography variant="body2" sx={{ color: '#8e9297' }}>
                  <strong>Joined:</strong> {new Date(user.createdAt).toLocaleDateString()}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        {editing ? (
          <>
            <Button
              onClick={handleCancel}
              startIcon={<CancelIcon />}
              sx={{ color: '#8e9297' }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              startIcon={<SaveIcon />}
              variant="contained"
              disabled={loading}
              sx={{
                backgroundColor: '#5865F2',
                '&:hover': {
                  backgroundColor: '#4752C4',
                },
              }}
            >
              {loading ? 'Saving...' : 'Save'}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onClose} sx={{ color: '#8e9297' }}>
              Close
            </Button>
            <Button
              onClick={() => setEditing(true)}
              startIcon={<EditIcon />}
              variant="contained"
              sx={{
                backgroundColor: '#5865F2',
                '&:hover': {
                  backgroundColor: '#4752C4',
                },
              }}
            >
              Edit Profile
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}

export default UserProfile;
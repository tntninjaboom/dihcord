import config from '../config';
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box,
  Alert,
  Tab,
  Tabs,
  Divider,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemSecondaryAction,
  Avatar,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  ContentCopy as CopyIcon,
  Add as AddIcon,
  Link as LinkIcon,
  PersonAdd as PersonAddIcon,
  Send as SendIcon,
} from '@mui/icons-material';

function ServerInviteDialog({ open, onClose, token, selectedServer, onJoinServer }) {
  const [tabValue, setTabValue] = useState(0);
  const [inviteCode, setInviteCode] = useState('');
  const [generatedInvite, setGeneratedInvite] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [friends, setFriends] = useState([]);
  const [serverMembers, setServerMembers] = useState([]);

  useEffect(() => {
    if (open && tabValue === 2) {
      fetchFriends();
      if (selectedServer) {
        fetchServerMembers();
      }
    }
  }, [open, tabValue, selectedServer]);

  const fetchFriends = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/friends`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setFriends(data);
      }
    } catch (error) {
      console.error('Failed to fetch friends:', error);
    }
  };

  const fetchServerMembers = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/servers/${selectedServer._id}/members`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setServerMembers(data);
      }
    } catch (error) {
      console.error('Failed to fetch server members:', error);
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
    setError('');
    setSuccess('');
  };

  const generateInvite = async () => {
    if (!selectedServer) return;
    
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${config.API_URL}/api/servers/${selectedServer._id}/invites`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setGeneratedInvite(data.inviteCode);
        setSuccess('Invite code generated successfully!');
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to generate invite');
      }
    } catch (error) {
      console.error('Failed to generate invite:', error);
      setError('Failed to generate invite. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyInviteLink = () => {
    const inviteLink = `dihcord://invite/${generatedInvite}`;
    navigator.clipboard.writeText(inviteLink).then(() => {
      setSuccess('Invite link copied to clipboard!');
    });
  };

  const joinServerByInvite = async () => {
    if (!joinCode.trim()) {
      setError('Please enter an invite code');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${config.API_URL}/api/invites/${joinCode}/join`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const serverData = await response.json();
        setSuccess(`Successfully joined ${serverData.name}!`);
        onJoinServer?.(serverData);
        setTimeout(() => {
          onClose();
          setJoinCode('');
          setSuccess('');
        }, 2000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to join server');
      }
    } catch (error) {
      console.error('Failed to join server:', error);
      setError('Failed to join server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inviteFriendToServer = async (friendId) => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${config.API_URL}/api/servers/${selectedServer._id}/invite-friend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ friendId })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccess(data.message);
        // Optionally update the UI to show the friend has been invited
      } else {
        setError(data.error || 'Failed to invite friend');
      }
    } catch (error) {
      setError('Failed to invite friend. Please try again.');
    } finally {
      setLoading(false);
    }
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

  const handleClose = () => {
    setTabValue(0);
    setInviteCode('');
    setGeneratedInvite('');
    setJoinCode('');
    setError('');
    setSuccess('');
    setFriends([]);
    setServerMembers([]);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: '#36393f',
          color: 'white',
        }
      }}
    >
      <DialogTitle>
        <Box sx={{ borderBottom: 1, borderColor: '#40444b' }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            sx={{
              '& .MuiTab-root': {
                color: '#8e9297',
                textTransform: 'none',
                fontSize: '1rem',
                fontWeight: 500,
              },
              '& .Mui-selected': {
                color: '#5865F2',
              },
              '& .MuiTabs-indicator': {
                backgroundColor: '#5865F2',
              },
            }}
          >
            <Tab icon={<LinkIcon />} label="Create Invite" />
            <Tab icon={<AddIcon />} label="Join Server" />
            <Tab icon={<PersonAddIcon />} label="Invite Friends" />
          </Tabs>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ mt: 2 }}>
        {tabValue === 0 && (
          <Box>
            <Typography variant="h6" sx={{ mb: 2, color: 'white' }}>
              Invite people to {selectedServer?.name}
            </Typography>
            
            <Typography variant="body2" sx={{ color: '#8e9297', mb: 3 }}>
              Generate an invite link that others can use to join this server.
            </Typography>

            {generatedInvite && (
              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Your invite link:
                </Typography>
                <TextField
                  fullWidth
                  value={`dihcord://invite/${generatedInvite}`}
                  InputProps={{
                    readOnly: true,
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={copyInviteLink}
                          sx={{ color: '#5865F2' }}
                        >
                          <CopyIcon />
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      backgroundColor: '#40444b',
                      color: 'white',
                      '& fieldset': { borderColor: '#5865F2' },
                    },
                  }}
                />
                <Typography variant="caption" sx={{ color: '#8e9297', display: 'block', mt: 1 }}>
                  Invite Code: {generatedInvite}
                </Typography>
              </Box>
            )}

            {!selectedServer && (
              <Alert severity="warning" sx={{ mb: 2, backgroundColor: '#faa61a', color: 'black' }}>
                Please select a server first to generate an invite.
              </Alert>
            )}
          </Box>
        )}

        {tabValue === 1 && (
          <Box>
            <Typography variant="h6" sx={{ mb: 2, color: 'white' }}>
              Join a Server
            </Typography>
            
            <Typography variant="body2" sx={{ color: '#8e9297', mb: 3 }}>
              Enter an invite code or link to join a server.
            </Typography>

            <TextField
              fullWidth
              label="Invite Code"
              placeholder="Enter invite code (e.g., ABC123)"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              sx={{
                mb: 3,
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

            <Typography variant="body2" sx={{ color: '#8e9297' }}>
              Invite links usually look like: dihcord://invite/ABC123
            </Typography>
          </Box>
        )}

        {tabValue === 2 && (
          <Box>
            <Typography variant="h6" sx={{ mb: 2, color: 'white' }}>
              Invite Friends to {selectedServer?.name}
            </Typography>
            
            <Typography variant="body2" sx={{ color: '#8e9297', mb: 3 }}>
              Select friends to invite to this server.
            </Typography>

            {!selectedServer && (
              <Alert severity="warning" sx={{ mb: 2, backgroundColor: '#faa61a', color: 'black' }}>
                Please select a server first to invite friends.
              </Alert>
            )}

            {friends.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <PersonAddIcon sx={{ fontSize: 48, color: '#8e9297', mb: 2 }} />
                <Typography variant="h6" sx={{ color: '#8e9297', mb: 1 }}>
                  No friends yet
                </Typography>
                <Typography variant="body2" sx={{ color: '#72767d' }}>
                  Add some friends to invite them to servers!
                </Typography>
              </Box>
            ) : (
              <List sx={{ maxHeight: 400, overflow: 'auto' }}>
                {friends.map((friend) => {
                  const isAlreadyInServer = serverMembers.some(member => 
                    member.user && member.user._id === friend._id
                  );
                  
                  return (
                    <ListItem key={friend._id} sx={{ py: 2 }}>
                      <ListItemAvatar>
                        <Box sx={{ position: 'relative' }}>
                          <Avatar sx={{ backgroundColor: '#5865F2' }}>
                            {friend.username.charAt(0).toUpperCase()}
                          </Avatar>
                          <Box
                            sx={{
                              position: 'absolute',
                              bottom: -2,
                              right: -2,
                              width: 16,
                              height: 16,
                              borderRadius: '50%',
                              backgroundColor: getStatusColor(friend.status),
                              border: '2px solid #36393f'
                            }}
                          />
                        </Box>
                      </ListItemAvatar>
                      
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="subtitle1" sx={{ color: 'white' }}>
                              {friend.username}
                            </Typography>
                            <Chip
                              label={friend.status?.charAt(0).toUpperCase() + friend.status?.slice(1) || 'Offline'}
                              size="small"
                              sx={{
                                backgroundColor: getStatusColor(friend.status),
                                color: 'white',
                                fontSize: '0.75rem',
                                height: 20
                              }}
                            />
                          </Box>
                        }
                        secondary={
                          isAlreadyInServer ? (
                            <Typography variant="caption" sx={{ color: '#43b581' }}>
                              Already in server
                            </Typography>
                          ) : (
                            <Typography variant="caption" sx={{ color: '#8e9297' }}>
                              Friends since {new Date(friend.friendsSince).toLocaleDateString()}
                            </Typography>
                          )
                        }
                      />
                      
                      <ListItemSecondaryAction>
                        {isAlreadyInServer ? (
                          <Chip
                            label="In Server"
                            size="small"
                            sx={{
                              backgroundColor: '#43b581',
                              color: 'white'
                            }}
                          />
                        ) : (
                          <Button
                            variant="contained"
                            size="small"
                            startIcon={<SendIcon />}
                            onClick={() => inviteFriendToServer(friend._id)}
                            disabled={loading}
                            sx={{
                              backgroundColor: '#5865F2',
                              '&:hover': {
                                backgroundColor: '#4752C4',
                              },
                            }}
                          >
                            Invite
                          </Button>
                        )}
                      </ListItemSecondaryAction>
                    </ListItem>
                  );
                })}
              </List>
            )}
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mt: 2, backgroundColor: '#f04747', color: 'white' }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mt: 2, backgroundColor: '#43b581', color: 'white' }}>
            {success}
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button
          onClick={handleClose}
          sx={{ color: '#8e9297' }}
        >
          Cancel
        </Button>
        
        {tabValue === 0 ? (
          <Button
            onClick={generateInvite}
            disabled={loading || !selectedServer}
            variant="contained"
            sx={{
              backgroundColor: '#5865F2',
              '&:hover': {
                backgroundColor: '#4752C4',
              },
              '&:disabled': {
                backgroundColor: '#40444b',
                color: '#8e9297',
              },
            }}
          >
            {loading ? 'Generating...' : 'Generate Invite'}
          </Button>
        ) : (
          <Button
            onClick={joinServerByInvite}
            disabled={loading || !joinCode.trim()}
            variant="contained"
            sx={{
              backgroundColor: '#43b581',
              '&:hover': {
                backgroundColor: '#3ca374',
              },
              '&:disabled': {
                backgroundColor: '#40444b',
                color: '#8e9297',
              },
            }}
          >
            {loading ? 'Joining...' : 'Join Server'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

export default ServerInviteDialog;
import config from '../config';
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tab,
  Tabs,
  Box,
  TextField,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemSecondaryAction,
  Avatar,
  Button,
  IconButton,
  Typography,
  Badge,
  Chip,
  InputAdornment,
  Alert,
  Divider,
} from '@mui/material';
import {
  Search as SearchIcon,
  PersonAdd as PersonAddIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  PersonRemove as PersonRemoveIcon,
  Send as SendIcon,
} from '@mui/icons-material';

function FriendsManager({ open, onClose, user, token, socket }) {
  const [tabValue, setTabValue] = useState(0);
  const [friends, setFriends] = useState([]);
  const [friendRequests, setFriendRequests] = useState({ incoming: [], outgoing: [] });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [servers, setServers] = useState([]);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState(null);

  useEffect(() => {
    if (open) {
      fetchFriends();
      fetchFriendRequests();
      fetchServers();
    }
  }, [open]);

  useEffect(() => {
    if (searchQuery.length >= 2) {
      searchUsers();
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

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

  const fetchFriendRequests = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/friends/requests`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setFriendRequests(data);
      }
    } catch (error) {
      console.error('Failed to fetch friend requests:', error);
    }
  };

  const fetchServers = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/servers`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setServers(data);
      }
    } catch (error) {
      console.error('Failed to fetch servers:', error);
    }
  };

  const searchUsers = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/users/search?q=${searchQuery}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data);
      }
    } catch (error) {
      console.error('Failed to search users:', error);
    }
  };

  const sendFriendRequest = async (userId) => {
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await fetch(`${config.API_URL}/api/friends/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userId })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccess('Friend request sent!');
        fetchFriendRequests();
        
        // Emit socket event for real-time notifications
        socket?.emit('friend-request-sent', {
          senderId: user.id,
          receiverId: userId
        });
      } else {
        setError(data.error || 'Failed to send friend request');
      }
    } catch (error) {
      setError('Failed to send friend request');
    } finally {
      setLoading(false);
    }
  };

  const handleFriendRequest = async (requestId, action) => {
    setLoading(true);
    
    try {
      const response = await fetch(`${config.API_URL}/api/friends/request/${requestId}/${action}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        setSuccess(`Friend request ${action}ed!`);
        fetchFriends();
        fetchFriendRequests();
        
        // Emit socket event for real-time notifications
        if (action === 'accept') {
          socket?.emit('friend-request-accepted', { requestId });
        }
      } else {
        setError(`Failed to ${action} friend request`);
      }
    } catch (error) {
      setError(`Failed to ${action} friend request`);
    } finally {
      setLoading(false);
    }
  };

  const removeFriend = async (friendId) => {
    if (!window.confirm('Are you sure you want to remove this friend?')) return;
    
    setLoading(true);
    
    try {
      const response = await fetch(`${config.API_URL}/api/friends/${friendId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        setSuccess('Friend removed');
        fetchFriends();
      } else {
        setError('Failed to remove friend');
      }
    } catch (error) {
      setError('Failed to remove friend');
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

  const getStatusText = (status) => {
    return status?.charAt(0).toUpperCase() + status?.slice(1) || 'Offline';
  };

  const inviteFriendToServer = async (serverId) => {
    if (!selectedFriend) return;
    
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${config.API_URL}/api/servers/${serverId}/invite-friend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ friendId: selectedFriend._id })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccess(data.message);
        setInviteDialogOpen(false);
        setSelectedFriend(null);
      } else {
        setError(data.error || 'Failed to invite friend');
      }
    } catch (error) {
      setError('Failed to invite friend. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
    setError('');
    setSuccess('');
  };

  const totalPendingRequests = friendRequests.incoming.length;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: '#36393f',
          color: 'white',
          height: '80vh'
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
            <Tab label="Friends" />
            <Tab 
              label={
                <Badge badgeContent={totalPendingRequests} color="error">
                  Requests
                </Badge>
              } 
            />
            <Tab label="Add Friend" />
          </Tabs>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {error && (
          <Alert severity="error" sx={{ m: 2, backgroundColor: '#f04747', color: 'white' }}>
            {error}
          </Alert>
        )}
        
        {success && (
          <Alert severity="success" sx={{ m: 2, backgroundColor: '#43b581', color: 'white' }}>
            {success}
          </Alert>
        )}

        {/* Friends Tab */}
        {tabValue === 0 && (
          <Box sx={{ flex: 1, overflow: 'auto' }}>
            <Box sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Friends — {friends.length}
              </Typography>
              
              {friends.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="h6" sx={{ color: '#8e9297', mb: 1 }}>
                    No friends yet
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#72767d' }}>
                    Add some friends to start chatting!
                  </Typography>
                </Box>
              ) : (
                <List>
                  {friends.map((friend) => (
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
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                              {friend.username}
                            </Typography>
                            <Chip
                              label={getStatusText(friend.status)}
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
                          <Typography variant="caption" sx={{ color: '#8e9297' }}>
                            Friends since {new Date(friend.friendsSince).toLocaleDateString()}
                          </Typography>
                        }
                      />
                      
                      <ListItemSecondaryAction>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<SendIcon />}
                          sx={{ 
                            mr: 1, 
                            borderColor: '#5865F2', 
                            color: '#5865F2',
                            '&:hover': {
                              backgroundColor: '#5865F2',
                              color: 'white'
                            }
                          }}
                        >
                          Message
                        </Button>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<PersonAddIcon />}
                          onClick={() => {
                            setSelectedFriend(friend);
                            setInviteDialogOpen(true);
                          }}
                          sx={{ 
                            mr: 1, 
                            borderColor: '#43b581', 
                            color: '#43b581',
                            '&:hover': {
                              backgroundColor: '#43b581',
                              color: 'white'
                            }
                          }}
                        >
                          Invite
                        </Button>
                        <IconButton
                          onClick={() => removeFriend(friend._id)}
                          sx={{ color: '#f04747' }}
                        >
                          <PersonRemoveIcon />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Box>
        )}

        {/* Friend Requests Tab */}
        {tabValue === 1 && (
          <Box sx={{ flex: 1, overflow: 'auto' }}>
            <Box sx={{ p: 2 }}>
              {/* Incoming Requests */}
              <Typography variant="h6" sx={{ mb: 2 }}>
                Incoming Requests — {friendRequests.incoming.length}
              </Typography>
              
              {friendRequests.incoming.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 2, mb: 3 }}>
                  <Typography variant="body2" sx={{ color: '#8e9297' }}>
                    No pending requests
                  </Typography>
                </Box>
              ) : (
                <List sx={{ mb: 3 }}>
                  {friendRequests.incoming.map((request) => (
                    <ListItem key={request._id} sx={{ py: 2 }}>
                      <ListItemAvatar>
                        <Avatar sx={{ backgroundColor: '#5865F2' }}>
                          {request.sender.username.charAt(0).toUpperCase()}
                        </Avatar>
                      </ListItemAvatar>
                      
                      <ListItemText
                        primary={request.sender.username}
                        secondary={`Sent ${new Date(request.createdAt).toLocaleDateString()}`}
                      />
                      
                      <ListItemSecondaryAction>
                        <IconButton
                          onClick={() => handleFriendRequest(request._id, 'accept')}
                          sx={{ color: '#43b581', mr: 1 }}
                          disabled={loading}
                        >
                          <CheckIcon />
                        </IconButton>
                        <IconButton
                          onClick={() => handleFriendRequest(request._id, 'decline')}
                          sx={{ color: '#f04747' }}
                          disabled={loading}
                        >
                          <CloseIcon />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}

              <Divider sx={{ backgroundColor: '#40444b', my: 2 }} />

              {/* Outgoing Requests */}
              <Typography variant="h6" sx={{ mb: 2 }}>
                Outgoing Requests — {friendRequests.outgoing.length}
              </Typography>
              
              {friendRequests.outgoing.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 2 }}>
                  <Typography variant="body2" sx={{ color: '#8e9297' }}>
                    No outgoing requests
                  </Typography>
                </Box>
              ) : (
                <List>
                  {friendRequests.outgoing.map((request) => (
                    <ListItem key={request._id} sx={{ py: 2 }}>
                      <ListItemAvatar>
                        <Avatar sx={{ backgroundColor: '#5865F2' }}>
                          {request.receiver.username.charAt(0).toUpperCase()}
                        </Avatar>
                      </ListItemAvatar>
                      
                      <ListItemText
                        primary={request.receiver.username}
                        secondary={`Sent ${new Date(request.createdAt).toLocaleDateString()}`}
                      />
                      
                      <ListItemSecondaryAction>
                        <Chip
                          label="Pending"
                          size="small"
                          sx={{
                            backgroundColor: '#faa61a',
                            color: 'white'
                          }}
                        />
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Box>
        )}

        {/* Add Friend Tab */}
        {tabValue === 2 && (
          <Box sx={{ flex: 1, overflow: 'auto' }}>
            <Box sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Add Friend
              </Typography>
              
              <TextField
                fullWidth
                placeholder="Search by username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                sx={{
                  mb: 3,
                  '& .MuiOutlinedInput-root': {
                    backgroundColor: '#40444b',
                    color: 'white',
                    '& fieldset': { borderColor: '#40444b' },
                    '&:hover fieldset': { borderColor: '#5865F2' },
                    '&.Mui-focused fieldset': { borderColor: '#5865F2' },
                  },
                  '& .MuiOutlinedInput-input': {
                    '&::placeholder': { color: '#8e9297', opacity: 1 },
                  },
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#8e9297' }} />
                    </InputAdornment>
                  ),
                }}
              />

              {searchResults.length > 0 && (
                <List>
                  {searchResults.map((searchUser) => {
                    const isFriend = friends.some(f => f._id === searchUser._id);
                    const hasPendingRequest = friendRequests.outgoing.some(r => r.receiver._id === searchUser._id);
                    
                    return (
                      <ListItem key={searchUser._id} sx={{ py: 2 }}>
                        <ListItemAvatar>
                          <Avatar sx={{ backgroundColor: '#5865F2' }}>
                            {searchUser.username.charAt(0).toUpperCase()}
                          </Avatar>
                        </ListItemAvatar>
                        
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Typography variant="subtitle1">
                                {searchUser.username}
                              </Typography>
                              <Chip
                                label={getStatusText(searchUser.status)}
                                size="small"
                                sx={{
                                  backgroundColor: getStatusColor(searchUser.status),
                                  color: 'white',
                                  fontSize: '0.75rem',
                                  height: 20
                                }}
                              />
                            </Box>
                          }
                        />
                        
                        <ListItemSecondaryAction>
                          {isFriend ? (
                            <Chip label="Already Friends" color="success" />
                          ) : hasPendingRequest ? (
                            <Chip label="Request Sent" sx={{ backgroundColor: '#faa61a', color: 'white' }} />
                          ) : (
                            <Button
                              variant="contained"
                              size="small"
                              startIcon={<PersonAddIcon />}
                              onClick={() => sendFriendRequest(searchUser._id)}
                              disabled={loading}
                              sx={{
                                backgroundColor: '#5865F2',
                                '&:hover': {
                                  backgroundColor: '#4752C4',
                                },
                              }}
                            >
                              Add Friend
                            </Button>
                          )}
                        </ListItemSecondaryAction>
                      </ListItem>
                    );
                  })}
                </List>
              )}
              
              {searchQuery.length >= 2 && searchResults.length === 0 && (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body2" sx={{ color: '#8e9297' }}>
                    No users found matching "{searchQuery}"
                  </Typography>
                </Box>
              )}
              
              {searchQuery.length < 2 && (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body2" sx={{ color: '#8e9297' }}>
                    Type at least 2 characters to search for users
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        )}
      </DialogContent>

      {/* Server Invitation Dialog */}
      <Dialog
        open={inviteDialogOpen}
        onClose={() => {
          setInviteDialogOpen(false);
          setSelectedFriend(null);
        }}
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
          Invite {selectedFriend?.username} to a Server
        </DialogTitle>
        
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#8e9297', mb: 3 }}>
            Select a server to invite {selectedFriend?.username} to:
          </Typography>
          
          {servers.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body2" sx={{ color: '#8e9297' }}>
                You're not a member of any servers yet.
              </Typography>
            </Box>
          ) : (
            <List>
              {servers.map((server) => (
                <ListItem key={server._id} sx={{ py: 1 }}>
                  <ListItemAvatar>
                    <Avatar sx={{ backgroundColor: '#5865F2' }}>
                      {server.name.charAt(0).toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>
                  
                  <ListItemText
                    primary={server.name}
                    secondary={`${server.members?.length || 0} members`}
                  />
                  
                  <ListItemSecondaryAction>
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => inviteFriendToServer(server._id)}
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
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          )}
        </DialogContent>
        
        <DialogActions>
          <Button 
            onClick={() => {
              setInviteDialogOpen(false);
              setSelectedFriend(null);
            }}
            sx={{ color: '#8e9297' }}
          >
            Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
}

export default FriendsManager;
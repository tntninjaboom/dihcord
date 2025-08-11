import React, { useState } from 'react';
import {
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
  TextField,
  Avatar,
  InputAdornment,
} from '@mui/material';
import {
  Search as SearchIcon,
  PersonAdd as PersonAddIcon,
} from '@mui/icons-material';

function DirectMessagesSidebar({ selectedDM, onDMSelect, user, token }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [directMessages, setDirectMessages] = useState([]);

  // Mock direct messages for now - in a real app, these would come from your API
  const mockDMs = [
    { _id: '1', username: 'alice', lastMessage: 'Hey there!', timestamp: new Date() },
    { _id: '2', username: 'bob', lastMessage: 'How are you doing?', timestamp: new Date() },
    { _id: '3', username: 'charlie', lastMessage: 'See you tomorrow!', timestamp: new Date() },
  ];

  const filteredDMs = mockDMs.filter(dm =>
    dm.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Box
      sx={{
        width: 240,
        backgroundColor: '#2f3136',
        display: 'flex',
        flexDirection: 'column',
        borderTop: '1px solid #202225',
      }}
    >
      <Box
        sx={{
          p: 2,
          borderBottom: '1px solid #202225',
        }}
      >
        <Typography variant="h6" sx={{ color: 'white', fontWeight: 'bold', mb: 2 }}>
          Direct Messages
        </Typography>
        
        <TextField
          fullWidth
          placeholder="Find or start a conversation"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          size="small"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: '#8e9297', fontSize: '1rem' }} />
              </InputAdornment>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: '#202225',
              color: 'white',
              '& fieldset': { border: 'none' },
              '&:hover fieldset': { border: 'none' },
              '&.Mui-focused fieldset': { border: 'none' },
            },
            '& .MuiOutlinedInput-input': {
              fontSize: '0.875rem',
              '&::placeholder': { color: '#8e9297', opacity: 1 },
            },
          }}
        />
      </Box>

      <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
        <List dense>
          {filteredDMs.map((dm) => (
            <ListItem key={dm._id} sx={{ px: 1 }}>
              <ListItemButton
                onClick={() => onDMSelect(dm)}
                sx={{
                  borderRadius: 1,
                  color: selectedDM?._id === dm._id ? 'white' : '#8e9297',
                  backgroundColor: selectedDM?._id === dm._id ? '#393c43' : 'transparent',
                  '&:hover': {
                    backgroundColor: '#393c43',
                    color: '#dcddde',
                  },
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <Avatar
                  sx={{
                    width: 32,
                    height: 32,
                    backgroundColor: '#5865F2',
                    fontSize: '0.875rem',
                  }}
                >
                  {dm.username.charAt(0).toUpperCase()}
                </Avatar>
                <Box sx={{ flexGrow: 1, overflow: 'hidden' }}>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: selectedDM?._id === dm._id ? 'bold' : 'normal',
                      color: 'inherit',
                    }}
                  >
                    {dm.username}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: '#8e9297',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      display: 'block',
                    }}
                  >
                    {dm.lastMessage}
                  </Typography>
                </Box>
              </ListItemButton>
            </ListItem>
          ))}
          
          {filteredDMs.length === 0 && searchQuery && (
            <ListItem>
              <ListItemText
                primary="No direct messages found"
                primaryTypographyProps={{
                  color: '#8e9297',
                  fontSize: '0.875rem',
                  textAlign: 'center',
                }}
              />
            </ListItem>
          )}
        </List>
      </Box>
    </Box>
  );
}

export default DirectMessagesSidebar;
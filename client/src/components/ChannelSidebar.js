import config from '../config';
import React, { useState } from 'react';
import {
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  Tag as TagIcon,
  VolumeUp as VoiceIcon,
  Add as AddIcon,
  ExpandMore as ExpandIcon,
} from '@mui/icons-material';

function ChannelSidebar({ server, selectedChannel, onChannelSelect, token, onServerUpdate }) {
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [channelForm, setChannelForm] = useState({ name: '', type: 'text' });

  const handleCreateChannel = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/servers/${server._id}/channels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(channelForm),
      });

      if (response.ok) {
        setCreateChannelOpen(false);
        setChannelForm({ name: '', type: 'text' });
        onServerUpdate();
      }
    } catch (error) {
      console.error('Failed to create channel:', error);
    }
  };

  const textChannels = server.channels?.filter(channel => channel.type === 'text') || [];
  const voiceChannels = server.channels?.filter(channel => channel.type === 'voice') || [];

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
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography variant="h6" sx={{ color: 'white', fontWeight: 'bold' }}>
          {server.name}
        </Typography>
        <IconButton
          size="small"
          onClick={() => setCreateChannelOpen(true)}
          sx={{ color: '#b9bbbe' }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
        {textChannels.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                px: 2,
                py: 0.5,
                color: '#8e9297',
                textTransform: 'uppercase',
                fontSize: '0.75rem',
                fontWeight: 'bold',
              }}
            >
              <ExpandIcon sx={{ fontSize: '0.75rem', mr: 0.5 }} />
              Text Channels
            </Box>
            <List dense>
              {textChannels.map((channel) => (
                <ListItem key={channel._id} sx={{ px: 1 }}>
                  <ListItemButton
                    onClick={() => onChannelSelect(channel)}
                    sx={{
                      borderRadius: 1,
                      color: selectedChannel?._id === channel._id ? 'white' : '#8e9297',
                      backgroundColor: selectedChannel?._id === channel._id ? '#393c43' : 'transparent',
                      '&:hover': {
                        backgroundColor: '#393c43',
                        color: '#dcddde',
                      },
                    }}
                  >
                    <TagIcon sx={{ fontSize: '1rem', mr: 1, opacity: 0.7 }} />
                    <ListItemText
                      primary={channel.name}
                      primaryTypographyProps={{
                        fontSize: '0.9rem',
                        fontWeight: selectedChannel?._id === channel._id ? 'bold' : 'normal',
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {voiceChannels.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                px: 2,
                py: 0.5,
                color: '#8e9297',
                textTransform: 'uppercase',
                fontSize: '0.75rem',
                fontWeight: 'bold',
              }}
            >
              <ExpandIcon sx={{ fontSize: '0.75rem', mr: 0.5 }} />
              Voice Channels
            </Box>
            <List dense>
              {voiceChannels.map((channel) => (
                <ListItem key={channel._id} sx={{ px: 1 }}>
                  <ListItemButton
                    onClick={() => onChannelSelect(channel)}
                    sx={{
                      borderRadius: 1,
                      color: selectedChannel?._id === channel._id ? 'white' : '#8e9297',
                      backgroundColor: selectedChannel?._id === channel._id ? '#393c43' : 'transparent',
                      '&:hover': {
                        backgroundColor: '#393c43',
                        color: '#dcddde',
                      },
                    }}
                  >
                    <VoiceIcon sx={{ fontSize: '1rem', mr: 1, opacity: 0.7 }} />
                    <ListItemText
                      primary={channel.name}
                      primaryTypographyProps={{
                        fontSize: '0.9rem',
                        fontWeight: selectedChannel?._id === channel._id ? 'bold' : 'normal',
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </Box>
        )}
      </Box>

      <Dialog open={createChannelOpen} onClose={() => setCreateChannelOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Channel</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Channel Name"
            fullWidth
            variant="outlined"
            value={channelForm.name}
            onChange={(e) => setChannelForm({ ...channelForm, name: e.target.value })}
          />
          <FormControl fullWidth margin="dense" sx={{ mt: 2 }}>
            <InputLabel>Channel Type</InputLabel>
            <Select
              value={channelForm.type}
              label="Channel Type"
              onChange={(e) => setChannelForm({ ...channelForm, type: e.target.value })}
            >
              <MenuItem value="text">
                <TagIcon sx={{ mr: 1, fontSize: '1rem' }} />
                Text Channel
              </MenuItem>
              <MenuItem value="voice">
                <VoiceIcon sx={{ mr: 1, fontSize: '1rem' }} />
                Voice Channel
              </MenuItem>
            </Select>
          </FormControl>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
            <Button onClick={() => setCreateChannelOpen(false)}>Cancel</Button>
            <Button
              onClick={handleCreateChannel}
              variant="contained"
              disabled={!channelForm.name.trim()}
            >
              Create
            </Button>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
}

export default ChannelSidebar;
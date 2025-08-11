import config from '../config';
import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  Box,
  Typography,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Chip,
  CircularProgress,
  InputAdornment,
  IconButton,
} from '@mui/material';
import {
  Search as SearchIcon,
  Close as CloseIcon,
  Message as MessageIcon,
} from '@mui/icons-material';

function SearchDialog({ open, onClose, token, selectedChannel }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const searchTimeout = useRef(null);

  useEffect(() => {
    if (query.trim() && query.length > 2) {
      if (searchTimeout.current) {
        clearTimeout(searchTimeout.current);
      }
      
      searchTimeout.current = setTimeout(() => {
        performSearch(query);
      }, 500);
    } else {
      setResults([]);
    }

    return () => {
      if (searchTimeout.current) {
        clearTimeout(searchTimeout.current);
      }
    };
  }, [query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      setError('');
    }
  }, [open]);

  const performSearch = async (searchQuery) => {
    setLoading(true);
    setError('');
    
    try {
      const params = new URLSearchParams({
        q: searchQuery,
      });
      
      if (selectedChannel) {
        params.append('channelId', selectedChannel._id);
      }

      const response = await fetch(`${config.API_URL}/api/search/messages?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setResults(data);
      } else {
        setError('Search failed. Please try again.');
      }
    } catch (error) {
      console.error('Search error:', error);
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const highlightText = (text, highlight) => {
    if (!highlight || !text) return text;
    
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return parts.map((part, i) => (
      part.toLowerCase() === highlight.toLowerCase() ? (
        <span key={i} style={{ backgroundColor: '#5865F2', color: 'white', padding: '2px 4px', borderRadius: 2 }}>
          {part}
        </span>
      ) : part
    ));
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleString();
  };

  const truncateText = (text, maxLength = 100) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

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
          height: '80vh',
        }
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SearchIcon />
          <Typography variant="h6">
            Search Messages
            {selectedChannel && (
              <Typography variant="body2" component="span" sx={{ color: '#8e9297', ml: 1 }}>
                in #{selectedChannel.name}
              </Typography>
            )}
          </Typography>
        </Box>
        <IconButton onClick={onClose} sx={{ color: '#8e9297' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      
      <DialogContent sx={{ p: 0 }}>
        <Box sx={{ p: 3, borderBottom: '1px solid #40444b' }}>
          <TextField
            fullWidth
            placeholder="Search for messages..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#8e9297' }} />
                </InputAdornment>
              ),
              endAdornment: loading && (
                <InputAdornment position="end">
                  <CircularProgress size={20} sx={{ color: '#5865F2' }} />
                </InputAdornment>
              ),
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                backgroundColor: '#40444b',
                color: 'white',
                '& fieldset': { border: 'none' },
                '&:hover fieldset': { border: 'none' },
                '&.Mui-focused fieldset': { border: '2px solid #5865F2' },
              },
              '& .MuiOutlinedInput-input': {
                '&::placeholder': { color: '#8e9297', opacity: 1 },
              },
            }}
          />
          
          {query.length > 0 && query.length <= 2 && (
            <Typography variant="body2" sx={{ color: '#8e9297', mt: 1 }}>
              Type at least 3 characters to search
            </Typography>
          )}
        </Box>

        <Box sx={{ flex: 1, overflow: 'auto' }}>
          {error && (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body1" sx={{ color: '#f04747' }}>
                {error}
              </Typography>
            </Box>
          )}

          {query.length > 2 && !loading && !error && results.length === 0 && (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <MessageIcon sx={{ fontSize: 48, color: '#8e9297', mb: 2 }} />
              <Typography variant="h6" sx={{ color: '#8e9297' }}>
                No messages found
              </Typography>
              <Typography variant="body2" sx={{ color: '#72767d' }}>
                Try different keywords or check your spelling
              </Typography>
            </Box>
          )}

          {query.length <= 2 && !loading && (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <SearchIcon sx={{ fontSize: 48, color: '#8e9297', mb: 2 }} />
              <Typography variant="h6" sx={{ color: '#8e9297' }}>
                Search for Messages
              </Typography>
              <Typography variant="body2" sx={{ color: '#72767d' }}>
                Find messages by typing keywords above
              </Typography>
            </Box>
          )}

          {results.length > 0 && (
            <List sx={{ p: 0 }}>
              {results.map((message, index) => (
                <ListItem
                  key={message._id}
                  sx={{
                    borderBottom: index < results.length - 1 ? '1px solid #40444b' : 'none',
                    py: 2,
                    px: 3,
                    '&:hover': {
                      backgroundColor: '#40444b',
                    },
                  }}
                >
                  <ListItemAvatar>
                    <Avatar
                      sx={{
                        backgroundColor: '#5865F2',
                        width: 40,
                        height: 40,
                      }}
                    >
                      {message.author?.username?.charAt(0).toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>
                  
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <Typography
                          variant="subtitle2"
                          sx={{ color: 'white', fontWeight: 'bold' }}
                        >
                          {message.author?.username}
                        </Typography>
                        
                        {message.channel && (
                          <Chip
                            label={`#${message.channel.name}`}
                            size="small"
                            sx={{
                              backgroundColor: '#5865F2',
                              color: 'white',
                              fontSize: '0.75rem',
                              height: 20,
                            }}
                          />
                        )}
                        
                        <Typography
                          variant="caption"
                          sx={{ color: '#8e9297', ml: 'auto' }}
                        >
                          {formatTime(message.createdAt)}
                        </Typography>
                      </Box>
                    }
                    secondary={
                      <Typography
                        variant="body2"
                        sx={{
                          color: '#dcddde',
                          mt: 0.5,
                          lineHeight: 1.4,
                        }}
                      >
                        {highlightText(truncateText(message.content), query)}
                      </Typography>
                    }
                  />
                </ListItem>
              ))}
              
              {results.length >= 50 && (
                <Box sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: '#8e9297' }}>
                    Showing first 50 results. Try a more specific search for better results.
                  </Typography>
                </Box>
              )}
            </List>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}

export default SearchDialog;
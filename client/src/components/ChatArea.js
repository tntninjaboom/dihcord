import config from '../config';
import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Typography,
  Paper,
  Avatar,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  List,
  ListItem,
  Chip,
  Menu,
  MenuItem,
  Tooltip,
  Popover,
  Divider,
} from '@mui/material';
import {
  Send as SendIcon,
  AttachFile as AttachIcon,
  EmojiEmotions as EmojiIcon,
  Close as CloseIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Reply as ReplyIcon,
  MoreVert as MoreIcon,
} from '@mui/icons-material';
import { parseMessageContent, formatTimestamp, formatFileSize } from '../utils/messageFormatting';

function ChatArea({ selectedChannel, selectedDM, user, token, socket, view }) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const [emojiAnchor, setEmojiAnchor] = useState(null);
  const [selectedMessageForEmoji, setSelectedMessageForEmoji] = useState(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const commonEmojis = ['😀', '😂', '❤️', '👍', '👎', '😍', '😢', '😮', '😡', '🎉', '🔥', '💯'];

  useEffect(() => {
    if (selectedChannel) {
      fetchMessages();
      socket?.emit('join-channel', selectedChannel._id);
      
      return () => {
        socket?.emit('leave-channel', selectedChannel._id);
      };
    }
  }, [selectedChannel, socket]);

  useEffect(() => {
    if (selectedDM) {
      fetchDirectMessages();
    }
  }, [selectedDM]);

  useEffect(() => {
    socket?.on('new-message', (newMessage) => {
      setMessages(prev => [...prev, newMessage]);
    });

    socket?.on('message-edited', (editedMessage) => {
      setMessages(prev => prev.map(msg => 
        msg._id === editedMessage._id ? editedMessage : msg
      ));
    });

    socket?.on('message-deleted', ({ messageId }) => {
      setMessages(prev => prev.filter(msg => msg._id !== messageId));
    });

    socket?.on('reaction-added', (messageWithReactions) => {
      setMessages(prev => prev.map(msg => 
        msg._id === messageWithReactions._id ? messageWithReactions : msg
      ));
    });

    return () => {
      socket?.off('new-message');
      socket?.off('message-edited');
      socket?.off('message-deleted');
      socket?.off('reaction-added');
    };
  }, [socket]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchMessages = async () => {
    if (!selectedChannel || !token) return;
    
    try {
      const response = await fetch(`${config.API_URL}/api/channels/${selectedChannel._id}/messages`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setMessages(data);
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  const fetchDirectMessages = async () => {
    if (!selectedDM || !token) return;
    
    try {
      const response = await fetch(`${config.API_URL}/api/direct-messages/${selectedDM._id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setMessages(data);
    } catch (error) {
      console.error('Failed to fetch direct messages:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFileSelect = (event) => {
    const selectedFile = event.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      
      if (selectedFile.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => setFilePreview(e.target.result);
        reader.readAsDataURL(selectedFile);
      } else {
        setFilePreview(null);
      }
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!message.trim() && !file) return;
    if (!selectedChannel && !selectedDM) return;

    if (editingMessage) {
      handleEditMessage();
      return;
    }

    let attachments = [];
    
    if (file) {
      const formData = new FormData();
      formData.append('file', file);
      
      try {
        const response = await fetch(`${config.API_URL}/api/upload`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData,
        });
        
        if (response.ok) {
          const fileData = await response.json();
          attachments.push(fileData);
        }
      } catch (error) {
        console.error('File upload failed:', error);
      }
    }

    const messageData = {
      content: message || (file ? `Shared ${file.name}` : ''),
      author: user.id,
      attachments,
      replyTo: replyingTo?._id
    };

    if (selectedChannel) {
      messageData.channel = selectedChannel._id;
      messageData.directMessage = false;
    } else if (selectedDM) {
      messageData.recipient = selectedDM._id;
      messageData.directMessage = true;
    }

    socket?.emit('send-message', messageData);
    
    setMessage('');
    setFile(null);
    setFilePreview(null);
    setReplyingTo(null);
  };

  const handleEditMessage = async () => {
    if (!editingMessage || !message.trim()) return;

    try {
      const response = await fetch(`${config.API_URL}/api/messages/${editingMessage._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ content: message }),
      });

      if (response.ok) {
        const updatedMessage = await response.json();
        socket?.emit('edit-message', { messageId: editingMessage._id, content: message });
        setEditingMessage(null);
        setMessage('');
      }
    } catch (error) {
      console.error('Failed to edit message:', error);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    try {
      const response = await fetch(`${config.API_URL}/api/messages/${messageId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        socket?.emit('delete-message', { messageId });
      }
    } catch (error) {
      console.error('Failed to delete message:', error);
    }
    setContextMenu(null);
  };

  const handleAddReaction = async (messageId, emoji) => {
    try {
      const response = await fetch(`${config.API_URL}/api/messages/${messageId}/reactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ emoji }),
      });

      if (response.ok) {
        socket?.emit('add-reaction', { messageId, emoji, userId: user.id });
      }
    } catch (error) {
      console.error('Failed to add reaction:', error);
    }
    setEmojiAnchor(null);
    setSelectedMessageForEmoji(null);
  };

  const startEditing = (msg) => {
    setEditingMessage(msg);
    setMessage(msg.content);
    setContextMenu(null);
  };

  const startReplying = (msg) => {
    setReplyingTo(msg);
    setContextMenu(null);
  };

  const handleMessageContextMenu = (event, msg) => {
    event.preventDefault();
    setContextMenu({
      mouseX: event.clientX + 2,
      mouseY: event.clientY - 6,
      message: msg
    });
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const renderAttachment = (attachment) => {
    const isImage = attachment.mimetype.startsWith('image/');
    const isVideo = attachment.mimetype.startsWith('video/');
    
    if (isImage) {
      return (
        <Box sx={{ mt: 1 }}>
          <img
            src={`${config.API_URL}/uploads/${attachment.filename}`}
            alt={attachment.originalName}
            style={{
              maxWidth: '400px',
              maxHeight: '300px',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
            onClick={() => window.open(`${config.API_URL}/uploads/${attachment.filename}`, '_blank')}
          />
        </Box>
      );
    } else if (isVideo) {
      return (
        <Box sx={{ mt: 1 }}>
          <video
            controls
            style={{
              maxWidth: '400px',
              maxHeight: '300px',
              borderRadius: '4px',
            }}
          >
            <source src={`${config.API_URL}/uploads/${attachment.filename}`} type={attachment.mimetype} />
            Your browser does not support the video tag.
          </video>
        </Box>
      );
    } else {
      return (
        <Box sx={{ mt: 1 }}>
          <Button
            variant="outlined"
            onClick={() => window.open(`${config.API_URL}/uploads/${attachment.filename}`, '_blank')}
            startIcon={<AttachIcon />}
          >
            {attachment.originalName}
          </Button>
        </Box>
      );
    }
  };

  if (!selectedChannel && !selectedDM) {
    return (
      <Box
        sx={{
          flexGrow: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#36393f',
        }}
      >
        <Typography variant="h5" color="textSecondary">
          {view === 'servers' ? 'Select a channel to start chatting' : 'Select a conversation to start messaging'}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#36393f' }}>
      <Box
        sx={{
          p: 2,
          borderBottom: '1px solid #202225',
          backgroundColor: '#36393f',
        }}
      >
        <Typography variant="h6" sx={{ color: 'white' }}>
          {selectedChannel ? `# ${selectedChannel.name}` : `@ ${selectedDM?.username}`}
        </Typography>
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          overflow: 'auto',
          px: 2,
          py: 1,
        }}
      >
        {messages.map((msg) => (
          <Box key={msg._id} sx={{ mb: 2, display: 'flex', gap: 1, '&:hover .message-actions': { opacity: 1 } }}>
            <Avatar
              sx={{
                width: 40,
                height: 40,
                backgroundColor: '#5865F2',
                fontSize: '0.875rem',
              }}
            >
              {msg.author?.username?.charAt(0).toUpperCase()}
            </Avatar>
            <Box sx={{ flexGrow: 1 }}>
              {msg.replyTo && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, opacity: 0.7 }}>
                  <ReplyIcon sx={{ fontSize: 16, color: '#8e9297' }} />
                  <Typography variant="caption" sx={{ color: '#8e9297' }}>
                    Replying to {msg.replyTo.author?.username}: {msg.replyTo.content?.substring(0, 50)}...
                  </Typography>
                </Box>
              )}
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.5 }}>
                <Typography
                  variant="subtitle2"
                  sx={{ color: 'white', fontWeight: 'bold' }}
                >
                  {msg.author?.username}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: '#8e9297' }}
                >
                  {formatTime(msg.createdAt)}
                  {msg.edited && ' (edited)'}
                </Typography>
              </Box>
              <Box
                onContextMenu={(e) => handleMessageContextMenu(e, msg)}
                sx={{ position: 'relative', cursor: 'context-menu' }}
              >
                <Typography variant="body2" sx={{ color: '#dcddde', lineHeight: 1.4 }}>
                  {parseMessageContent(msg.content)}
                </Typography>
                {msg.attachments?.map((attachment, index) => (
                  <div key={index}>
                    {renderAttachment(attachment)}
                  </div>
                ))}
                {msg.reactions && msg.reactions.length > 0 && (
                  <Box sx={{ display: 'flex', gap: 0.5, mt: 1, flexWrap: 'wrap' }}>
                    {msg.reactions.map((reaction, index) => (
                      <Chip
                        key={index}
                        label={`${reaction.emoji} ${reaction.users.length}`}
                        size="small"
                        clickable
                        onClick={() => handleAddReaction(msg._id, reaction.emoji)}
                        sx={{
                          backgroundColor: reaction.users.some(u => u._id === user.id || u === user.id) 
                            ? '#5865F2' : '#40444b',
                          color: 'white',
                          fontSize: '0.75rem',
                          height: '24px'
                        }}
                      />
                    ))}
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        setEmojiAnchor(e.currentTarget);
                        setSelectedMessageForEmoji(msg);
                      }}
                      sx={{ width: 24, height: 24, color: '#8e9297' }}
                    >
                      <EmojiIcon fontSize="small" />
                    </IconButton>
                  </Box>
                )}
                
                {msg.author?._id === user.id && (
                  <Box
                    className="message-actions"
                    sx={{
                      position: 'absolute',
                      top: -8,
                      right: 0,
                      opacity: 0,
                      transition: 'opacity 0.2s',
                      backgroundColor: '#36393f',
                      borderRadius: 1,
                      border: '1px solid #40444b'
                    }}
                  >
                    <IconButton
                      size="small"
                      onClick={() => {
                        setEmojiAnchor(null);
                        setSelectedMessageForEmoji(msg);
                        handleAddReaction(msg._id, '👍');
                      }}
                      sx={{ color: '#8e9297' }}
                    >
                      <EmojiIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => startEditing(msg)}
                      sx={{ color: '#8e9297' }}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDeleteMessage(msg._id)}
                      sx={{ color: '#8e9297' }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                )}
              </Box>
            </Box>
          </Box>
        ))}
        <div ref={messagesEndRef} />
      </Box>

      <Box sx={{ p: 2 }}>
        {replyingTo && (
          <Paper
            sx={{
              p: 1.5,
              mb: 2,
              backgroundColor: '#40444b',
              display: 'flex',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <ReplyIcon sx={{ color: '#8e9297', fontSize: 16 }} />
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="caption" sx={{ color: '#8e9297' }}>
                Replying to {replyingTo.author?.username}
              </Typography>
              <Typography variant="body2" sx={{ color: 'white' }}>
                {replyingTo.content?.substring(0, 100)}...
              </Typography>
            </Box>
            <IconButton
              onClick={() => setReplyingTo(null)}
              sx={{ color: '#8e9297' }}
              size="small"
            >
              <CloseIcon />
            </IconButton>
          </Paper>
        )}
        
        {file && (
          <Paper
            sx={{
              p: 2,
              mb: 2,
              backgroundColor: '#40444b',
              display: 'flex',
              alignItems: 'center',
              gap: 2,
            }}
          >
            {filePreview && (
              <img
                src={filePreview}
                alt="Preview"
                style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 4 }}
              />
            )}
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="body2" sx={{ color: 'white' }}>
                {file.name}
              </Typography>
              <Typography variant="caption" sx={{ color: '#8e9297' }}>
                {formatFileSize(file.size)}
              </Typography>
            </Box>
            <IconButton
              onClick={() => {
                setFile(null);
                setFilePreview(null);
              }}
              sx={{ color: '#8e9297' }}
            >
              <CloseIcon />
            </IconButton>
          </Paper>
        )}
        
        {editingMessage && (
          <Paper
            sx={{
              p: 1.5,
              mb: 2,
              backgroundColor: '#40444b',
              display: 'flex',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <EditIcon sx={{ color: '#8e9297', fontSize: 16 }} />
            <Typography variant="caption" sx={{ color: '#8e9297' }}>
              Editing message
            </Typography>
            <Button
              size="small"
              onClick={() => {
                setEditingMessage(null);
                setMessage('');
              }}
              sx={{ color: '#8e9297' }}
            >
              Cancel
            </Button>
          </Paper>
        )}
        
        <form onSubmit={handleSendMessage}>
          <TextField
            fullWidth
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={editingMessage ? 'Edit your message...' : `Message ${selectedChannel ? `#${selectedChannel.name}` : `@${selectedDM?.username}`}`}
            multiline
            maxRows={4}
            InputProps={{
              endAdornment: (
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    style={{ display: 'none' }}
                    accept="image/*,video/*,.pdf,.doc,.docx,.txt,.zip,.rar"
                  />
                  {!editingMessage && (
                    <IconButton
                      onClick={() => fileInputRef.current?.click()}
                      sx={{ color: '#8e9297' }}
                    >
                      <AttachIcon />
                    </IconButton>
                  )}
                  <IconButton
                    type="submit"
                    disabled={!message.trim() && !file}
                    sx={{ color: '#8e9297' }}
                  >
                    <SendIcon />
                  </IconButton>
                </Box>
              ),
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                backgroundColor: '#40444b',
                color: 'white',
                '& fieldset': { border: 'none' },
                '&:hover fieldset': { border: 'none' },
                '&.Mui-focused fieldset': { border: 'none' },
              },
              '& .MuiOutlinedInput-input': {
                '&::placeholder': { color: '#8e9297', opacity: 1 },
              },
            }}
          />
        </form>
      </Box>

      {/* Context Menu */}
      <Menu
        open={contextMenu !== null}
        onClose={() => setContextMenu(null)}
        anchorReference="anchorPosition"
        anchorPosition={
          contextMenu !== null
            ? { top: contextMenu.mouseY, left: contextMenu.mouseX }
            : undefined
        }
      >
        <MenuItem onClick={() => startReplying(contextMenu?.message)}>
          <ReplyIcon sx={{ mr: 1, fontSize: 16 }} />
          Reply
        </MenuItem>
        {contextMenu?.message?.author?._id === user.id && [
          <MenuItem key="edit" onClick={() => startEditing(contextMenu?.message)}>
            <EditIcon sx={{ mr: 1, fontSize: 16 }} />
            Edit
          </MenuItem>,
          <Divider key="divider" />,
          <MenuItem 
            key="delete" 
            onClick={() => handleDeleteMessage(contextMenu?.message?._id)}
            sx={{ color: '#f04747' }}
          >
            <DeleteIcon sx={{ mr: 1, fontSize: 16 }} />
            Delete
          </MenuItem>
        ]}
        <MenuItem 
          onClick={(e) => {
            setEmojiAnchor(e.currentTarget);
            setSelectedMessageForEmoji(contextMenu?.message);
            setContextMenu(null);
          }}
        >
          <EmojiIcon sx={{ mr: 1, fontSize: 16 }} />
          Add Reaction
        </MenuItem>
      </Menu>

      {/* Emoji Picker */}
      <Popover
        open={Boolean(emojiAnchor)}
        anchorEl={emojiAnchor}
        onClose={() => {
          setEmojiAnchor(null);
          setSelectedMessageForEmoji(null);
        }}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'center',
        }}
        transformOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
      >
        <Box sx={{ p: 2, backgroundColor: '#36393f', maxWidth: 300 }}>
          <Typography variant="subtitle2" sx={{ color: 'white', mb: 1 }}>
            Choose a reaction
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {commonEmojis.map((emoji, index) => (
              <Button
                key={index}
                onClick={() => handleAddReaction(selectedMessageForEmoji?._id, emoji)}
                sx={{
                  minWidth: 40,
                  height: 40,
                  fontSize: '1.5rem',
                  backgroundColor: '#40444b',
                  '&:hover': {
                    backgroundColor: '#5865F2'
                  }
                }}
              >
                {emoji}
              </Button>
            ))}
          </Box>
        </Box>
      </Popover>
    </Box>
  );
}

export default ChatArea;
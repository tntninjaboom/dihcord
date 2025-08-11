import React from 'react';
import { Box } from '@mui/material';

export const parseMessageContent = (content) => {
  if (!content) return content;
  
  // Split the content by different markdown patterns
  let parts = [content];
  
  // Bold: **text** or __text__
  parts = parts.flatMap(part => {
    if (typeof part !== 'string') return part;
    return part.split(/(\*\*.*?\*\*|__.*?__)/g).map((segment, index) => {
      if (segment.match(/^\*\*(.*?)\*\*$/)) {
        return <strong key={index}>{segment.slice(2, -2)}</strong>;
      } else if (segment.match(/^__(.*?)__$/)) {
        return <strong key={index}>{segment.slice(2, -2)}</strong>;
      }
      return segment;
    });
  });
  
  // Italic: *text* or _text_
  parts = parts.flatMap(part => {
    if (typeof part !== 'string') return part;
    return part.split(/(\*.*?\*|_.*?_)/g).map((segment, index) => {
      if (segment.match(/^\*(.*?)\*$/) && !segment.match(/^\*\*(.*?)\*\*$/)) {
        return <em key={index}>{segment.slice(1, -1)}</em>;
      } else if (segment.match(/^_(.*?)_$/) && !segment.match(/^__(.*?)__$/)) {
        return <em key={index}>{segment.slice(1, -1)}</em>;
      }
      return segment;
    });
  });
  
  // Strikethrough: ~~text~~
  parts = parts.flatMap(part => {
    if (typeof part !== 'string') return part;
    return part.split(/(~~.*?~~)/g).map((segment, index) => {
      if (segment.match(/^~~(.*?)~~$/)) {
        return <span key={index} style={{ textDecoration: 'line-through' }}>{segment.slice(2, -2)}</span>;
      }
      return segment;
    });
  });
  
  // Underline: __text__ (alternative interpretation)
  parts = parts.flatMap(part => {
    if (typeof part !== 'string') return part;
    return part.split(/(\\u.*?\\u)/g).map((segment, index) => {
      if (segment.match(/^\\u(.*?)\\u$/)) {
        return <span key={index} style={{ textDecoration: 'underline' }}>{segment.slice(2, -2)}</span>;
      }
      return segment;
    });
  });
  
  // Code: `text`
  parts = parts.flatMap(part => {
    if (typeof part !== 'string') return part;
    return part.split(/(`.+?`)/g).map((segment, index) => {
      if (segment.match(/^`.+?`$/)) {
        return (
          <Box
            key={index}
            component="span"
            sx={{
              backgroundColor: '#2f3136',
              padding: '2px 4px',
              borderRadius: '3px',
              fontFamily: 'Consolas, Monaco, monospace',
              fontSize: '0.85em',
              border: '1px solid #202225'
            }}
          >
            {segment.slice(1, -1)}
          </Box>
        );
      }
      return segment;
    });
  });
  
  // Code blocks: ```text```
  parts = parts.flatMap(part => {
    if (typeof part !== 'string') return part;
    return part.split(/(```[\s\S]*?```)/g).map((segment, index) => {
      if (segment.match(/^```[\s\S]*?```$/)) {
        const code = segment.slice(3, -3).trim();
        const lines = code.split('\n');
        
        return (
          <Box
            key={index}
            sx={{
              backgroundColor: '#2f3136',
              padding: '8px 12px',
              borderRadius: '4px',
              fontFamily: 'Consolas, Monaco, monospace',
              fontSize: '0.875em',
              border: '1px solid #202225',
              margin: '4px 0',
              display: 'block',
              whiteSpace: 'pre-wrap',
              overflowX: 'auto'
            }}
          >
            {lines.map((line, lineIndex) => (
              <div key={lineIndex}>{line}</div>
            ))}
          </Box>
        );
      }
      return segment;
    });
  });
  
  // Spoiler: ||text||
  parts = parts.flatMap(part => {
    if (typeof part !== 'string') return part;
    return part.split(/(\|\|.*?\|\|)/g).map((segment, index) => {
      if (segment.match(/^\|\|(.*?)\|\|$/)) {
        return (
          <SpoilerText key={index} text={segment.slice(2, -2)} />
        );
      }
      return segment;
    });
  });
  
  // URLs: https://... or http://...
  parts = parts.flatMap(part => {
    if (typeof part !== 'string') return part;
    return part.split(/(https?:\/\/[^\s]+)/g).map((segment, index) => {
      if (segment.match(/^https?:\/\/[^\s]+$/)) {
        return (
          <a
            key={index}
            href={segment}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: '#00b0f4',
              textDecoration: 'none'
            }}
            onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
            onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
          >
            {segment}
          </a>
        );
      }
      return segment;
    });
  });
  
  return parts;
};

// Spoiler component that hides/shows text on click
const SpoilerText = ({ text }) => {
  const [revealed, setRevealed] = React.useState(false);
  
  return (
    <Box
      component="span"
      onClick={() => setRevealed(!revealed)}
      sx={{
        backgroundColor: revealed ? '#202225' : '#202225',
        color: revealed ? 'white' : 'transparent',
        padding: '0 2px',
        borderRadius: '3px',
        cursor: 'pointer',
        userSelect: revealed ? 'text' : 'none',
        transition: 'all 0.1s ease',
        '&:hover': {
          backgroundColor: '#36393f'
        }
      }}
    >
      {revealed ? text : '█'.repeat(Math.min(text.length, 10))}
    </Box>
  );
};

// Helper function to format timestamps
export const formatTimestamp = (date) => {
  const now = new Date();
  const messageDate = new Date(date);
  const diffInMs = now - messageDate;
  const diffInHours = diffInMs / (1000 * 60 * 60);
  
  if (diffInHours < 1) {
    const minutes = Math.floor(diffInMs / (1000 * 60));
    return minutes < 1 ? 'Just now' : `${minutes}m ago`;
  } else if (diffInHours < 24) {
    return `${Math.floor(diffInHours)}h ago`;
  } else if (diffInHours < 48) {
    return 'Yesterday';
  } else {
    return messageDate.toLocaleDateString();
  }
};

// Helper function to detect and format mentions
export const formatMentions = (content, users = []) => {
  if (!content) return content;
  
  return content.replace(/@(\w+)/g, (match, username) => {
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (user) {
      return `<@${user.id}>`;
    }
    return match;
  });
};

// Helper function to convert file size to human readable format
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Helper function to get file type from mime type
export const getFileType = (mimetype) => {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype.startsWith('audio/')) return 'audio';
  if (mimetype.includes('pdf')) return 'pdf';
  if (mimetype.includes('document') || mimetype.includes('word')) return 'document';
  if (mimetype.includes('spreadsheet') || mimetype.includes('excel')) return 'spreadsheet';
  if (mimetype.includes('text')) return 'text';
  if (mimetype.includes('zip') || mimetype.includes('rar') || mimetype.includes('archive')) return 'archive';
  return 'file';
};

const messageUtils = {
  parseMessageContent,
  formatTimestamp,
  formatMentions,
  formatFileSize,
  getFileType
};

export default messageUtils;
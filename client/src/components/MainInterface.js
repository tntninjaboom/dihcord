import React, { useState, useEffect } from 'react';
import { Box } from '@mui/material';
import ServerSidebar from './ServerSidebar';
import ChannelSidebar from './ChannelSidebar';
import ChatArea from './ChatArea';
import DirectMessagesSidebar from './DirectMessagesSidebar';
import NotificationSystem from './NotificationSystem';
import UserProfile from './UserProfile';
import SearchDialog from './SearchDialog';
import ServerInviteDialog from './ServerInviteDialog';
import FriendsManager from './FriendsManager';
import config from '../config';

function MainInterface({ user, token, socket, onLogout }) {
  const [selectedServer, setSelectedServer] = useState(null);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [selectedDM, setSelectedDM] = useState(null);
  const [servers, setServers] = useState([]);
  const [view, setView] = useState('servers'); // 'servers' or 'dms'
  const [userProfileOpen, setUserProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [friendsManagerOpen, setFriendsManagerOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(user);

  useEffect(() => {
    fetchServers();
  }, []);

  const fetchServers = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/servers`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setServers(data);
      
      if (data.length > 0) {
        setSelectedServer(data[0]);
        if (data[0].channels && data[0].channels.length > 0) {
          setSelectedChannel(data[0].channels[0]);
        }
      }
    } catch (error) {
      console.error('Failed to fetch servers:', error);
    }
  };

  const handleServerSelect = (server) => {
    setSelectedServer(server);
    setSelectedChannel(server.channels[0] || null);
    setSelectedDM(null);
    setView('servers');
  };

  const handleChannelSelect = (channel) => {
    setSelectedChannel(channel);
    setSelectedDM(null);
  };

  const handleDMSelect = (dm) => {
    setSelectedDM(dm);
    setSelectedChannel(null);
    setSelectedServer(null);
    setView('dms');
  };

  const handleViewChange = (newView) => {
    setView(newView);
    if (newView === 'dms') {
      setSelectedServer(null);
      setSelectedChannel(null);
    } else {
      setSelectedDM(null);
    }
  };

  const handleUserProfileOpen = () => {
    setUserProfileOpen(true);
  };

  const handleSearchOpen = () => {
    setSearchOpen(true);
  };

  const handleInviteDialogOpen = () => {
    setInviteDialogOpen(true);
  };

  const handleFriendsManagerOpen = () => {
    setFriendsManagerOpen(true);
  };

  const handleUpdateUser = (updatedUser) => {
    setCurrentUser(updatedUser);
  };

  const handleJoinServer = (serverData) => {
    setServers(prev => [...prev, serverData]);
    setSelectedServer(serverData);
    setSelectedChannel(serverData.channels?.[0] || null);
    setView('servers');
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh' }}>
      <ServerSidebar
        servers={servers}
        selectedServer={selectedServer}
        onServerSelect={handleServerSelect}
        onLogout={onLogout}
        user={currentUser}
        token={token}
        onServersUpdate={fetchServers}
        view={view}
        onViewChange={handleViewChange}
        onUserProfileOpen={handleUserProfileOpen}
        onSearchOpen={handleSearchOpen}
        onInviteDialogOpen={handleInviteDialogOpen}
        onFriendsManagerOpen={handleFriendsManagerOpen}
      />
      
      {view === 'servers' && selectedServer && (
        <ChannelSidebar
          server={selectedServer}
          selectedChannel={selectedChannel}
          onChannelSelect={handleChannelSelect}
          token={token}
          onServerUpdate={fetchServers}
        />
      )}
      
      {view === 'dms' && (
        <DirectMessagesSidebar
          selectedDM={selectedDM}
          onDMSelect={handleDMSelect}
          user={currentUser}
          token={token}
        />
      )}
      
      <ChatArea
        selectedChannel={selectedChannel}
        selectedDM={selectedDM}
        user={currentUser}
        token={token}
        socket={socket}
        view={view}
      />

      <NotificationSystem
        socket={socket}
        user={currentUser}
      />

      <UserProfile
        open={userProfileOpen}
        onClose={() => setUserProfileOpen(false)}
        user={currentUser}
        token={token}
        socket={socket}
        onUpdateUser={handleUpdateUser}
      />

      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        token={token}
        selectedChannel={selectedChannel}
      />

      <ServerInviteDialog
        open={inviteDialogOpen}
        onClose={() => setInviteDialogOpen(false)}
        token={token}
        selectedServer={selectedServer}
        onJoinServer={handleJoinServer}
      />

      <FriendsManager
        open={friendsManagerOpen}
        onClose={() => setFriendsManagerOpen(false)}
        user={currentUser}
        token={token}
        socket={socket}
      />
    </Box>
  );
}

export default MainInterface;
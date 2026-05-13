import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const ChatContext = createContext();

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const useChat = () => useContext(ChatContext);

export const ChatProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState({});
  const navigate = useNavigate();

  const currentRoomRef = useRef(null);
  useEffect(() => {
    currentRoomRef.current = currentRoom;
  }, [currentRoom]);

  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) return;

    const newSocket = io(API_URL, {
      auth: { token }
    });

    setSocket(newSocket);

    newSocket.on('receive_message', (message) => {
      if (currentRoomRef.current && currentRoomRef.current.id !== message.RoomId) {
        setRooms(prev => prev.map(r => r.id === message.RoomId ? { ...r, unread: (r.unread || 0) + 1 } : r));
        return;
      }
      setMessages(prev => {
        // Prevent duplicate messages if already in state
        if (prev.some(m => m.id === message.id)) return prev;
        return [...prev, message];
      });
    });

    newSocket.on('typing_start', ({ userId, roomId }) => {
      setTypingUsers(prev => ({ ...prev, [roomId]: [...(prev[roomId] || []).filter(id => id !== userId), userId] }));
    });

    newSocket.on('typing_stop', ({ userId, roomId }) => {
      setTypingUsers(prev => ({ ...prev, [roomId]: (prev[roomId] || []).filter(id => id !== userId) }));
    });

    newSocket.on('user_online', ({ userId }) => {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, isOnline: true } : u));
    });

    newSocket.on('user_offline', ({ userId }) => {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, isOnline: false } : u));
    });

    newSocket.on('message_edited', ({ messageId, newContent, roomId }) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, content: newContent, isEdited: true } : m));
    });

    newSocket.on('message_deleted', ({ messageId, roomId }) => {
      setMessages(prev => prev.filter(m => m.id !== messageId));
    });

    newSocket.on('message_read', ({ messageId, roomId, readBy }) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, isRead: true } : m));
    });

    newSocket.on('reaction_added', ({ messageId, reaction, roomId }) => {
      setMessages(prev => prev.map(m => {
        if (m.id === messageId) {
          const reactions = m.Reactions || [];
          // Prevent duplicates
          if (reactions.some(r => r.id === reaction.id)) return m;
          return { ...m, Reactions: [...reactions, reaction] };
        }
        return m;
      }));
    });

    newSocket.on('reaction_removed', ({ messageId, emoji, userId, roomId }) => {
      setMessages(prev => prev.map(m => {
        if (m.id === messageId) {
          const reactions = (m.Reactions || []).filter(r => !(r.emoji === emoji && r.UserId === userId));
          return { ...m, Reactions: reactions };
        }
        return m;
      }));
    });

    newSocket.on('room_created', (room) => {
      setRooms(prev => {
        if (prev.some(r => r.id === room.id)) return prev;
        return [...prev, room];
      });
      newSocket.emit('join_room', room.id);
    });

    newSocket.on('room_updated', (updatedRoom) => {
      setRooms(prev => prev.map(r => r.id === updatedRoom.id ? { ...r, name: updatedRoom.name, description: updatedRoom.description } : r));
      setCurrentRoom(prev => prev?.id === updatedRoom.id ? { ...prev, name: updatedRoom.name, description: updatedRoom.description } : prev);
    });

    newSocket.on('room_deleted', (roomId) => {
      setRooms(prev => prev.filter(r => r.id !== roomId));
      setCurrentRoom(prev => prev?.id === roomId ? null : prev);
    });

    fetchRooms();
    fetchUsers();

    return () => newSocket.close();
  }, [token]);

  const fetchRooms = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/chat/rooms`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRooms(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchUsers = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/chat/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (socket && rooms.length > 0) {
      rooms.forEach(r => socket.emit('join_room', r.id));
    }
  }, [socket, rooms.length]);

  const fetchMessages = async (roomId) => {
    try {
      const { data } = await axios.get(`${API_URL}/api/chat/rooms/${roomId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(data);
    } catch (err) {
      console.error(err);
    }
  };

  const joinRoom = useCallback((room) => {
    setCurrentRoom(room);
    setRooms(prev => prev.map(r => r.id === room.id ? { ...r, unread: 0 } : r));
    socket?.emit('join_room', room.id);
    fetchMessages(room.id);
  }, [socket]);

  const sendMessage = useCallback((content) => {
    if (!content.trim() || !currentRoom) return;
    socket?.emit('send_message', {
      roomId: currentRoom.id,
      content
    });
  }, [currentRoom, socket]);

  const emitTyping = useCallback((isTyping) => {
    if (!currentRoom) return;
    socket?.emit(isTyping ? 'typing_start' : 'typing_stop', currentRoom.id);
  }, [currentRoom, socket]);

  const createRoom = async (name, isPrivate = false) => {
    try {
      const { data } = await axios.post(`${API_URL}/api/chat/rooms`, {
        name,
        isPrivate
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRooms(prev => [...prev, data]);
      joinRoom(data);
    } catch (err) {
      console.error(err);
    }
  };

  const createDM = async (targetUserId) => {
    try {
      const { data } = await axios.post(`${API_URL}/api/chat/dm`, {
        targetUserId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Add room if it doesn't exist in local state
      if (!rooms.some(r => r.id === data.id)) {
        setRooms(prev => [...prev, data]);
      }
      joinRoom(data);
    } catch (err) {
      console.error(err);
    }
  };

  const addMember = async (roomId, userId) => {
    try {
      await axios.post(`${API_URL}/api/chat/rooms/${roomId}/members`, {
        userId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Need to fetch rooms or users if required
      fetchRooms();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Failed to add member');
    }
  };

  const renameRoom = async (roomId, newName) => {
    try {
      await axios.put(`${API_URL}/api/chat/rooms/${roomId}`, {
        name: newName
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Failed to rename room');
    }
  };

  const deleteRoom = async (roomId) => {
    try {
      await axios.delete(`${API_URL}/api/chat/rooms/${roomId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Failed to delete room');
    }
  };

  const editMessage = useCallback((messageId, newContent) => {
    if (!currentRoom) return;
    socket?.emit('edit_message', { messageId, newContent, roomId: currentRoom.id });
  }, [currentRoom, socket]);

  const deleteMessage = useCallback((messageId) => {
    if (!currentRoom) return;
    socket?.emit('delete_message', { messageId, roomId: currentRoom.id });
  }, [currentRoom, socket]);

  const markAsRead = useCallback((messageId) => {
    if (!currentRoom) return;
    socket?.emit('mark_read', { messageId, roomId: currentRoom.id });
  }, [currentRoom, socket]);

  const addReaction = useCallback((messageId, emoji) => {
    if (!currentRoom) return;
    socket?.emit('add_reaction', { messageId, emoji, roomId: currentRoom.id });
  }, [currentRoom, socket]);

  return (
    <ChatContext.Provider value={{
      socket,
      rooms,
      users,
      currentRoom,
      messages,
      typingUsers,
      joinRoom,
      sendMessage,
      emitTyping,
      createRoom,
      createDM,
      addMember,
      renameRoom,
      deleteRoom,
      editMessage,
      deleteMessage,
      markAsRead,
      addReaction,
      user
    }}>
      {children}
    </ChatContext.Provider>
  );
};

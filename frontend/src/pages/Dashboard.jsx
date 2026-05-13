import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, Hash, Settings, LogOut, Plus, Search, 
  User as UserIcon, MoreVertical, MessageSquare, 
  Circle, Image as ImageIcon, Smile, FileText, Paperclip 
} from 'lucide-react';
import { useChat } from '../context/ChatContext';
import ReactMarkdown from 'react-markdown';
import { format } from 'date-fns';
import EmojiPicker from 'emoji-picker-react';
import axios from 'axios';

export default function Dashboard() {
  const { 
    rooms, users, currentRoom, messages, typingUsers, 
    joinRoom, sendMessage, emitTyping, createRoom, createDM, 
    addMember, renameRoom, deleteRoom, editMessage, deleteMessage, markAsRead, addReaction, user 
  } = useChat();

  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editContent, setEditContent] = useState('');
  
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [showUserList, setShowUserList] = useState(false);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [showRoomSettings, setShowRoomSettings] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const fileInputRef = useRef(null);
  
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
    
    // Automatically mark unseen messages in DMs as read
    if (currentRoom?.isPrivate) {
      messages.forEach(msg => {
        if (!msg.isRead && msg.UserId !== user?.id) {
          markAsRead(msg.id);
        }
      });
    }
  }, [messages, typingUsers, currentRoom, markAsRead, user?.id]);

  const handleMessageChange = (e) => {
    setNewMessage(e.target.value);
    emitTyping(e.target.value.length > 0);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (editingMessageId) {
      if (!editContent.trim()) return;
      editMessage(editingMessageId, editContent);
      setEditingMessageId(null);
      setEditContent('');
    } else {
      if (!newMessage.trim()) return;
      sendMessage(newMessage);
      setNewMessage('');
      emitTyping(false);
      setShowEmojiPicker(false);
    }
    inputRef.current?.focus();
  };

  const onEmojiClick = (emojiObject) => {
    if (editingMessageId) {
      setEditContent(prev => prev + emojiObject.emoji);
    } else {
      setNewMessage(prev => prev + emojiObject.emoji);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const { data } = await axios.post(`${API_URL}/api/chat/upload`, formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        }
      });
      
      const markdownLink = data.type.startsWith('image/') 
        ? `![${data.name}](${data.url})` 
        : `[${data.name}](${data.url})`;
        
      if (editingMessageId) {
        setEditContent(prev => prev + ' ' + markdownLink);
      } else {
        setNewMessage(prev => prev + ' ' + markdownLink);
      }
    } catch (err) {
      console.error(err);
      alert('File upload failed');
    }
  };

  const startEditing = (msg) => {
    setEditingMessageId(msg.id);
    setEditContent(msg.content);
    inputRef.current?.focus();
  };

  const cancelEditing = () => {
    setEditingMessageId(null);
    setEditContent('');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/auth';
  };

  const handleCreateRoom = () => {
    const name = prompt('Enter public room name:');
    if (name) createRoom(name, false);
    setShowCreateMenu(false);
  };

  const handleCreateDM = (targetUserId) => {
    createDM(targetUserId);
    setShowCreateMenu(false);
    setShowUserList(false);
  };

  const handleRenameRoom = () => {
    const newName = prompt('Enter new room name:', currentRoom.name);
    if (newName && newName !== currentRoom.name) {
      renameRoom(currentRoom.id, newName);
    }
    setShowRoomSettings(false);
  };

  const handleDeleteRoom = () => {
    const confirm = window.confirm(`Are you sure you want to delete ${getRoomName(currentRoom)}? This action cannot be undone.`);
    if (confirm) {
      deleteRoom(currentRoom.id);
    }
    setShowRoomSettings(false);
  };

  // Derived state
  const publicRooms = rooms.filter(r => !r.isPrivate);
  const privateRooms = rooms.filter(r => r.isPrivate);
  const roomTypingUsers = currentRoom ? (typingUsers[currentRoom.id] || []) : [];

  // Get DM display name
  const getRoomName = (room) => {
    if (!room.isPrivate) return room.name;
    const otherUser = room.Users?.find(u => u.id !== user.id);
    return otherUser ? otherUser.username : 'Unknown User';
  };

  // Format date helper
  const formatTime = (dateStr) => format(new Date(dateStr), 'HH:mm');
  const formatDate = (dateStr) => format(new Date(dateStr), 'MMM d, yyyy');

  const getGroupedReactions = (reactions) => {
    if (!reactions) return [];
    const grouped = {};
    reactions.forEach(r => {
      if (!grouped[r.emoji]) grouped[r.emoji] = { emoji: r.emoji, count: 0, users: [], hasReacted: false };
      grouped[r.emoji].count += 1;
      grouped[r.emoji].users.push(r.User?.username);
      if (r.UserId === user?.id) grouped[r.emoji].hasReacted = true;
    });
    return Object.values(grouped);
  };

  return (
    <div className="flex h-screen bg-dark-900 text-white overflow-hidden font-sans">
      {/* Sidebar Navigation */}
      <div className="w-72 bg-dark-800 border-r border-white/5 flex flex-col flex-shrink-0 z-20">
        {/* Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-white/5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary-500/20 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-primary-400" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary-400 to-purple-400">
              Nexus
            </h1>
          </div>
          <div className="relative">
            <button 
              onClick={() => setShowCreateMenu(!showCreateMenu)}
              className="p-1.5 rounded-md hover:bg-white/10 transition-colors"
            >
              <Plus className="w-5 h-5 text-white/70" />
            </button>
            
            <AnimatePresence>
              {showCreateMenu && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-0 top-full mt-2 w-48 bg-dark-700 rounded-xl shadow-xl border border-white/10 overflow-hidden z-50"
                >
                  <button onClick={handleCreateRoom} className="w-full text-left px-4 py-3 hover:bg-white/5 text-sm flex items-center gap-2 transition-colors">
                    <Hash className="w-4 h-4 text-white/50" />
                    Create Channel
                  </button>
                  <button onClick={() => { setShowUserList(true); setShowCreateMenu(false); }} className="w-full text-left px-4 py-3 hover:bg-white/5 text-sm flex items-center gap-2 transition-colors border-t border-white/5">
                    <UserIcon className="w-4 h-4 text-white/50" />
                    New Direct Message
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Global Search */}
        <div className="p-4 border-b border-white/5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input 
              type="text" 
              placeholder="Search rooms & users..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-dark-900 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-primary-500/50 focus:ring-1 focus:ring-primary-500/50 transition-all placeholder-white/30"
            />
          </div>
        </div>

        {/* Channels List */}
        <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
          {/* Public Channels */}
          <div className="px-3 mb-6">
            <h3 className="px-3 text-xs font-semibold text-white/40 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Public Channels</span>
              <span className="bg-white/10 px-1.5 py-0.5 rounded text-[10px]">{publicRooms.length}</span>
            </h3>
            <div className="space-y-0.5">
              {publicRooms.filter(r => r.name.toLowerCase().includes(searchQuery.toLowerCase())).map(room => (
                <button
                  key={room.id}
                  onClick={() => joinRoom(room)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 group ${
                    currentRoom?.id === room.id 
                      ? 'bg-primary-500/15 text-primary-400 font-medium' 
                      : 'text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Hash className={`w-4 h-4 ${currentRoom?.id === room.id ? 'text-primary-400' : 'text-white/40 group-hover:text-white/70'}`} />
                  <span className="truncate flex-1 text-left">{room.name}</span>
                  {room.unread > 0 && (
                    <span className="bg-primary-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{room.unread}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Direct Messages */}
          <div className="px-3">
            <h3 className="px-3 text-xs font-semibold text-white/40 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Direct Messages</span>
              <span className="bg-white/10 px-1.5 py-0.5 rounded text-[10px]">{privateRooms.length}</span>
            </h3>
            <div className="space-y-0.5">
              {privateRooms.filter(r => getRoomName(r).toLowerCase().includes(searchQuery.toLowerCase())).map(room => {
                const isOnline = room.Users?.some(u => u.id !== user.id && u.isOnline);
                return (
                  <button
                    key={room.id}
                    onClick={() => joinRoom(room)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 group ${
                      currentRoom?.id === room.id 
                        ? 'bg-primary-500/15 text-primary-400 font-medium' 
                        : 'text-white/60 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <div className="relative">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-[10px] font-bold text-white shadow-sm">
                        {getRoomName(room).charAt(0).toUpperCase()}
                      </div>
                      <div className={`absolute bottom-0 right-0 w-2 h-2 rounded-full border border-dark-800 ${isOnline ? 'bg-green-500' : 'bg-gray-500'}`} />
                    </div>
                    <span className="truncate flex-1 text-left">{getRoomName(room)}</span>
                    {room.unread > 0 && (
                      <span className="bg-primary-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{room.unread}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* User Search Results */}
          {searchQuery && (
            <div className="px-3 mt-6">
              <h3 className="px-3 text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">Users</h3>
              <div className="space-y-0.5">
                {users.filter(u => u.username.toLowerCase().includes(searchQuery.toLowerCase())).map(u => (
                  <button
                    key={u.id}
                    onClick={() => {
                      handleCreateDM(u.id);
                      setSearchQuery('');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 group text-white/60 hover:bg-white/5 hover:text-white"
                  >
                    <div className="relative">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-gray-600 to-gray-500 flex items-center justify-center text-[10px] font-bold text-white shadow-sm">
                        {u.username.charAt(0).toUpperCase()}
                      </div>
                      <div className={`absolute bottom-0 right-0 w-2 h-2 rounded-full border border-dark-800 ${u.isOnline ? 'bg-green-500' : 'bg-gray-500'}`} />
                    </div>
                    <span className="truncate flex-1 text-left">{u.username}</span>
                  </button>
                ))}
                {users.filter(u => u.username.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                  <div className="px-3 py-2 text-xs text-white/40">No users found</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Current User Profile */}
        <div className="p-4 bg-dark-900 border-t border-white/5 flex items-center justify-between shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.5)] z-10">
          <div className="flex items-center gap-3 truncate cursor-pointer hover:bg-white/5 p-1.5 -ml-1.5 rounded-lg transition-colors flex-1">
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-primary-500 to-cyan-500 flex items-center justify-center text-sm font-bold shadow-md">
                {user?.username.charAt(0).toUpperCase()}
              </div>
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-dark-900 bg-green-500" />
            </div>
            <div className="truncate flex-1 min-w-0">
              <div className="text-sm font-semibold truncate text-white/90">{user?.username}</div>
              <div className="text-[11px] text-white/40 truncate flex items-center gap-1">
                # {user?.id.split('-')[0]}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button className="p-2 text-white/40 hover:text-white hover:bg-white/10 rounded-md transition-all">
              <Settings className="w-4 h-4" />
            </button>
            <button onClick={handleLogout} className="p-2 text-white/40 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-all">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-dark-900 relative">
        {currentRoom ? (
          <>
            {/* Chat Header */}
            <div className="h-16 flex items-center justify-between px-6 border-b border-white/5 bg-dark-900/80 backdrop-blur-md z-10 flex-shrink-0 shadow-sm">
              <div className="flex items-center gap-3">
                {!currentRoom.isPrivate ? (
                  <Hash className="w-6 h-6 text-white/40" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center font-bold text-white shadow-sm">
                    {getRoomName(currentRoom).charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-bold text-white/90">{getRoomName(currentRoom)}</h2>
                  {currentRoom.isPrivate && (
                    <span className="text-xs text-white/40">Direct Message</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setShowUserList(!showUserList)} 
                  className={`p-2 rounded-lg transition-colors ${showUserList ? 'bg-primary-500/20 text-primary-400' : 'text-white/40 hover:bg-white/10 hover:text-white'}`}
                >
                  <UserIcon className="w-5 h-5" />
                </button>
                <div className="relative">
                  <button onClick={() => setShowRoomSettings(!showRoomSettings)} className="p-2 text-white/40 hover:bg-white/10 hover:text-white rounded-lg transition-colors">
                    <MoreVertical className="w-5 h-5" />
                  </button>
                  <AnimatePresence>
                    {showRoomSettings && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="absolute right-0 top-full mt-2 w-48 bg-dark-700 rounded-xl shadow-xl border border-white/10 overflow-hidden z-50"
                      >
                        <button onClick={handleRenameRoom} className="w-full text-left px-4 py-3 hover:bg-white/5 text-sm flex items-center gap-2 transition-colors">
                          <Settings className="w-4 h-4 text-white/50" />
                          Rename Channel
                        </button>
                        <button onClick={handleDeleteRoom} className="w-full text-left px-4 py-3 hover:bg-red-500/10 text-red-400 text-sm flex items-center gap-2 transition-colors border-t border-white/5">
                          <LogOut className="w-4 h-4 text-red-400/50" />
                          Delete Channel
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-6 py-6 scroll-smooth custom-scrollbar relative flex flex-col gap-1">
              
              {messages.length === 0 ? (
                <div className="m-auto flex flex-col items-center justify-center text-center max-w-md">
                  <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
                    {currentRoom.isPrivate ? <UserIcon className="w-10 h-10 text-white/20" /> : <Hash className="w-10 h-10 text-white/20" />}
                  </div>
                  <h3 className="text-2xl font-bold mb-2">Welcome to {currentRoom.isPrivate ? '' : '#'}{getRoomName(currentRoom)}!</h3>
                  <p className="text-white/40 text-sm">This is the beginning of your legendary conversation. Send a message to say hello.</p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isMe = msg.UserId === user?.id;
                  const showHeader = idx === 0 || 
                                     messages[idx - 1].UserId !== msg.UserId || 
                                     new Date(msg.createdAt) - new Date(messages[idx - 1].createdAt) > 5 * 60 * 1000;
                  
                  const showDateSeparator = idx === 0 || formatDate(msg.createdAt) !== formatDate(messages[idx - 1].createdAt);

                  return (
                    <React.Fragment key={msg.id}>
                      {showDateSeparator && (
                        <div className="flex items-center my-6">
                          <div className="flex-1 h-px bg-white/5"></div>
                          <span className="px-4 text-xs font-semibold text-white/30 uppercase tracking-wider">{formatDate(msg.createdAt)}</span>
                          <div className="flex-1 h-px bg-white/5"></div>
                        </div>
                      )}
                      
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex gap-3 ${showHeader ? 'mt-5' : 'mt-1'} ${isMe ? 'flex-row-reverse' : 'flex-row'} hover:bg-white/[0.02] -mx-4 px-4 py-1 rounded-md transition-colors group`}
                      >
                        {/* Avatar Column */}
                        <div className="w-10 flex-shrink-0 flex justify-center">
                          {showHeader ? (
                            <button 
                              onClick={() => !isMe && handleCreateDM(msg.User?.id)}
                              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-sm transition-transform ${isMe ? 'bg-gradient-to-tr from-primary-500 to-cyan-500 cursor-default' : 'bg-gradient-to-tr from-purple-500 to-pink-500 cursor-pointer hover:scale-105'}`}
                              title={!isMe ? `Direct Message ${msg.User?.username}` : ''}
                            >
                              {msg.User?.username.charAt(0).toUpperCase() || 'U'}
                            </button>
                          ) : (
                            <div className={`text-[10px] text-white/0 group-hover:text-white/20 pt-1 w-full ${isMe ? 'text-left' : 'text-right'}`}>
                              {formatTime(msg.createdAt)}
                            </div>
                          )}
                        </div>

                        {/* Message Content Column */}
                        <div className={`flex flex-col flex-1 min-w-0 pb-1 relative ${isMe ? 'items-end' : 'items-start'} group-hover:${isMe ? 'pl-24' : 'pr-24'}`}>
                          {showHeader && (
                            <div className={`flex items-baseline gap-2 mb-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                              <button 
                                onClick={() => !isMe && handleCreateDM(msg.User?.id)}
                                className={`text-[14px] font-semibold ${isMe ? 'text-primary-300 cursor-default' : 'text-purple-300 cursor-pointer hover:underline'}`}
                                title={!isMe ? `Direct Message ${msg.User?.username}` : ''}
                              >
                                {msg.User?.username || 'Unknown'}
                              </button>
                              <span className={`text-[11px] text-white/30 font-medium flex items-center gap-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                                {formatTime(msg.createdAt)}
                                {msg.isEdited && <span className="text-[9px] bg-white/10 px-1 rounded">Edited</span>}
                              </span>
                            </div>
                          )}
                          <div className={`relative max-w-[85%] px-4 py-2 ${isMe ? 'bg-primary-500 text-white rounded-2xl rounded-tr-sm' : 'bg-dark-800 text-white/90 border border-white/5 rounded-2xl rounded-tl-sm'}`}>
                            <div className={`text-[15px] leading-relaxed prose prose-invert max-w-none prose-p:my-0 prose-pre:bg-dark-900 prose-pre:border prose-pre:border-white/10 ${isMe ? 'prose-code:text-cyan-200' : 'prose-code:text-primary-300'} ${editingMessageId === msg.id ? 'opacity-50' : ''}`}>
                              <ReactMarkdown>{msg.content}</ReactMarkdown>
                            </div>
                            
                            {/* Read Receipts for Sender inside/below bubble */}
                            {isMe && currentRoom.isPrivate && (
                              <div className="absolute -bottom-4 right-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="text-[10px] text-white/40 whitespace-nowrap">
                                  {msg.isRead ? '✓✓ Read' : '✓ Delivered'}
                                </span>
                              </div>
                            )}
                          </div>
                          
                          {/* Reactions */}
                          {(msg.Reactions && msg.Reactions.length > 0) && (
                            <div className={`flex flex-wrap gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                              {getGroupedReactions(msg.Reactions).map(r => (
                                <button 
                                  key={r.emoji} 
                                  onClick={() => addReaction(msg.id, r.emoji)}
                                  title={r.users.join(', ')}
                                  className={`text-xs px-1.5 py-0.5 rounded-full flex items-center gap-1 border transition-colors ${r.hasReacted ? 'bg-primary-500/20 border-primary-500/50 text-primary-300' : 'bg-dark-800 border-white/10 text-white/70 hover:bg-white/10'}`}
                                >
                                  <span>{r.emoji}</span>
                                  <span className="text-[10px]">{r.count}</span>
                                </button>
                              ))}
                            </div>
                          )}
                          
                          {/* Message Actions */}
                          <div className={`absolute top-1/2 -translate-y-1/2 ${isMe ? 'left-2' : 'right-2'} opacity-0 group-hover:opacity-100 transition-opacity bg-dark-800 border border-white/10 rounded-md shadow-sm flex items-center overflow-hidden z-10`}>
                            <button onClick={() => addReaction(msg.id, '👍')} className="p-1.5 text-white/40 hover:text-yellow-400 hover:bg-white/10 transition-colors" title="Thumbs Up">👍</button>
                            <button onClick={() => addReaction(msg.id, '❤️')} className="p-1.5 text-white/40 hover:text-red-400 hover:bg-white/10 transition-colors" title="Heart">❤️</button>
                            <button onClick={() => addReaction(msg.id, '😂')} className="p-1.5 text-white/40 hover:text-yellow-400 hover:bg-white/10 transition-colors" title="Laugh">😂</button>
                            {isMe && (
                              <>
                                <div className="w-px h-4 bg-white/10"></div>
                                <button onClick={() => startEditing(msg)} className="p-1.5 text-white/40 hover:text-white hover:bg-white/10 transition-colors" title="Edit">
                                  <span className="text-xs">✎</span>
                                </button>
                                <button onClick={() => deleteMessage(msg.id)} className="p-1.5 text-white/40 hover:text-red-400 hover:bg-red-400/10 transition-colors" title="Delete">
                                  <span className="text-xs">✖</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    </React.Fragment>
                  );
                })
              )}
              
              {roomTypingUsers.length > 0 && (
                <div className="flex items-center gap-3 mt-4 text-white/40 text-sm ml-14">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                    <span className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                  </div>
                  <span>
                    {roomTypingUsers.map(id => users.find(u => u.id === id)?.username).filter(Boolean).join(', ')} is typing...
                  </span>
                </div>
              )}
              <div ref={messagesEndRef} className="h-4" />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-dark-900 border-t border-white/5 flex-shrink-0 z-10">
              <form onSubmit={handleSendMessage} className="relative">
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2 text-white/40 hover:text-white hover:bg-white/10 rounded-lg transition-colors" title="Attach file">
                    <Paperclip className="w-5 h-5" />
                  </button>
                </div>
                
                <input
                  ref={inputRef}
                  type="text"
                  value={editingMessageId ? editContent : newMessage}
                  onChange={editingMessageId ? (e) => setEditContent(e.target.value) : handleMessageChange}
                  placeholder={editingMessageId ? "Edit your message..." : `Message ${currentRoom.isPrivate ? '' : '#'}${getRoomName(currentRoom)}`}
                  className={`w-full bg-dark-800 border ${editingMessageId ? 'border-primary-500/50' : 'border-white/10'} rounded-xl pl-14 pr-40 py-4 focus:outline-none focus:ring-2 focus:ring-primary-500/50 text-[15px] text-white placeholder-white/40 shadow-sm transition-all`}
                />
                
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
                  {editingMessageId && (
                    <button type="button" onClick={cancelEditing} className="p-2 text-white/40 hover:text-red-400 hover:bg-white/10 rounded-lg transition-colors text-xs font-bold mr-1">
                      CANCEL
                    </button>
                  )}
                  <div className="relative">
                    <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2 text-white/40 hover:text-yellow-400 hover:bg-white/10 rounded-lg transition-colors hidden sm:block">
                      <Smile className="w-5 h-5" />
                    </button>
                    {showEmojiPicker && (
                      <div className="absolute bottom-full right-0 mb-2">
                        <EmojiPicker onEmojiClick={onEmojiClick} theme="dark" />
                      </div>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={editingMessageId ? !editContent.trim() : !newMessage.trim()}
                    className="ml-1 p-2.5 rounded-lg bg-primary-500 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-600 transition-all shadow-md active:scale-95 flex items-center gap-2 font-medium"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline text-sm pr-1">{editingMessageId ? 'Save' : 'Send'}</span>
                  </button>
                </div>
              </form>
              <div className="text-center mt-2">
                <span className="text-[10px] text-white/30 font-medium">
                  <b className="font-bold">Markdown</b> is supported.
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-white/40 bg-dark-900 relative">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary-500/10 rounded-full blur-[100px] pointer-events-none" />
            <div className="w-24 h-24 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center mb-6 shadow-2xl relative z-10">
              <MessageSquare className="w-12 h-12 text-primary-500/80" />
            </div>
            <h2 className="text-2xl font-bold text-white/80 mb-2 relative z-10">Welcome back to Nexus</h2>
            <p className="text-sm text-white/50 max-w-sm text-center relative z-10">
              Select a channel from the sidebar or start a new direct message to begin communicating.
            </p>
          </div>
        )}
      </div>

      {/* Right Sidebar - Users List */}
      <AnimatePresence>
        {showUserList && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="bg-dark-800 border-l border-white/5 flex flex-col flex-shrink-0 z-20 overflow-hidden"
          >
            <div className="h-16 flex items-center justify-between px-6 border-b border-white/5 flex-shrink-0 w-[280px]">
              <h3 className="font-semibold text-white/90">Directory</h3>
              <button onClick={() => setShowUserList(false)} className="p-1 text-white/40 hover:text-white rounded-md transition-colors">
                <Plus className="w-5 h-5 rotate-45" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 w-[280px] custom-scrollbar">
              <div className="mb-6">
                <div className="relative mb-4">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                  <input 
                    type="text" 
                    placeholder="Search members..." 
                    value={memberSearchQuery}
                    onChange={e => setMemberSearchQuery(e.target.value)}
                    className="w-full bg-dark-900 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-primary-500/50 transition-all placeholder-white/30"
                  />
                </div>
                
                <h4 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">All Members - {users.length}</h4>
                <div className="space-y-1">
                  {users.filter(u => u.username.toLowerCase().includes(memberSearchQuery.toLowerCase())).map(u => (
                    <div key={u.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 transition-colors group cursor-pointer" onClick={() => handleCreateDM(u.id)}>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-gray-600 to-gray-500 flex items-center justify-center font-bold text-sm text-white shadow-sm">
                            {u.username.charAt(0).toUpperCase()}
                          </div>
                          <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-dark-800 ${u.isOnline ? 'bg-green-500' : 'bg-gray-500'}`} />
                        </div>
                        <div className="truncate">
                          <div className="text-sm font-medium text-white/90 truncate">{u.username}</div>
                          <div className="text-[10px] text-white/40 truncate">{u.isOnline ? 'Online' : 'Offline'}</div>
                        </div>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                        {currentRoom && !currentRoom.isPrivate && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); addMember(currentRoom.id, u.id); }} 
                            className="p-1.5 bg-green-500/20 text-green-400 rounded-md transition-all hover:bg-green-500 hover:text-white shrink-0"
                            title="Add to Channel"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button className="p-1.5 bg-primary-500/20 text-primary-400 rounded-md transition-all hover:bg-primary-500 hover:text-white shrink-0" title="Direct Message">
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

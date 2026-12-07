'use client';

import React, { useState, useEffect } from 'react';
import {
  Home, Search, PlusSquare, Heart, MessageCircle, Send,
  Bookmark, User, MoreHorizontal, X, CheckCircle2, Compass, Loader2,
  Grid3X3, Bell, LogOut, Settings, ChevronRight, Lock, UserRound,
  Moon, CircleHelp
} from 'lucide-react';

const INITIAL_STORIES = [
  { id: 1, username: 'riya.sharma', avatar: 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150', image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800' },
  { id: 2, username: 'alex.codes', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800' },
  { id: 3, username: 'maya_travels', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', image: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800' },
  { id: 4, username: 'design.daily', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', image: 'https://images.unsplash.com/photo-1558655146-d09347e92766?w=800' },
];

export default function InstagramApp() {
  const [activeTab, setActiveTab] = useState('home');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeStory, setActiveStory] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [commentInputs, setCommentInputs] = useState({});
  const [heartAnimationId, setHeartAnimationId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  const [chatSearch, setChatSearch] = useState('');
  const [contacts, setContacts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authChecked, setAuthChecked] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authError, setAuthError] = useState('');
  const [settings, setSettings] = useState({
    privateAccount: false,
    activityStatus: true,
    storyReplies: true,
    postNotifications: true,
    messageNotifications: true,
    darkMode: false,
  });
  const [chatMessages, setChatMessages] = useState({});

  const [newCaption, setNewCaption] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newImageUrl, setNewImageUrl] = useState(
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800'
  );

  const refreshPosts = async ({ initial = false } = {}) => {
    if (refreshing) return;
    setRefreshing(true);
    setErrorMsg('');

    try {
      const res = await fetch(`/api/posts?limit=30&offset=0&refresh=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load posts');
      setPosts((current) => {
        const refreshedIds = new Set(data.map((post) => post.id));
        return [...data, ...current.filter((post) => !refreshedIds.has(post.id))];
      });
      setHasMorePosts(data.length === 30);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setRefreshing(false);
      if (initial) setLoading(false);
    }
  };

  const loadMorePosts = async () => {
    if (loadingMore || !hasMorePosts) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/posts?limit=30&offset=${posts.length}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load more posts');
      setPosts((current) => {
        const existingIds = new Set(current.map((post) => post.id));
        return [...current, ...data.filter((post) => !existingIds.has(post.id))];
      });
      setHasMorePosts(data.length === 30);
    } catch (error) {
      setErrorMsg(error.message);
    } finally {
      setLoadingMore(false);
    }
  };

  // Fetch posts from Neon PostgreSQL API
  useEffect(() => {
    refreshPosts({ initial: true });
    const refreshInterval = window.setInterval(() => {
      refreshPosts();
    }, 30000);

    return () => window.clearInterval(refreshInterval);
  }, []);

  useEffect(() => {
    async function restoreSession() {
      try {
        const res = await fetch('/api/auth', { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && data.user) setCurrentUser(data.user);

        const savedSettings = JSON.parse(localStorage.getItem('instagram_demo_settings') || 'null');
        if (savedSettings) setSettings((current) => ({ ...current, ...savedSettings }));
      } finally {
        setAuthChecked(true);
      }
    }
    restoreSession();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('instagram-dark', settings.darkMode);
  }, [settings.darkMode]);

  useEffect(() => {
    if (!selectedChat || !currentUser) return;
    let active = true;
    const loadMessages = async () => {
      try {
        const res = await fetch(`/api/messages?with=${encodeURIComponent(selectedChat)}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Unable to load messages');
        if (active) setChatMessages((current) => ({ ...current, [selectedChat]: data }));
      } catch (error) {
        if (active) setErrorMsg(error.message);
      }
    };
    loadMessages();
    const interval = window.setInterval(loadMessages, 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [selectedChat, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    fetch('/api/users', { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Unable to load users');
        setContacts(data);
      })
      .catch((error) => setErrorMsg(error.message));
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) refreshPosts();
  }, [currentUser]);

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setAuthError('');

    const username = authUsername.trim().replace(/^@/, '').toLowerCase();
    const password = authPassword;
    if (!username || !password) {
      setAuthError('Please enter your username and password.');
      return;
    }

    const fullName = authFullName.trim();
    if (authMode === 'signup' && !fullName) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (authMode === 'signup' && password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: authMode,
          username,
          password,
          fullName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');
      setCurrentUser(data.user);
      setAuthPassword('');
      setAuthFullName('');
    } catch (error) {
      setAuthError(error.message);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    }).catch(() => {});
    setCurrentUser(null);
    setAuthUsername('');
    setAuthPassword('');
    setAuthFullName('');
    setAuthError('');
    setAuthMode('login');
  };

  const updateSetting = (key) => {
    setSettings((current) => {
      const updated = { ...current, [key]: !current[key] };
      localStorage.setItem('instagram_demo_settings', JSON.stringify(updated));
      return updated;
    });
  };

  const toggleLike = async (id, forceLike = false) => {
    const currentPost = posts.find((post) => post.id === id);
    // Optimistic UI update
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== id) return post;
        const nextLiked = forceLike ? true : !post.liked;
        const delta = nextLiked === post.liked ? 0 : nextLiked ? 1 : -1;
        return { ...post, liked: nextLiked, likes: post.likes + delta };
      })
    );

    try {
      const res = await fetch(`/api/posts/${id}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          forceLike,
          currentLiked: currentPost?.liked,
          currentLikes: currentPost?.likes,
        }),
      });
      const updated = await res.json();
      if (!res.ok) throw new Error(updated.error || 'Unable to update like');
      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, liked: updated.liked, likes: updated.likes } : p))
      );
    } catch (err) {
      console.error('Like failed:', err);
      setErrorMsg(err.message);
      if (currentPost) {
        setPosts((prev) => prev.map((post) => (
          post.id === id ? { ...post, liked: currentPost.liked, likes: currentPost.likes } : post
        )));
      }
    }
  };

  const handleDoubleTap = (id) => {
    toggleLike(id, true);
    setHeartAnimationId(id);
    setTimeout(() => setHeartAnimationId(null), 700);
  };

  const toggleSave = async (id) => {
    const currentPost = posts.find((post) => post.id === id);
    setPosts((prev) =>
      prev.map((post) => (post.id === id ? { ...post, saved: !post.saved } : post))
    );

    try {
      const res = await fetch(`/api/posts/${id}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentSaved: currentPost?.saved }),
      });
      const updated = await res.json();
      if (!res.ok) throw new Error(updated.error || 'Unable to update saved post');
      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, saved: updated.saved } : p))
      );
    } catch (err) {
      console.error('Save failed:', err);
      setErrorMsg(err.message);
      setPosts((prev) => prev.map((post) => (
        post.id === id ? { ...post, saved: Boolean(currentPost?.saved) } : post
      )));
    }
  };

  const handleAddComment = async (e, postId) => {
    e.preventDefault();
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;

    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));

    try {
      const res = await fetch(`/api/posts/${postId}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const createdComment = await res.json();
      if (!res.ok) throw new Error(createdComment.error || 'Unable to add comment');
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? { ...post, comments: [...post.comments, createdComment] }
            : post
        )
      );
    } catch (err) {
      console.error('Comment failed:', err);
      setErrorMsg(err.message);
      setCommentInputs((prev) => ({ ...prev, [postId]: text }));
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newImageUrl.trim() || submitting) return;
    setSubmitting(true);

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_url: newImageUrl,
          caption: newCaption,
          location: newLocation,
        }),
      });
      const created = await res.json();
      if (!res.ok) throw new Error(created.error || 'Failed to create post');

      setPosts([created, ...posts]);
      setNewCaption('');
      setNewLocation('');
      setIsCreateOpen(false);
      setActiveTab('home');
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <Loader2 className="h-8 w-8 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
        <div className="w-full max-w-sm space-y-4">
          <div className="rounded-xl border border-neutral-200 bg-white px-8 py-10">
            <h1 className="instagram-wordmark mb-8 text-center text-[42px] leading-none">Instagram</h1>
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === 'signup' && (
                <input
                  value={authFullName}
                  onChange={(event) => setAuthFullName(event.target.value)}
                  placeholder="Full Name"
                  autoComplete="name"
                  className="w-full rounded border border-neutral-300 bg-neutral-50 px-3 py-3 text-sm outline-none"
                />
              )}
              <input
                value={authUsername}
                onChange={(event) => setAuthUsername(event.target.value)}
                placeholder="Username"
                autoComplete="username"
                className="w-full rounded border border-neutral-300 bg-neutral-50 px-3 py-3 text-sm outline-none"
              />
              <input
                type="password"
                value={authPassword}
                onChange={(event) => setAuthPassword(event.target.value)}
                placeholder="Password"
                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                className="w-full rounded border border-neutral-300 bg-neutral-50 px-3 py-3 text-sm outline-none"
              />
              {authError && (
                <p className="text-center text-sm text-red-500">{authError}</p>
              )}
              <button
                type="submit"
                className="w-full rounded-lg bg-sky-500 py-2.5 text-sm font-semibold text-white"
              >
                {authMode === 'login' ? 'Log in' : 'Sign up'}
              </button>
            </form>
            {authMode === 'login' && (
              <div className="mt-5 text-center">
                <p className="text-xs text-neutral-500">
                  Demo: <strong>riya.sharma</strong> / <strong>instagram</strong>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAuthUsername('riya.sharma');
                    setAuthPassword('instagram');
                    setAuthError('');
                  }}
                  className="mt-2 text-xs font-semibold text-sky-600"
                >
                  Fill demo login
                </button>
              </div>
            )}
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white px-6 py-5 text-center text-sm">
            {authMode === 'login' ? "Don't have an account?" : 'Have an account?'}
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'signup' : 'login');
                setAuthError('');
              }}
              className="ml-1 font-semibold text-sky-500"
            >
              {authMode === 'login' ? 'Sign up' : 'Log in'}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-neutral-200 bg-white p-6 fixed h-full justify-between">
        <div>
          <div className="mb-8 flex items-center justify-between px-2">
            <h1 className="instagram-wordmark text-[29px] leading-none">Instagram</h1>
          </div>
          <nav className="space-y-2">
            {[
              { id: 'home', label: 'Home', icon: Home },
              { id: 'search', label: 'Search', icon: Search },
              { id: 'chat', label: 'Messages', icon: Send },
              { id: 'explore', label: 'Explore', icon: Compass },
              { id: 'saved', label: 'Saved', icon: Bookmark },
              { id: 'notifications', label: 'Notifications', icon: Bell },
              { id: 'profile', label: 'Profile', icon: User },
              { id: 'settings', label: 'Settings', icon: Settings },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center gap-4 px-3 py-3 rounded-xl text-base transition ${
                  activeTab === id ? 'font-bold bg-neutral-100' : 'hover:bg-neutral-50'
                }`}
              >
                <Icon className="w-6 h-6" />
                <span>{label}</span>
              </button>
            ))}
            <button
              onClick={() => setIsCreateOpen(true)}
              className="w-full flex items-center gap-4 px-3 py-3 rounded-xl text-base hover:bg-neutral-50 transition"
            >
              <PlusSquare className="w-6 h-6" />
              <span>Create</span>
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3 px-2 py-2">
          <img
            src={currentUser.avatar}
            alt="avatar"
            className="w-9 h-9 rounded-full object-cover"
          />
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-semibold">{currentUser.username}</p>
            <p className="truncate text-neutral-500 text-xs">{currentUser.fullName}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
            className="rounded-full p-2 text-neutral-500 hover:bg-neutral-100"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-20 bg-white border-b border-neutral-200 px-4 py-3 flex items-center justify-between">
        <h1 className="instagram-wordmark text-[24px] leading-none">Instagram</h1>
        <div className="flex items-center gap-4">
          <button onClick={() => setIsCreateOpen(true)}>
            <PlusSquare className="w-6 h-6" />
          </button>
          <Heart className="w-6 h-6" />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 md:ml-64 pb-20 md:pb-10">
        <div className="max-w-xl mx-auto pt-4 px-0 sm:px-4">
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
              <strong>Database Error:</strong> {errorMsg}. Make sure <code>DATABASE_URL</code> is configured and <code>schema.sql</code> is executed in Neon.
            </div>
          )}

          {activeTab === 'home' && (
            <>
              {/* Stories Bar */}
              <div className="bg-white border border-neutral-200 sm:rounded-xl p-4 mb-6 flex gap-4 overflow-x-auto">
                {INITIAL_STORIES.map((story) => (
                  <button
                    key={story.id}
                    onClick={() => setActiveStory(story)}
                    className="flex flex-col items-center gap-1.5 shrink-0"
                  >
                    <div className="p-0.5 rounded-full bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600">
                      <div className="p-0.5 bg-white rounded-full">
                        <img
                          src={story.avatar}
                          alt={story.username}
                          className="w-14 h-14 rounded-full object-cover"
                        />
                      </div>
                    </div>
                    <span className="text-xs text-neutral-700 truncate w-16 text-center">
                      {story.username}
                    </span>
                  </button>
                ))}
              </div>

              {/* Loading State */}
              {loading ? (
                <div className="flex justify-center py-16">
                  <Loader2 className="w-8 h-8 animate-spin text-neutral-400" />
                </div>
              ) : (
                <div className="space-y-6">
                  {posts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-white border border-neutral-200 sm:rounded-xl overflow-hidden"
                    >
                      <div className="flex items-center justify-between p-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={post.avatar}
                            alt={post.username}
                            className="w-9 h-9 rounded-full object-cover"
                          />
                          <div>
                            <div className="flex items-center gap-1">
                              <span className="font-semibold text-sm">{post.username}</span>
                              <CheckCircle2 className="w-3.5 h-3.5 text-sky-500 fill-sky-500 stroke-white" />
                            </div>
                            <p className="text-xs text-neutral-500">{post.location}</p>
                          </div>
                        </div>
                        <MoreHorizontal className="w-5 h-5 text-neutral-500" />
                      </div>

                      <div
                        onDoubleClick={() => handleDoubleTap(post.id)}
                        className="relative bg-neutral-100 select-none cursor-pointer"
                      >
                        <img
                          src={post.image}
                          alt="post"
                          className="w-full max-h-[540px] object-cover"
                        />
                        {heartAnimationId === post.id && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/10">
                            <Heart className="w-24 h-24 text-white fill-white animate-ping" />
                          </div>
                        )}
                      </div>

                      <div className="p-3.5">
                        <div className="flex items-center justify-between mb-2.5">
                          <div className="flex items-center gap-4">
                            <button onClick={() => toggleLike(post.id)}>
                              <Heart
                                className={`w-6 h-6 transition ${
                                  post.liked ? 'fill-red-500 text-red-500 scale-110' : 'hover:text-neutral-500'
                                }`}
                              />
                            </button>
                            <MessageCircle className="w-6 h-6 hover:text-neutral-500" />
                            <Send className="w-6 h-6 hover:text-neutral-500" />
                          </div>
                          <button onClick={() => toggleSave(post.id)}>
                            <Bookmark
                              className={`w-6 h-6 ${
                                post.saved ? 'fill-neutral-900 text-neutral-900' : 'hover:text-neutral-500'
                              }`}
                            />
                          </button>
                        </div>

                        <p className="font-semibold text-sm mb-1">
                          {Number(post.likes).toLocaleString()} likes
                        </p>

                        <p className="text-sm mb-2">
                          <span className="font-semibold mr-2">{post.username}</span>
                          {post.caption}
                        </p>

                        {post.comments?.length > 0 && (
                          <div className="space-y-1 mb-2">
                            {post.comments.map((c) => (
                              <p key={c.id} className="text-sm">
                                <span className="font-semibold mr-2">{c.user}</span>
                                {c.text}
                              </p>
                            ))}
                          </div>
                        )}

                        <p className="text-[11px] text-neutral-400 uppercase mb-3">{post.time}</p>

                        <form
                          onSubmit={(e) => handleAddComment(e, post.id)}
                          className="border-t border-neutral-100 pt-2.5 flex items-center gap-2"
                        >
                          <input
                            type="text"
                            placeholder="Add a comment..."
                            value={commentInputs[post.id] || ''}
                            onChange={(e) =>
                              setCommentInputs({ ...commentInputs, [post.id]: e.target.value })
                            }
                            className="flex-1 text-sm outline-none bg-transparent"
                          />
                          <button
                            type="submit"
                            disabled={!(commentInputs[post.id] || '').trim()}
                            className="text-sm font-semibold text-sky-500 disabled:opacity-40"
                          >
                            Post
                          </button>
                        </form>
                      </div>
                    </article>
                  ))}
                  {hasMorePosts && (
                    <button
                      type="button"
                      onClick={loadMorePosts}
                      disabled={loadingMore}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white py-3 text-sm font-semibold text-sky-600 disabled:opacity-60"
                    >
                      {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                      {loadingMore ? 'Loading posts...' : 'Load more posts'}
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {activeTab === 'chat' && (
            <div className="px-4 sm:px-0">
              <h2 className="text-xl font-bold mb-4">Messages</h2>
              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white md:h-[620px]">
                <div className="grid md:grid-cols-[240px_1fr] md:min-h-[620px]">
                  <aside className="max-h-60 overflow-y-auto border-b border-neutral-200 p-3 md:max-h-full md:border-b-0 md:border-r">
                    <input
                      value={chatSearch}
                      onChange={(event) => setChatSearch(event.target.value)}
                      placeholder="Search people"
                      className="mb-2 w-full rounded-lg bg-neutral-100 px-3 py-2 text-sm outline-none"
                    />
                    {contacts
                      .filter((contact) =>
                        `${contact.username} ${contact.fullName}`.toLowerCase().includes(chatSearch.toLowerCase())
                      )
                      .map(({ username, avatar, fullName }) => {
                        const latestMessage = chatMessages[username]?.slice(-1)[0]?.text || fullName;
                        return (
                      <button
                        key={username}
                        onClick={() => setSelectedChat(username)}
                        className={`flex w-full items-center gap-3 rounded-lg p-2.5 text-left ${
                          selectedChat === username ? 'bg-neutral-100' : 'hover:bg-neutral-50'
                        }`}
                      >
                        <img src={avatar} alt="" className="h-11 w-11 rounded-full object-cover" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">{username}</p>
                          <p className="truncate text-xs text-neutral-500">{latestMessage}</p>
                        </div>
                      </button>
                        );
                      })}
                  </aside>

                  <section className="flex min-h-[400px] flex-col md:min-h-0">
                    {selectedChat ? (
                      <>
                        <div className="border-b border-neutral-200 px-4 py-3 font-semibold">
                          {selectedChat}
                        </div>
                        <div className="flex-1 space-y-3 overflow-y-auto p-4">
                          {(chatMessages[selectedChat] || []).map((message) => (
                            <div
                              key={message.id}
                              className={`flex ${message.mine ? 'justify-end' : 'justify-start'}`}
                            >
                              <p className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                                message.mine
                                  ? 'bg-sky-500 text-white'
                                  : 'bg-neutral-100 text-neutral-900'
                              }`}>
                                {message.text}
                              </p>
                            </div>
                          ))}
                        </div>
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const text = chatMessage.trim();
                            if (!text) return;
                            try {
                              const res = await fetch('/api/messages', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ to: selectedChat, text }),
                              });
                              const data = await res.json();
                              if (!res.ok) throw new Error(data.error || 'Unable to send message');
                              setChatMessages((prev) => ({
                                ...prev,
                                [selectedChat]: [...(prev[selectedChat] || []), data],
                              }));
                              setChatMessage('');
                            } catch (error) {
                              setErrorMsg(error.message);
                            }
                          }}
                          className="flex gap-2 border-t border-neutral-200 p-3"
                        >
                          <input
                            value={chatMessage}
                            onChange={(e) => setChatMessage(e.target.value)}
                            placeholder="Message..."
                            className="min-w-0 flex-1 rounded-full border border-neutral-300 px-4 py-2 text-sm outline-none"
                          />
                          <button
                            type="submit"
                            disabled={!chatMessage.trim()}
                            className="text-sm font-semibold text-sky-500 disabled:opacity-40"
                          >
                            Send
                          </button>
                        </form>
                      </>
                    ) : (
                      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                        <Send className="mb-3 h-12 w-12 text-neutral-300" />
                        <p className="font-semibold">Your Messages</p>
                        <p className="mt-1 text-sm text-neutral-500">Select a conversation to start chatting.</p>
                      </div>
                    )}
                  </section>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'search' && (
            <div className="px-4 sm:px-0">
              <h2 className="text-xl font-bold mb-4">Search</h2>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search people, locations or captions"
                className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm outline-none focus:border-neutral-400"
              />
              <div className="mt-5 space-y-2">
                {posts
                  .filter((post) =>
                    `${post.username} ${post.location} ${post.caption}`
                      .toLowerCase()
                      .includes(searchQuery.toLowerCase())
                  )
                  .map((post) => (
                    <button
                      key={post.id}
                      onClick={() => setActiveTab('explore')}
                      className="w-full flex items-center gap-3 rounded-xl bg-white p-3 text-left hover:bg-neutral-100"
                    >
                      <img src={post.avatar} alt="" className="h-11 w-11 rounded-full object-cover" />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm">{post.username}</p>
                        <p className="truncate text-xs text-neutral-500">{post.location}</p>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="px-4 sm:px-0">
              <h2 className="text-xl font-bold mb-4">Notifications</h2>
              <div className="space-y-2">
                {[
                  ['maya_travels', 'liked your photo.', '2m'],
                  ['alex.codes', 'started following you.', '18m'],
                  ['design.daily', 'mentioned you in a comment.', '1h'],
                ].map(([name, text, time]) => (
                  <div key={`${name}-${time}`} className="flex items-center gap-3 rounded-xl bg-white p-3">
                    <div className="h-11 w-11 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600" />
                    <p className="flex-1 text-sm"><strong>{name}</strong> {text}</p>
                    <span className="text-xs text-neutral-400">{time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="px-4 sm:px-0">
              <h2 className="text-xl font-bold mb-4">Settings</h2>
              <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                {[
                  { key: 'account', label: 'Account', detail: 'Password, personal details and verification', icon: UserRound },
                  { key: 'privacy', label: 'Privacy', detail: 'Account privacy, mentions and tags', icon: Lock },
                  { key: 'notifications', label: 'Notifications', detail: 'Posts, stories, messages and calls', icon: Bell },
                  { key: 'darkMode', label: 'Dark mode', detail: 'Reduce screen brightness', icon: Moon, toggle: true },
                  { key: 'help', label: 'Help', detail: 'Support, safety and reporting', icon: CircleHelp },
                ].map(({ key, label, detail, icon: Icon, toggle }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggle && updateSetting(key)}
                    className="flex w-full items-center gap-3 border-b border-neutral-100 px-4 py-4 text-left last:border-b-0 hover:bg-neutral-50"
                  >
                    <Icon className="h-5 w-5 text-neutral-700" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{label}</p>
                      <p className="mt-0.5 text-xs text-neutral-500">{detail}</p>
                    </div>
                    {toggle ? (
                      <span className={`relative h-6 w-11 rounded-full transition ${settings[key] ? 'bg-sky-500' : 'bg-neutral-300'}`}>
                        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${settings[key] ? 'left-[22px]' : 'left-0.5'}`} />
                      </span>
                    ) : (
                      <ChevronRight className="h-5 w-5 text-neutral-400" />
                    )}
                  </button>
                ))}
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-4 py-4 text-left text-red-500 hover:bg-neutral-50"
                >
                  <LogOut className="h-5 w-5" />
                  <span className="text-sm font-semibold">Log out</span>
                </button>
              </div>
            </div>
          )}

          {(activeTab === 'explore' || activeTab === 'saved') && (
            <div>
              <h2 className="text-lg font-bold mb-4 px-4 sm:px-0 capitalize">{activeTab}</h2>
              <div className="grid grid-cols-3 gap-1 sm:gap-3">
                {(activeTab === 'saved' ? posts.filter((p) => p.saved) : posts).map((post) => (
                  <div key={post.id} className="aspect-square bg-neutral-200 overflow-hidden">
                    <img src={post.image} alt="" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
              {activeTab === 'saved' && posts.filter((p) => p.saved).length === 0 && (
                <p className="text-center text-neutral-500 py-16 text-sm">
                  No saved posts yet. Bookmark a post from your feed!
                </p>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="bg-white border border-neutral-200 sm:rounded-xl p-6">
              <div className="flex items-center gap-6 mb-6">
                <img
                  src={currentUser.avatar}
                  alt="profile"
                  className="w-20 h-20 rounded-full object-cover"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold">{currentUser.username}</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      aria-label="Open settings"
                      title="Settings"
                      className="rounded-full p-1.5 text-neutral-700 hover:bg-neutral-100"
                    >
                      <Settings className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-neutral-600 mt-1">
                    {currentUser.fullName}
                  </p>
                  <div className="flex gap-5 mt-3 text-sm">
                    <span><strong>{posts.length}</strong> posts</span>
                    <span><strong>1,420</strong> followers</span>
                    <span><strong>310</strong> following</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-4 flex items-center gap-2 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-semibold"
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 border-t border-neutral-200 pt-4">
                {posts.map((p) => (
                  <img key={p.id} src={p.image} alt="" className="aspect-square object-cover" />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-neutral-200 flex justify-around py-3 z-20">
        <button onClick={() => setActiveTab('home')}><Home className="w-6 h-6" /></button>
        <button onClick={() => setActiveTab('explore')}><Search className="w-6 h-6" /></button>
        <button onClick={() => setIsCreateOpen(true)}><PlusSquare className="w-6 h-6" /></button>
        <button onClick={() => setActiveTab('chat')}><Send className="w-6 h-6" /></button>
        <button onClick={() => setActiveTab('saved')}><Bookmark className="w-6 h-6" /></button>
        <button onClick={() => setActiveTab('profile')}><User className="w-6 h-6" /></button>
      </nav>

      {/* Story Viewer Modal */}
      {activeStory && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <div className="relative max-w-sm w-full aspect-[9/16] rounded-2xl overflow-hidden bg-neutral-900">
            <img src={activeStory.image} alt="story" className="w-full h-full object-cover" />
            <div className="absolute top-0 inset-x-0 p-4 bg-gradient-to-b from-black/70 to-transparent flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <img src={activeStory.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                <span className="font-semibold text-sm">{activeStory.username}</span>
              </div>
              <button onClick={() => setActiveStory(null)}>
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Post Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePost}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base">Create new post</h3>
              <button type="button" onClick={() => setIsCreateOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1">Image URL</label>
              <input
                type="url"
                required
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1">Location</label>
              <input
                type="text"
                placeholder="e.g., Pune, India"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1">Caption</label>
              <textarea
                rows={3}
                placeholder="Write a caption..."
                value={newCaption}
                onChange={(e) => setNewCaption(e.target.value)}
                className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg text-sm transition"
            >
              {submitting ? 'Sharing to Neon DB...' : 'Share Post'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

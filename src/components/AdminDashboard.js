import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectTrigger, SelectValue, SelectItem } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { useToast } from '../hooks/use-toast';
import { adminAPI } from '../services/api';
import blogAPI from '../services/blogAPI';
import Navbar from './Navbar';
import { useApp } from '../contexts/AppContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { useNavigate } from 'react-router-dom';
import { safeConsole } from '../utils/console';

// Social media platform icons - MATCHING DATABASE ICONS
const PLATFORM_ICONS = {
  twitter: '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="#FFFFFF" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
  discord: '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="#5865F2" d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="#0088cc" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="#FF0000" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="#000000" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="url(#instagram-gradient)" d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z"/><defs><linearGradient id="instagram-gradient" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stopColor="#FFDC80"/><stop offset="25%" stopColor="#FCAF45"/><stop offset="50%" stopColor="#F77737"/><stop offset="75%" stopColor="#F56040"/><stop offset="100%" stopColor="#FD1D1D"/></linearGradient></defs></svg>'
};

const adminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [securityDialog, setSecurityDialog] = useState({ isOpen: false, type: null, id: null });
  const [securityCode, setSecurityCode] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);
  const [newTask, setNewTask] = useState({
    taskId: '',
    title: '',
    description: '',
    points: 0,
    taskType: 'social',
    platform: '',
    icon: '🎯',
    actionUrl: ''
  });
  const [pagination, setPagination] = useState({ current: 1, total: 1 });
  const { toast } = useToast();
  const [lookupUsername, setLookupUsername] = useState('');
  
  // Blog management state
  const [blogPosts, setBlogPosts] = useState([]);
  const [blogLoading, setBlogLoading] = useState(false);
  const [editingBlogPost, setEditingBlogPost] = useState(null);
  const [blogFormData, setBlogFormData] = useState({
    title: '',
    excerpt: '',
    content: '',
    readTime: '',
    category: '',
    author: '',
    image: '',
    imageFile: null,
    published: false
  });
  const [blogSecurityDialog, setBlogSecurityDialog] = useState({ isOpen: false, action: null });
  const [blogSecurityCode, setBlogSecurityCode] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [updatePoints, setUpdatePoints] = useState('');
  const [updatePasscode, setUpdatePasscode] = useState('');
  const [updateLoading, setUpdateLoading] = useState(false);
  const [securityStats, setSecurityStats] = useState(null);
  const [bannedIPs, setBannedIPs] = useState([]);
  const [newBanIP, setNewBanIP] = useState('');
  const [newBanReason, setNewBanReason] = useState('');
  const [banLoading, setBanLoading] = useState(false);
  const [unbanIP, setUnbanIP] = useState('');
  const [unbanLoading, setUnbanLoading] = useState(false);
  const [checkIP, setCheckIP] = useState('');
  const [checkResult, setCheckResult] = useState(null);
  const [checkLoading, setCheckLoading] = useState(false);
  const { user, connected } = useApp();
  const { connected: walletConnected } = useWallet();
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is authenticated and is admin
    if (!user || !user.isAdmin) {
      navigate('/');
      return;
    }
    loadadminData();
    loadBlogPosts();
  }, [user, navigate]);

  // Listen for wallet disconnection and redirect to registration
  useEffect(() => {
    if (!walletConnected && user) {
      // Wallet disconnected but user is still logged in
      // Redirect to registration page
      window.location.href = '/';
    }
  }, [walletConnected, user]);

  const loadadminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, tasksRes, securityStatsRes, bannedIPsRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers(1, 50),
        adminAPI.getTasks(),
        adminAPI.getSecurityStats(),
        adminAPI.getBannedIPs()
      ]);

      setStats(statsRes.data);
      setUsers(usersRes.data.users);
      setPagination(usersRes.data.pagination);
      setTasks(tasksRes.data.tasks);
      setSecurityStats(securityStatsRes.data.stats);
      setBannedIPs(bannedIPsRes.data.bannedIPs);
    } catch (error) {
      safeConsole.error('Load admin data error:', error);
      toast({
        title: "Failed to Load Data",
        description: error.response?.data?.error || "Please check your admin access",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const handleAddTask = async () => {
    if (!newTask.taskId || !newTask.title || !newTask.description) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // Open security dialog for task creation
    setSecurityDialog({ isOpen: true, type: 'create-task', id: null });
  };

  const createTask = async () => {
    try {
      await adminAPI.createTask({
        taskId: newTask.taskId,
        title: newTask.title,
        description: newTask.description,
        points: parseInt(newTask.points),
        taskType: newTask.taskType,
        platform: newTask.platform || null,
        icon: newTask.icon,
        actionUrl: newTask.actionUrl || null
      }, securityCode);

      setNewTask({
        taskId: '',
        title: '',
        description: '',
        points: 0,
        taskType: 'social',
        platform: '',
        icon: '🎯',
        actionUrl: ''
      });

      await loadadminData();

      toast({
        title: "Task Created",
        description: "New task has been added successfully",
      });
    } catch (error) {
      safeConsole.error('Add task error:', error);
      
      // Handle specific error cases
      if (error.response?.data?.adminRevoked) {
        toast({
          title: "admin Access Revoked",
          description: "Too many failed attempts. Your admin privileges have been revoked.",
          variant: "destructive",
        });
        
        // Redirect to home page after 3 seconds
        setTimeout(() => {
          window.location.href = '/';
        }, 3000);
        return;
      }
      
      if (error.response?.data?.attemptsLeft !== undefined) {
        setFailedAttempts(3 - error.response.data.attemptsLeft);
        toast({
          title: "Invalid Security Code",
          description: `Incorrect security code. ${error.response.data.attemptsLeft} attempts remaining.`,
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "Failed to Add Task",
        description: error.response?.data?.error || "An error occurred while adding the task",
        variant: "destructive",
      });
    }
  };

  const openSecurityDialog = (type, id) => {
    setSecurityDialog({ isOpen: true, type, id });
    setSecurityCode('');
  };

  const closeSecurityDialog = () => {
    setSecurityDialog({ isOpen: false, type: null, id: null });
    setSecurityCode('');
  };

  // Blog management functions
  const loadBlogPosts = async () => {
    setBlogLoading(true);
    try {
      const response = await blogAPI.getPosts();
      if (response.success) {
        setBlogPosts(response.data);
      }
    } catch (error) {
      console.error('Error loading blog posts:', error);
      toast({
        title: "Error",
        description: "Failed to load blog posts",
        variant: "destructive",
      });
    } finally {
      setBlogLoading(false);
    }
  };

  const openBlogSecurityDialog = (action) => {
    setBlogSecurityDialog({ isOpen: true, action });
    setBlogSecurityCode('');
  };

  const closeBlogSecurityDialog = () => {
    setBlogSecurityDialog({ isOpen: false, action: null });
    setBlogSecurityCode('');
  };

  const handleBlogSecurityCodeSubmit = async () => {
    if (!blogSecurityCode.trim()) {
      toast({
        title: "Security Code Required",
        description: "Please enter the admin security code",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await adminAPI.verifySecurityCode(blogSecurityCode);
      if (response.data.success) {
        closeBlogSecurityDialog();
        if (blogSecurityDialog.action === 'create') {
          handleCreateBlogPost();
        } else if (blogSecurityDialog.action === 'update') {
          handleUpdateBlogPost();
        } else if (blogSecurityDialog.action === 'delete') {
          handleDeleteBlogPost();
        }
      } else {
        toast({
          title: "Invalid Security Code",
          description: response.data.message || "The security code is incorrect",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to verify security code",
        variant: "destructive",
      });
    }
  };

  const handleCreateBlogPost = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      
      // Create FormData if there's a file upload
      let dataToSend = blogFormData;
      console.log('📝 Frontend - Blog form data:', blogFormData);
      console.log('📝 Frontend - Has image file:', !!blogFormData.imageFile);
      
      if (blogFormData.imageFile) {
        console.log('📝 Frontend - Creating FormData with file:', blogFormData.imageFile);
        const formData = new FormData();
        formData.append('title', blogFormData.title);
        formData.append('excerpt', blogFormData.excerpt);
        formData.append('content', blogFormData.content);
        formData.append('readTime', blogFormData.readTime);
        formData.append('category', blogFormData.category);
        formData.append('author', blogFormData.author);
        formData.append('published', blogFormData.published);
        formData.append('imageFile', blogFormData.imageFile);
        
        // Debug FormData contents
        console.log('📝 Frontend - FormData entries:');
        for (let [key, value] of formData.entries()) {
          console.log(`  ${key}:`, value);
        }
        
        dataToSend = formData;
      } else {
        console.log('📝 Frontend - No file, sending JSON data');
      }
      
      const response = await blogAPI.createPost(dataToSend, token);
      if (response.success) {
        toast({
          title: "Success",
          description: "Blog post created successfully",
        });
        loadBlogPosts();
        resetBlogForm();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create blog post",
        variant: "destructive",
      });
    }
  };

  const handleUpdateBlogPost = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      
      // Create FormData if there's a file upload
      let dataToSend = blogFormData;
      if (blogFormData.imageFile) {
        const formData = new FormData();
        formData.append('title', blogFormData.title);
        formData.append('excerpt', blogFormData.excerpt);
        formData.append('content', blogFormData.content);
        formData.append('readTime', blogFormData.readTime);
        formData.append('category', blogFormData.category);
        formData.append('author', blogFormData.author);
        formData.append('published', blogFormData.published);
        formData.append('imageFile', blogFormData.imageFile);
        dataToSend = formData;
      }
      
      const response = await blogAPI.updatePost(editingBlogPost.id, dataToSend, token);
      if (response.success) {
        toast({
          title: "Success",
          description: "Blog post updated successfully",
        });
        loadBlogPosts();
        resetBlogForm();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update blog post",
        variant: "destructive",
      });
    }
  };

  const handleDeleteBlogPost = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await blogAPI.deletePost(editingBlogPost.id, token);
      if (response.success) {
        toast({
          title: "Success",
          description: "Blog post deleted successfully",
        });
        loadBlogPosts();
        resetBlogForm();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete blog post",
        variant: "destructive",
      });
    }
  };

  const handleBlogInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setBlogFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    console.log('🖼️ Frontend - File selected:', file);
    
    if (file) {
      console.log('🖼️ Frontend - File details:', {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified
      });
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        console.log('❌ Frontend - Invalid file type:', file.type);
        toast({
          title: "Invalid file type",
          description: "Please upload an image file (JPG, PNG, GIF, WebP)",
          variant: "destructive"
        });
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        console.log('❌ Frontend - File too large:', file.size);
        toast({
          title: "File too large",
          description: "Please upload an image smaller than 5MB",
          variant: "destructive"
        });
        return;
      }

      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      console.log('🖼️ Frontend - Preview URL created:', previewUrl);
      
      setBlogFormData(prev => ({
        ...prev,
        imageFile: file,
        image: previewUrl
      }));
      
      console.log('🖼️ Frontend - Form data updated with file');
    } else {
      console.log('❌ Frontend - No file selected');
    }
  };

  const clearImage = () => {
    if (blogFormData.image && blogFormData.image.startsWith('blob:')) {
      URL.revokeObjectURL(blogFormData.image);
    }
    setBlogFormData(prev => ({
      ...prev,
      imageFile: null,
      image: ''
    }));
  };

  const handleEditBlogPost = (post) => {
    setEditingBlogPost(post);
    setBlogFormData({
      title: post.title,
      excerpt: post.excerpt,
      content: post.content,
      readTime: post.read_time,
      category: post.category,
      author: post.author,
      image: post.image,
      published: post.published
    });
  };

  const resetBlogForm = () => {
    // Clear any blob URLs to prevent memory leaks
    if (blogFormData.image && blogFormData.image.startsWith('blob:')) {
      URL.revokeObjectURL(blogFormData.image);
    }
    
    setEditingBlogPost(null);
    setBlogFormData({
      title: '',
      excerpt: '',
      content: '',
      readTime: '',
      category: '',
      author: '',
      image: '',
      imageFile: null,
      published: false
    });
  };

  const handleSecurityCodeSubmit = async () => {
    if (!securityCode.trim()) {
      toast({
        title: "Security Code Required",
        description: "Please enter the admin security code",
        variant: "destructive",
      });
      return;
    }
    
    setIsVerifying(true);
    
    try {
      const response = await adminAPI.verifySecurityCode(securityCode);
      
      if (response.data.success) {
        // Reset failed attempts
        setFailedAttempts(0);
        
        // Proceed with the action
        if (securityDialog.type === 'task') {
          await deleteTask(securityDialog.id);
        } else if (securityDialog.type === 'user') {
          await deleteUser(securityDialog.id);
        } else if (securityDialog.type === 'create-task') {
          await createTask();
        }
        
        closeSecurityDialog();
      }
    } catch (error) {
      safeConsole.error('Security code verification error:', error);
      
      if (error.response?.data?.adminRevoked) {
        toast({
          title: "admin Access Revoked",
          description: "Too many failed attempts. Your admin privileges have been revoked.",
          variant: "destructive",
        });
        
        // Redirect to home page after 3 seconds
        setTimeout(() => {
          window.location.href = '/';
        }, 3000);
      } else {
        const attemptsLeft = error.response?.data?.attemptsLeft || 'unknown';
        setFailedAttempts(prev => prev + 1);
        
        toast({
          title: "Invalid Security Code",
          description: `The security code you entered is incorrect. ${attemptsLeft !== 'unknown' ? `Attempts left: ${attemptsLeft}` : ''} `,
          variant: "destructive",
        });
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDeleteTask = (taskId) => {
    openSecurityDialog('task', taskId);
  };

  const deleteTask = async (taskId) => {
    try {
      await adminAPI.deleteTask(taskId);
      await loadadminData();
      
      toast({
        title: "Task Deleted",
        description: "Task has been removed from the waitlist",
      });
    } catch (error) {
      safeConsole.error('Delete task error:', error);
      toast({
        title: "Failed to Delete Task",
        description: error.response?.data?.error || "Please try again",
        variant: "destructive",
      });
    }
  };

  const handleDeleteUser = (userId) => {
    openSecurityDialog('user', userId);
  };

  const deleteUser = async (userId) => {
    try {
      await adminAPI.deleteUser(userId);
      await loadadminData();
      
      toast({
        title: "User Removed",
        description: "User has been removed from the waitlist",
      });
    } catch (error) {
      safeConsole.error('Delete user error:', error);
      toast({
        title: "Failed to Delete User",
        description: error.response?.data?.error || "Please try again",
        variant: "destructive",
      });
    }
  };

  // Fetch user details by username
  const handleUserLookup = async (e) => {
    e.preventDefault();
    if (!lookupUsername.trim()) return;
    setLookupLoading(true);
    setLookupResult(null);
    try {
      const res = await adminAPI.getUserByUsername(lookupUsername.trim());
      setLookupResult(res.data.user);
    } catch (err) {
      setLookupResult({ error: err.response?.data?.error || 'User not found' });
    }
    setLookupLoading(false);
  };

  // Update user points
  const handleUpdatePoints = async (e) => {
    e.preventDefault();
    if (!lookupResult || !lookupResult.id || !updatePoints || !updatePasscode) return;
    setUpdateLoading(true);
    try {
      await adminAPI.updateUserPoints(lookupResult.id, parseInt(updatePoints), updatePasscode);
      toast({ title: 'Points Updated', description: 'User points updated successfully.', variant: 'success' });
      // Refresh user details
      const res = await adminAPI.getUserByUsername(lookupResult.username);
      setLookupResult(res.data.user);
      setUpdatePoints('');
      setUpdatePasscode('');
    } catch (err) {
      toast({ title: 'Update Failed', description: err.response?.data?.error || 'Failed to update points', variant: 'destructive' });
    }
    setUpdateLoading(false);
  };

  // Security management functions
  const handleBanIP = async (e) => {
    e.preventDefault();
    if (!newBanIP.trim()) {
      toast({
        title: "IP Required",
        description: "Please enter an IP address to ban",
        variant: "destructive",
      });
      return;
    }

    setBanLoading(true);
    try {
      await adminAPI.banIP(newBanIP.trim(), newBanReason.trim() || 'Manually banned by admin');
      setNewBanIP('');
      setNewBanReason('');
      await loadadminData();
      toast({
        title: "IP Banned",
        description: `IP ${newBanIP} has been banned successfully`,
      });
    } catch (error) {
      safeConsole.error('Ban IP error:', error);
      toast({
        title: "Failed to Ban IP",
        description: error.response?.data?.error || "Please try again",
        variant: "destructive",
      });
    }
    setBanLoading(false);
  };

  const handleUnbanIP = async (e) => {
    e.preventDefault();
    if (!unbanIP.trim()) {
      toast({
        title: "IP Required",
        description: "Please enter an IP address to unban",
        variant: "destructive",
      });
      return;
    }

    setUnbanLoading(true);
    try {
      await adminAPI.unbanIP(unbanIP.trim());
      setUnbanIP('');
      await loadadminData();
      toast({
        title: "IP Unbanned",
        description: `IP ${unbanIP} has been unbanned successfully`,
      });
    } catch (error) {
      safeConsole.error('Unban IP error:', error);
      toast({
        title: "Failed to Unban IP",
        description: error.response?.data?.error || "Please try again",
        variant: "destructive",
      });
    }
    setUnbanLoading(false);
  };

  const handleCheckIP = async (e) => {
    e.preventDefault();
    if (!checkIP.trim()) {
      toast({
        title: "IP Required",
        description: "Please enter an IP address to check",
        variant: "destructive",
      });
      return;
    }

    setCheckLoading(true);
    try {
      const response = await adminAPI.checkIP(checkIP.trim());
      setCheckResult(response.data);
    } catch (error) {
      safeConsole.error('Check IP error:', error);
      setCheckResult({ error: error.response?.data?.error || 'Failed to check IP' });
    }
    setCheckLoading(false);
  };

  if (loading && !stats) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center relative overflow-hidden">
        {/* Simple loading on black background - consistent with other components */}
        <div className="relative z-10 text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-t-2 border-white mx-auto mb-4"></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full blur-md opacity-75"></div>
          </div>
          <div className="text-white text-xl font-medium">Loading admin dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="container mx-auto max-w-7xl">
        {/* Navigation */}
        <Navbar />

        {/* Page Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400 mb-2">
            admin Dashboard
          </h1>
          <Button
            onClick={() => navigate('/dashboard')}
            className="mt-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold px-6 py-2 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            ← Back to Dashboard
          </Button>
        </div>

        {/* Stats Overview */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="bg-gradient-to-br from-blue-600/20 to-blue-800/20 backdrop-blur-lg border-blue-500/30">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-black text-blue-400 mb-2">{stats.totalUsers?.toLocaleString()}</div>
                <div className="text-white font-semibold">Total Users</div>
                <div className="text-green-400 text-sm">+{stats.recentSignups} today</div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 backdrop-blur-lg border-purple-500/30">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-black text-purple-400 mb-2">{stats.activeUsers?.toLocaleString()}</div>
                <div className="text-white font-semibold">Active Users</div>
                <div className="text-purple-400 text-sm">{stats.conversionRate}% conversion</div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-cyan-600/20 to-cyan-800/20 backdrop-blur-lg border-cyan-500/30">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-black text-cyan-400 mb-2">
                  {stats.totalPoints > 0 ? 
                    (stats.totalPoints >= 1000000 ? 
                      (stats.totalPoints / 1000000).toFixed(1) + 'M' : 
                      (stats.totalPoints >= 1000 ? 
                        (stats.totalPoints / 1000).toFixed(1) + 'K' : 
                        stats.totalPoints.toLocaleString()
                      )
                    ) : 
                    '0'
                  }
                </div>
                <div className="text-white font-semibold">Total Points</div>
                <div className="text-cyan-400 text-sm">Distributed</div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-600/20 to-green-800/20 backdrop-blur-lg border-green-500/30">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-black text-green-400 mb-2">{stats.completedTasks?.toLocaleString()}</div>
                <div className="text-white font-semibold">Tasks Completed</div>
                <div className="text-green-400 text-sm">All time</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Main Content Tabs */}
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="bg-white/10 backdrop-blur-lg border-white/20">
            <TabsTrigger value="users" className="text-white data-[state=active]:bg-purple-600">Users</TabsTrigger>
            <TabsTrigger value="tasks" className="text-white data-[state=active]:bg-purple-600">Tasks</TabsTrigger>
            <TabsTrigger value="blog" className="text-white data-[state=active]:bg-purple-600">Blog</TabsTrigger>
            <TabsTrigger value="analytics" className="text-white data-[state=active]:bg-purple-600">Analytics</TabsTrigger>
            <TabsTrigger value="userlookup" className="text-white data-[state=active]:bg-purple-600">User Lookup</TabsTrigger>
            <TabsTrigger value="security" className="text-white data-[state=active]:bg-purple-600">Security</TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card className="bg-white/10 backdrop-blur-lg border-white/20">
              <CardHeader>
                <CardTitle className="text-white text-2xl">User Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/20">
                        <TableHead className="text-white">Username</TableHead>
                        <TableHead className="text-white">Wallet</TableHead>
                        <TableHead className="text-white">Points</TableHead>
                        <TableHead className="text-white">Referrals</TableHead>
                        <TableHead className="text-white">Joined</TableHead>
                        <TableHead className="text-white">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow key={user.id} className="border-white/10">
                          <TableCell className="text-white font-medium">
                            {user.username || 'Not set'}
                          </TableCell>
                          <TableCell className="text-gray-300 font-mono text-sm">
                            {user.walletAddress?.slice(0, 6)}...{user.walletAddress?.slice(-4)}
                          </TableCell>
                          <TableCell>
                            <Badge className="bg-gradient-to-r from-purple-500 to-cyan-500">
                              {user.points} $XITO
                            </Badge>
                          </TableCell>
                          <TableCell className="text-white">
                            <div className="flex flex-col">
                              <span>{user.verifiedReferralCount || 0}/{user.referralCount || 0}</span>
                              <span className="text-xs text-gray-400">Verified/Total</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-300">
                            {new Date(user.joinedAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Button
                              onClick={() => handleDeleteUser(user.id)}
                              variant="destructive"
                              size="sm"
                            >
                              Remove
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                
                {pagination && pagination.total > 1 && (
                  <div className="flex justify-center mt-4 space-x-2">
                    <div className="text-white text-sm">
                      Page {pagination.current} of {pagination.total} ({pagination.totalUsers} total users)
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tasks Tab */}
          <TabsContent value="tasks">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Existing Tasks */}
              <Card className="bg-white/10 backdrop-blur-lg border-white/20">
                <CardHeader>
                  <CardTitle className="text-white text-2xl">Current Tasks</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {tasks.map((task) => (
                    <div key={task.id} className="bg-white/5 p-4 rounded-lg border border-white/10">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center space-x-3">
                          <span className="text-2xl">
                            {task.icon.startsWith('<svg') ? (
                              <span dangerouslySetInnerHTML={{ __html: task.icon }} />
                            ) : (
                              task.icon
                            )}
                          </span>
                          <div>
                            <h4 className="text-white font-bold">{task.title}</h4>
                            <p className="text-gray-300 text-sm">{task.description}</p>
                            {task.completionCount !== undefined && (
                              <p className="text-gray-400 text-xs">Completed {task.completionCount} times</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge className="bg-gradient-to-r from-purple-500 to-cyan-500">
                            {task.points} $XITO
                          </Badge>
                          <Button
                            onClick={() => handleDeleteTask(task.id)}
                            variant="destructive"
                            size="sm"
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Badge variant="outline" className="text-white border-white/30">
                          {task.type}
                        </Badge>
                        {task.platform && (
                          <Badge variant="outline" className="text-white border-white/30">
                            {task.platform}
                          </Badge>
                        )}
                        <Badge variant="outline" className={`border-white/30 ${task.isActive ? 'text-green-400' : 'text-red-400'}`}>
                          {task.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Add New Task */}
              <Card className="bg-white/10 backdrop-blur-lg border-white/20">
                <CardHeader>
                  <CardTitle className="text-white text-2xl">Add New Task</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-white text-sm font-medium mb-2 block">Task ID</label>
                    <Input
                      placeholder="e.g., connect_instagram"
                      value={newTask.taskId}
                      onChange={(e) => setNewTask({ ...newTask, taskId: e.target.value })}
                      className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                    />
                  </div>

                  <div>
                    <label className="text-white text-sm font-medium mb-2 block">Task Title</label>
                    <Input
                      placeholder="e.g., Follow us on Instagram"
                      value={newTask.title}
                      onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                      className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                    />
                  </div>

                  <div>
                    <label className="text-white text-sm font-medium mb-2 block">Description</label>
                    <Textarea
                      placeholder="Describe what users need to do..."
                      value={newTask.description}
                      onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                      className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-white text-sm font-medium mb-2 block">Points Reward</label>
                      <Input
                        type="number"
                        placeholder="50"
                        value={newTask.points}
                        onChange={(e) => setNewTask({ ...newTask, points: parseInt(e.target.value) || 0 })}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                      />
                    </div>

                    <div>
                      <label className="text-white text-sm font-medium mb-2 block">
                        Icon
                        <span className="text-xs text-gray-400 block font-normal">
                          Select from pre-approved icons only
                        </span>
                      </label>
                      <Select 
                        value={newTask.icon} 
                        onValueChange={(value) => setNewTask({ ...newTask, icon: value })}
                      >
                        <SelectTrigger className="bg-white/20 border-white/30 text-white">
                          <SelectValue placeholder="Choose icon..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="🎯">🎯 Target</SelectItem>
                          <SelectItem value="📱">📱 Mobile</SelectItem>
                          <SelectItem value="💻">💻 Computer</SelectItem>
                          <SelectItem value="🔗">🔗 Link</SelectItem>
                          <SelectItem value="📊">📊 Chart</SelectItem>
                          <SelectItem value="🎮">🎮 Gaming</SelectItem>
                          <SelectItem value="🎨">🎨 Art</SelectItem>
                          <SelectItem value="📈">📈 Growth</SelectItem>
                          <SelectItem value="💰">💰 Money</SelectItem>
                          <SelectItem value="🚀">🚀 Rocket</SelectItem>
                          <SelectItem value="⭐">⭐ Star</SelectItem>
                          <SelectItem value="🔥">🔥 Fire</SelectItem>
                          <SelectItem value="💎">💎 Diamond</SelectItem>
                          {Object.entries(PLATFORM_ICONS).map(([platform, svg]) => (
                            <SelectItem key={platform} value={svg}>
                              <div className="flex items-center space-x-2">
                                <span dangerouslySetInnerHTML={{ __html: svg }} />
                                <span className="capitalize">{platform}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-white text-sm font-medium mb-2 block">Task Type</label>
                      <Select value={newTask.taskType} onValueChange={(value) => setNewTask({ ...newTask, taskType: value })}>
                        <SelectTrigger className="bg-white/20 border-white/30 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="social">Social Media</SelectItem>
                          <SelectItem value="engagement">Engagement</SelectItem>
                          <SelectItem value="referral">Referral</SelectItem>
                          <SelectItem value="custom">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-white text-sm font-medium mb-2 block">Platform (if social)</label>
                      <Select 
                        value={newTask.platform} 
                        onValueChange={(value) => {
                          // Set platform and automatically update icon if it's a social platform
                          const platformIcon = PLATFORM_ICONS[value.toLowerCase()];
                          setNewTask({ 
                            ...newTask, 
                            platform: value,
                            icon: platformIcon || '🎯' // Use platform icon if available, otherwise default
                          });
                        }}
                      >
                        <SelectTrigger className="bg-white/20 border-white/30 text-white">
                          <SelectValue placeholder="Select platform" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="twitter">Twitter</SelectItem>
                          <SelectItem value="discord">Discord</SelectItem>
                          <SelectItem value="telegram">Telegram</SelectItem>
                          <SelectItem value="youtube">YouTube</SelectItem>
                          <SelectItem value="tiktok">TikTok</SelectItem>
                          <SelectItem value="instagram">Instagram</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <label className="text-white text-sm font-medium mb-2 block">Action URL (optional)</label>
                    <Input
                      placeholder="https://twitter.com/intent/follow?screen_name=..."
                      value={newTask.actionUrl}
                      onChange={(e) => setNewTask({ ...newTask, actionUrl: e.target.value })}
                      className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                    />
                  </div>

                  <Button
                    onClick={handleAddTask}
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
                  >
                    {loading ? 'Adding...' : 'Add Task'}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Blog Tab */}
          <TabsContent value="blog">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Blog Posts List */}
              <Card className="bg-white/10 backdrop-blur-lg border-white/20">
                <CardHeader>
                  <CardTitle className="text-white text-2xl">Blog Posts</CardTitle>
                </CardHeader>
                <CardContent>
                  {blogLoading ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4"></div>
                      <div className="text-white">Loading blog posts...</div>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                      {blogPosts.map((post) => (
                        <div key={post.id} className="p-4 bg-white/5 rounded-lg">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <h3 className="text-white font-bold mb-2">{post.title}</h3>
                              <p className="text-gray-300 text-sm mb-2 line-clamp-2">{post.excerpt}</p>
                              <div className="flex items-center space-x-4 text-xs text-gray-400">
                                <span>{post.category}</span>
                                <span>{post.read_time}</span>
                                <span>{post.author}</span>
                                <span className={post.published ? 'text-green-400' : 'text-yellow-400'}>
                                  {post.published ? 'Published' : 'Draft'}
                                </span>
                              </div>
                            </div>
                            <div className="flex space-x-2 ml-4">
                              <Button
                                onClick={() => handleEditBlogPost(post)}
                                size="sm"
                                variant="outline"
                                className="text-white border-white/30 hover:bg-white/10"
                              >
                                Edit
                              </Button>
                              <Button
                                onClick={() => {
                                  setEditingBlogPost(post);
                                  openBlogSecurityDialog('delete');
                                }}
                                size="sm"
                                variant="destructive"
                              >
                                Delete
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Blog Post Form */}
              <Card className="bg-white/10 backdrop-blur-lg border-white/20">
                <CardHeader>
                  <CardTitle className="text-white text-2xl">
                    {editingBlogPost ? 'Edit Blog Post' : 'Create New Blog Post'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        name="title"
                        placeholder="Post Title"
                        value={blogFormData.title}
                        onChange={handleBlogInputChange}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                        required
                      />
                      <Input
                        name="readTime"
                        placeholder="Read Time (e.g., 5 min read)"
                        value={blogFormData.readTime}
                        onChange={handleBlogInputChange}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                        required
                      />
                    </div>
                    
                    <Input
                      name="excerpt"
                      placeholder="Excerpt"
                      value={blogFormData.excerpt}
                      onChange={handleBlogInputChange}
                      className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                      required
                    />
                    
                    <Textarea
                      name="content"
                      placeholder="Content"
                      value={blogFormData.content}
                      onChange={handleBlogInputChange}
                      className="bg-white/20 border-white/30 text-white placeholder-gray-300 min-h-[200px]"
                      required
                    />
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Input
                        name="category"
                        placeholder="Category"
                        value={blogFormData.category}
                        onChange={handleBlogInputChange}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                        required
                      />
                      <Input
                        name="author"
                        placeholder="Author"
                        value={blogFormData.author}
                        onChange={handleBlogInputChange}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                        required
                      />
                      <div className="space-y-2">
                        <Input
                          name="image"
                          placeholder="Image URL or emoji"
                          value={blogFormData.image}
                          onChange={handleBlogInputChange}
                          className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                            id="image-upload"
                          />
                          <label
                            htmlFor="image-upload"
                            className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded cursor-pointer transition-colors"
                          >
                            Upload Image
                          </label>
                          {blogFormData.image && (
                            <button
                              type="button"
                              onClick={clearImage}
                              className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded transition-colors"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Image Preview */}
                    {blogFormData.image && (
                      <div className="mt-4">
                        <label className="text-sm text-gray-300 mb-2 block">Image Preview:</label>
                        <div className="flex items-center gap-4">
                          {blogFormData.image.startsWith('blob:') || blogFormData.image.startsWith('http') ? (
                            <img
                              src={blogFormData.image}
                              alt="Preview"
                              className="w-20 h-20 object-cover rounded border border-white/20"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'block';
                              }}
                            />
                          ) : (
                            <div className="text-6xl">{blogFormData.image}</div>
                          )}
                          <div className="text-sm text-gray-400 hidden">
                            (Image failed to load)
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        name="published"
                        checked={blogFormData.published}
                        onChange={handleBlogInputChange}
                        className="rounded"
                      />
                      <label className="text-white">Published</label>
                    </div>
                    
                    <div className="flex space-x-4">
                      <Button
                        type="button"
                        onClick={() => openBlogSecurityDialog(editingBlogPost ? 'update' : 'create')}
                        className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
                        disabled={!blogFormData.title || !blogFormData.excerpt || !blogFormData.content}
                      >
                        {editingBlogPost ? 'Update Post' : 'Create Post'}
                      </Button>
                      {editingBlogPost && (
                        <Button
                          type="button"
                          onClick={resetBlogForm}
                          variant="outline"
                          className="text-white border-white/30 hover:bg-white/10"
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Referrers */}
              {users && users.length > 0 && (
                <Card className="bg-white/10 backdrop-blur-lg border-white/20">
                  <CardHeader>
                    <CardTitle className="text-white text-2xl">Top Referrers</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {users
                        .slice() // copy array
                        .sort((a, b) => {
                          // Sort by verifiedReferralCount desc, then referralCount desc, then points desc
                          if ((b.verifiedReferralCount || 0) !== (a.verifiedReferralCount || 0)) {
                            return (b.verifiedReferralCount || 0) - (a.verifiedReferralCount || 0);
                          }
                          if ((b.referralCount || 0) !== (a.referralCount || 0)) {
                            return (b.referralCount || 0) - (a.referralCount || 0);
                          }
                          return (b.points || 0) - (a.points || 0);
                        })
                        .filter(u => (u.referralCount || 0) > 0)
                        .slice(0, 10)
                        .map((referrer, index) => (
                          <div key={referrer.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                            <div className="flex items-center space-x-3">
                              <div className="text-2xl font-bold text-purple-400">#{index + 1}</div>
                              <div>
                                <div className="text-white font-bold">{referrer.username || referrer.referralCode}</div>
                                <div className="flex flex-col">
                                  <span>{referrer.verifiedReferralCount || 0}/{referrer.referralCount || 0}</span>
                                  <span className="text-xs text-gray-400">Verified/Total</span>
                                </div>
                              </div>
                            </div>
                            <Badge className="bg-gradient-to-r from-purple-500 to-cyan-500">
                              {referrer.points} $XITO
                            </Badge>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recent Activity */}
              {stats?.recentActivity && (
                <Card className="bg-white/10 backdrop-blur-lg border-white/20">
                  <CardHeader>
                    <CardTitle className="text-white text-2xl">Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {stats.recentActivity.map((activity) => (
                        <div key={activity.id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                          <div>
                            <div className="text-white font-medium">{activity.action}</div>
                            <div className="text-gray-300 text-sm">
                              {activity.user} {activity.task && `- ${activity.task}`}
                            </div>
                          </div>
                          <div className="text-gray-400 text-sm">
                            {new Date(activity.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* User Lookup Tab */}
          <TabsContent value="userlookup">
            <Card className="bg-white/10 backdrop-blur-lg border-white/20 max-w-xl mx-auto">
              <CardHeader>
                <CardTitle className="text-white text-2xl">User Lookup</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUserLookup} className="flex gap-2 mb-4">
                  <Input
                    placeholder="Enter username"
                    value={lookupUsername}
                    onChange={e => setLookupUsername(e.target.value)}
                    className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                  />
                  <Button type="submit" disabled={lookupLoading} className="bg-gradient-to-r from-purple-600 to-cyan-600">
                    {lookupLoading ? 'Searching...' : 'Search'}
                  </Button>
                </form>
                {lookupResult && !lookupResult.error && (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-white font-bold">Username: {lookupResult.username}</span>
                      <span className="text-white">Wallet: <span className="font-mono">{lookupResult.walletAddress}</span></span>
                      <span className="text-white">Points: {lookupResult.points}</span>
                      <span className="text-white">Verified Referrals: {lookupResult.verifiedReferralCount || 0}</span>
                      <span className="text-white">Unverified Referrals: {((lookupResult.referralCount || 0) - (lookupResult.verifiedReferralCount || 0))}</span>
                      <span className="text-white">Total Referrals: {lookupResult.referralCount || 0}</span>
                      <span className="text-white">Tasks Completed: {lookupResult.completedTasks || 0}</span>
                    </div>
                    <form onSubmit={handleUpdatePoints} className="flex flex-col gap-2 mt-4">
                      <label className="text-white font-semibold">Update Points</label>
                      <Input
                        type="number"
                        placeholder="New points value"
                        value={updatePoints}
                        onChange={e => setUpdatePoints(e.target.value)}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                        min={0}
                        required
                      />
                      <Input
                        type="password"
                        placeholder="admin passcode"
                        value={updatePasscode}
                        onChange={e => setUpdatePasscode(e.target.value)}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                        required
                      />
                      <Button type="submit" disabled={updateLoading} className="bg-gradient-to-r from-purple-600 to-cyan-600">
                        {updateLoading ? 'Updating...' : 'Update Points'}
                      </Button>
                    </form>
                  </div>
                )}
                {lookupResult && lookupResult.error && (
                  <div className="text-red-400 font-bold mt-4">{lookupResult.error}</div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Security Statistics */}
              <Card className="bg-white/10 backdrop-blur-lg border-white/20">
                <CardHeader>
                  <CardTitle className="text-white text-2xl">Security Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                  {securityStats ? (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center p-4 bg-white/5 rounded-lg">
                        <span className="text-white font-medium">Banned IPs</span>
                        <Badge className="bg-red-500 text-white">
                          {securityStats.bannedIPs || 0}
                        </Badge>
                      </div>
                      <div className="flex justify-between items-center p-4 bg-white/5 rounded-lg">
                        <span className="text-white font-medium">Active Attempts</span>
                        <Badge className="bg-yellow-500 text-white">
                          {securityStats.activeAttempts || 0}
                        </Badge>
                      </div>
                      <div className="flex justify-between items-center p-4 bg-white/5 rounded-lg">
                        <span className="text-white font-medium">Total Attempts</span>
                        <Badge className="bg-orange-500 text-white">
                          {securityStats.totalAttempts || 0}
                        </Badge>
                      </div>
                    </div>
                  ) : (
                    <div className="text-gray-400">Loading security statistics...</div>
                  )}
                </CardContent>
              </Card>

              {/* Banned IPs List */}
              <Card className="bg-white/10 backdrop-blur-lg border-white/20">
                <CardHeader>
                  <CardTitle className="text-white text-2xl">Banned IPs ({bannedIPs.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {bannedIPs.length > 0 ? (
                      bannedIPs.map((ip, index) => (
                        <div key={index} className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                          <span className="text-white font-mono text-sm">{ip}</span>
                          <Button
                            onClick={() => {
                              setUnbanIP(ip);
                              handleUnbanIP({ preventDefault: () => {} });
                            }}
                            variant="destructive"
                            size="sm"
                          >
                            Unban
                          </Button>
                        </div>
                      ))
                    ) : (
                      <div className="text-gray-400 text-center py-4">No banned IPs</div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Ban IP Form */}
              <Card className="bg-white/10 backdrop-blur-lg border-white/20">
                <CardHeader>
                  <CardTitle className="text-white text-2xl">Ban IP Address</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleBanIP} className="space-y-4">
                    <div>
                      <label className="text-white text-sm font-medium mb-2 block">IP Address</label>
                      <Input
                        placeholder="192.168.1.100"
                        value={newBanIP}
                        onChange={(e) => setNewBanIP(e.target.value)}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-white text-sm font-medium mb-2 block">Reason (optional)</label>
                      <Input
                        placeholder="Suspicious activity"
                        value={newBanReason}
                        onChange={(e) => setNewBanReason(e.target.value)}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={banLoading}
                      className="w-full bg-red-600 hover:bg-red-700"
                    >
                      {banLoading ? 'Banning...' : 'Ban IP'}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* Unban IP Form */}
              <Card className="bg-white/10 backdrop-blur-lg border-white/20">
                <CardHeader>
                  <CardTitle className="text-white text-2xl">Unban IP Address</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleUnbanIP} className="space-y-4">
                    <div>
                      <label className="text-white text-sm font-medium mb-2 block">IP Address</label>
                      <Input
                        placeholder="192.168.1.100"
                        value={unbanIP}
                        onChange={(e) => setUnbanIP(e.target.value)}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                        required
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={unbanLoading}
                      className="w-full bg-green-600 hover:bg-green-700"
                    >
                      {unbanLoading ? 'Unbanning...' : 'Unban IP'}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* Check IP Status */}
              <Card className="bg-white/10 backdrop-blur-lg border-white/20 lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-white text-2xl">Check IP Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCheckIP} className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="192.168.1.100"
                        value={checkIP}
                        onChange={(e) => setCheckIP(e.target.value)}
                        className="bg-white/20 border-white/30 text-white placeholder-gray-300"
                        required
                      />
                      <Button
                        type="submit"
                        disabled={checkLoading}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        {checkLoading ? 'Checking...' : 'Check'}
                      </Button>
                    </div>
                    {checkResult && (
                      <div className="mt-4 p-4 bg-white/5 rounded-lg">
                        {checkResult.error ? (
                          <div className="text-red-400">{checkResult.error}</div>
                        ) : (
                          <div className="space-y-2">
                            <div className="text-white">
                              <strong>IP:</strong> {checkResult.ip}
                            </div>
                            <div className="text-white">
                              <strong>Status:</strong> 
                              <Badge className={`ml-2 ${checkResult.isBanned ? 'bg-red-500' : 'bg-green-500'}`}>
                                {checkResult.isBanned ? 'BANNED' : 'ALLOWED'}
                              </Badge>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Security Code Dialog */}
      <Dialog open={securityDialog.isOpen} onOpenChange={closeSecurityDialog}>
        <DialogContent className="bg-black/90 border border-white/20 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">
              Security Verification
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              Please enter the admin security code to confirm this action.
              {failedAttempts > 0 && (
                <div className="mt-2 text-red-400">
                  Warning: {failedAttempts} failed {failedAttempts === 1 ? 'attempt' : 'attempts'}. 
                  After 3 failed attempts, your admin access will be revoked.
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              type="password"
              placeholder="Enter security code"
              value={securityCode}
              onChange={(e) => setSecurityCode(e.target.value)}
              className="bg-white/10 border-white/20 text-white"
              disabled={isVerifying}
            />
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={closeSecurityDialog}
              disabled={isVerifying}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSecurityCodeSubmit}
              className="bg-red-600 hover:bg-red-700"
              disabled={isVerifying}
            >
              {isVerifying ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Verifying...
                </span>
              ) : (
                securityDialog.type === 'create-task' ? 'Create Task' : 'Confirm Delete'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Blog Security Code Dialog */}
      <Dialog open={blogSecurityDialog.isOpen} onOpenChange={closeBlogSecurityDialog}>
        <DialogContent className="bg-black/90 border border-white/20 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">
              Security Verification
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              Please enter the admin security code to {blogSecurityDialog.action} the blog post.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              type="password"
              placeholder="Enter security code"
              value={blogSecurityCode}
              onChange={(e) => setBlogSecurityCode(e.target.value)}
              className="bg-white/10 border-white/20 text-white"
            />
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={closeBlogSecurityDialog}
              className="text-white border-white/30 hover:bg-white/10"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleBlogSecurityCodeSubmit}
              className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-700 hover:to-cyan-700"
            >
              {blogSecurityDialog.action === 'create' ? 'Create Post' : 
               blogSecurityDialog.action === 'update' ? 'Update Post' : 'Delete Post'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default adminDashboard;
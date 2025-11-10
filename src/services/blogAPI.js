const API_BASE_URL = process.env.REACT_APP_BACKEND_URL || 'https://api.xito.fun';

const blogAPI = {
  // Get all blog posts
  async getPosts() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/blog/posts`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      throw error;
    }
  },

  // Get single blog post
  async getPost(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/blog/posts/${id}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching blog post:', error);
      throw error;
    }
  },

  // Create new blog post (Admin only)
  async createPost(postData, token) {
    try {
      const isFormData = postData instanceof FormData;
      console.log('🌐 Frontend API - Creating blog post');
      console.log('🌐 Frontend API - Is FormData:', isFormData);
      console.log('🌐 Frontend API - Post data:', postData);
      
      const headers = {
        'Authorization': `Bearer ${token}`,
      };
      
      // Only set Content-Type for JSON, not for FormData
      if (!isFormData) {
        headers['Content-Type'] = 'application/json';
      }
      
      console.log('🌐 Frontend API - Headers:', headers);
      
      const response = await fetch(`${API_BASE_URL}/api/blog/posts`, {
        method: 'POST',
        headers: headers,
        body: isFormData ? postData : JSON.stringify(postData),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating blog post:', error);
      throw error;
    }
  },

  // Update blog post (Admin only)
  async updatePost(id, postData, token) {
    try {
      const isFormData = postData instanceof FormData;
      const headers = {
        'Authorization': `Bearer ${token}`,
      };
      
      // Only set Content-Type for JSON, not for FormData
      if (!isFormData) {
        headers['Content-Type'] = 'application/json';
      }
      
      const response = await fetch(`${API_BASE_URL}/api/blog/posts/${id}`, {
        method: 'PUT',
        headers: headers,
        body: isFormData ? postData : JSON.stringify(postData),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating blog post:', error);
      throw error;
    }
  },

  // Delete blog post (Admin only)
  async deletePost(id, token) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/blog/posts/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error deleting blog post:', error);
      throw error;
    }
  }
};

export default blogAPI;

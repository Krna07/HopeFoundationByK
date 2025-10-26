import { createContext, useState, useEffect } from 'react';

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing auth token on mount
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const storedUser = localStorage.getItem('userData');
    
    if (token && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUserData(parsedUser);
      } catch (error) {
        console.error('Error parsing stored user data:', error);
        localStorage.removeItem('authToken');
        localStorage.removeItem('userData');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      setIsLoading(true);
      
      // Mock login for now - replace with actual API call
      const mockUser = {
        success: true,
        token: 'mock-jwt-token',
        data: {
          _id: '1',
          name: 'John Doe',
          email: email,
          role: 'donor',
          profilePicture: null,
          verified: true
        }
      };

      // Store auth data
      localStorage.setItem('authToken', mockUser.token);
      localStorage.setItem('userData', JSON.stringify(mockUser));
      
      setUserData(mockUser);
      return true;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (formData) => {
    try {
      setIsLoading(true);
      
      // Mock signup for now - replace with actual API call
      const mockUser = {
        success: true,
        token: 'mock-jwt-token',
        data: {
          _id: '1',
          name: formData.name,
          email: formData.email,
          role: formData.role,
          phone: formData.phone,
          location: formData.location,
          profilePicture: null,
          verified: formData.role === 'donor' // Auto-verify donors
        }
      };

      // Store auth data
      localStorage.setItem('authToken', mockUser.token);
      localStorage.setItem('userData', JSON.stringify(mockUser));
      
      setUserData(mockUser);
      return true;
    } catch (error) {
      console.error('Signup error:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    setUserData(null);
  };

  const updateUser = (newUserData) => {
    const updatedUser = { ...userData, data: { ...userData.data, ...newUserData } };
    setUserData(updatedUser);
    localStorage.setItem('userData', JSON.stringify(updatedUser));
  };

  const value = {
    userData,
    setUserData,
    isLoading,
    login,
    signup,
    logout,
    updateUser,
    isAuthenticated: !!userData
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};
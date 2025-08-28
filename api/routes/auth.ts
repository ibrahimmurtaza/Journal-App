/**
 * This is a user authentication API route demo.
 * Handle user registration, login, token management, etc.
 */
import { Router, type Request, type Response } from 'express';
import { supabase } from '../lib/supabase';
import { authenticateUser } from '../middleware/auth';


const router = Router();

/**
 * User Registration
 * POST /api/auth/register
 */
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name } = req.body;
    
    // Validate input
    if (!email || !password || !name) {
      res.status(400).json({ error: 'Email, password, and name are required' });
      return;
    }
    
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long' });
      return;
    }
    
    // Register user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name
        }
      }
    });
    
    if (authError) {
      console.error('Registration error:', authError);
      res.status(400).json({ error: authError.message });
      return;
    }
    
    if (!authData.user) {
      res.status(400).json({ error: 'Failed to create user' });
      return;
    }
    
    // Create user profile
    const { error: profileError } = await (supabase as any)
      .from('profiles')
      .insert({
        id: authData.user.id,
        email: authData.user.email!,
        name: name,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    
    if (profileError) {
      console.error('Profile creation error:', profileError);
      // Note: User is still created in auth, but profile creation failed
    }
    
    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: authData.user.id,
        email: authData.user.email,
        name: name
      },
      session: authData.session
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * User Login
 * POST /api/auth/login
 */
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    
    // Validate input
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }
    
    // Authenticate with Supabase
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (authError) {
      console.error('Login error:', authError);
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    
    if (!authData.user || !authData.session) {
      res.status(401).json({ error: 'Authentication failed' });
      return;
    }
    
    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single() as {
        data: { id: string; email: string; name: string; created_at: string; updated_at: string } | null;
        error: any;
      };
    
    if (profileError) {
      console.error('Profile fetch error:', profileError);
      // Continue without profile data
    }
    
    res.json({
      message: 'Login successful',
      user: {
        id: authData.user.id,
        email: authData.user.email,
        name: profile?.name || authData.user.user_metadata?.name || 'User'
      },
      session: authData.session
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * User Logout
 * POST /api/auth/logout
 */
router.post('/logout', authenticateUser, async (req: Request, res: Response): Promise<void> => {
  try {
    // Get the JWT token from the authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No token provided' });
      return;
    }
    
    const token = authHeader.substring(7);
    
    // Sign out from Supabase (this invalidates the JWT)
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      console.error('Logout error:', error);
      res.status(500).json({ error: 'Failed to logout' });
      return;
    }
    
    res.json({ message: 'Logout successful' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
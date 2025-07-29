import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: 'user' | 'admin';
  phone?: string;
  address?: string;
  date_of_birth?: string;
  avatar_url?: string;
  account_locked?: boolean;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  accountLockedDuringSignIn: boolean;
  securityVerificationPending: boolean;
  clearAccountLockedState: () => void;
  clearSecurityVerificationPending: () => void;
  signUp: (email: string, password: string, fullName: string, role?: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: any }>;
  uploadAvatar: (file: File) => Promise<{ error: any; url?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialCheckComplete, setInitialCheckComplete] = useState(false);
  const [accountLockedDuringSignIn, setAccountLockedDuringSignIn] = useState(false);
  const [securityVerificationPending, setSecurityVerificationPending] = useState(false);

  useEffect(() => {
    let mounted = true;

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return;
        
        // For sign out events, clear everything immediately
        if (event === 'SIGNED_OUT' || !session) {
          setSession(null);
          setUser(null);
          setProfile(null);
          setLoading(false);
          setInitialCheckComplete(true);
          // Don't clear accountLockedDuringSignIn here - let it persist
          return;
        }
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          // Fetch profile and verify portal access
          setTimeout(async () => {
            if (!mounted) return;
            try {
              const { data: profileData } = await (supabase as any)
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single();
              
              if (mounted && profileData) {
                // Check portal access rights immediately
                const isAdminPortal = window.location.pathname.includes('admin');
                
                if (isAdminPortal && profileData.role !== 'admin') {
                  // User accessing admin portal - sign out immediately
                  await supabase.auth.signOut();
                  return;
                } else if (!isAdminPortal && profileData.role === 'admin') {
                  // Admin accessing user portal - sign out immediately  
                  await supabase.auth.signOut();
                  return;
                }
                
                setProfile(profileData);
                setLoading(false);
                setInitialCheckComplete(true);
              }
            } catch (error) {
              console.error('Error fetching profile:', error);
              if (mounted) {
                setLoading(false);
                setInitialCheckComplete(true);
              }
            }
          }, 0);
        }
      }
    );

    // Check for existing session immediately
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        // Fetch user profile
        setTimeout(async () => {
          if (!mounted) return;
          try {
            const { data: profileData } = await (supabase as any)
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();
            
            if (mounted) {
              setProfile(profileData);
              setLoading(false);
              setInitialCheckComplete(true);
            }
          } catch (error) {
            console.error('Error fetching profile:', error);
            if (mounted) {
              setLoading(false);
              setInitialCheckComplete(true);
            }
          }
        }, 0);
      } else {
        setLoading(false);
        setInitialCheckComplete(true);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string, role: string = 'user') => {
    const redirectUrl = `${window.location.origin}/dashboard`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          role: role
        }
      }
    });
    
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    try {
      // Clear any previous locked account state
      setAccountLockedDuringSignIn(false);
      setSecurityVerificationPending(false);
      
      // First, verify user credentials without signing them in
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        return { error };
      }

      if (data.user) {
        // Check user role immediately to prevent any UI flash
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role, account_locked')
          .eq('id', data.user.id)
          .single();

        if (profileData) {
          // Check if account is locked first
          if (profileData.account_locked) {
            // Set locked state but DON'T sign out immediately
            setAccountLockedDuringSignIn(true);
            // Keep the user signed in so Dashboard can show the dialog
            return { error: { message: 'ACCOUNT_FROZEN' } };
          }

          // Determine current portal context based on URL
          const isAdminPortal = window.location.pathname.includes('admin');
          
          if (isAdminPortal && profileData.role !== 'admin') {
            // User trying to access admin portal - sign out immediately
            await supabase.auth.signOut();
            return { error: { message: 'USER_LOGIN_RESTRICTED' } };
          } else if (!isAdminPortal && profileData.role === 'admin') {
            // Admin trying to access user portal - sign out immediately
            await supabase.auth.signOut();
            return { error: { message: 'ADMIN_LOGIN_RESTRICTED' } };
          }
        }

        // Check if security code is required
        const { data: securityData } = await supabase
          .from('user_security')
          .select('security_code_enabled')
          .eq('user_id', data.user.id)
          .maybeSingle();

        if (securityData?.security_code_enabled) {
          // Set security verification pending - user stays signed in but can't access dashboard
          setSecurityVerificationPending(true);
          return { error: { message: 'SECURITY_CODE_REQUIRED', userId: data.user.id } };
        }
      }

      return { error: null };
    } catch (error) {
      return { error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setAccountLockedDuringSignIn(false);
    setSecurityVerificationPending(false);
  };

  const clearAccountLockedState = () => {
    setAccountLockedDuringSignIn(false);
  };

  const clearSecurityVerificationPending = () => {
    setSecurityVerificationPending(false);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return { error: new Error('No user logged in') };
    
    // Security fix: Prevent role escalation
    if (updates.role && profile?.role !== 'admin') {
      return { error: new Error('Unauthorized: Cannot modify user role') };
    }
    
    // Security fix: Remove unsafe type casting
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id);
    
    if (!error && profile) {
      setProfile({ ...profile, ...updates });
    }
    
    return { error };
  };

  const uploadAvatar = async (file: File) => {
    if (!user) return { error: new Error('No user logged in') };

    try {
      // Create unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/avatar.${fileExt}`;

      // Upload file to storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, {
          upsert: true
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      const avatarUrl = data.publicUrl;

      // Update profile with new avatar URL
      const { error: updateError } = await updateProfile({ avatar_url: avatarUrl });
      
      if (updateError) throw updateError;

      return { error: null, url: avatarUrl };
    } catch (error) {
      return { error };
    }
  };

  const value = {
    user,
    session,
    profile,
    loading: loading || !initialCheckComplete,
    accountLockedDuringSignIn,
    securityVerificationPending,
    clearAccountLockedState,
    clearSecurityVerificationPending,
    signUp,
    signIn,
    signOut,
    updateProfile,
    uploadAvatar
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  ROOT_ADMIN_EMAIL,
} from '../lib/firebase';
import {
  AccessVisibility,
  Announcement,
  BlogPost,
  CmsPage,
  DocumentItem,
  MediaItem,
  ResearchPublication,
  StudentGroup,
  StudentProfile,
  Subject,
  WebsiteSettings,
} from '../types';
import {
  DEFAULT_SETTINGS,
  SEED_ANNOUNCEMENTS,
  SEED_BLOG_POSTS,
  SEED_DOCUMENTS,
  SEED_GROUPS,
  SEED_MEDIA,
  SEED_PAGES,
  SEED_SUBJECTS,
} from '../data/seedData';

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  studentProfile: StudentProfile | null;
  settings: WebsiteSettings;
  subjects: Subject[];
  documents: DocumentItem[];
  blogPosts: BlogPost[];
  pages: CmsPage[];
  announcements: Announcement[];
  groups: StudentGroup[];
  mediaItems: MediaItem[];
  publications: ResearchPublication[];
  usingSeedFallback: boolean;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  recentDocIds: string[];
  recordDocAccess: (docId: string) => void;
  refreshPublicData: () => Promise<void>;
  seedFirestoreFromStarter: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerStudentEmail: (params: {
    fullName: string;
    email: string;
    password: string;
    rollNumber?: string;
    department?: string;
    program?: string;
    semester?: string;
    invitationCode?: string;
  }) => Promise<{ status: string }>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  canAccessResource: (visibility: AccessVisibility, allowedGroupIds?: string[]) => boolean;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);

  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_SETTINGS);
  const [subjects, setSubjects] = useState<Subject[]>(SEED_SUBJECTS);
  const [documents, setDocuments] = useState<DocumentItem[]>(SEED_DOCUMENTS);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(SEED_BLOG_POSTS);
  const [pages, setPages] = useState<CmsPage[]>(SEED_PAGES);
  const [announcements, setAnnouncements] = useState<Announcement[]>(SEED_ANNOUNCEMENTS);
  const [groups, setGroups] = useState<StudentGroup[]>(SEED_GROUPS);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>(SEED_MEDIA);
  const [publications, setPublications] = useState<ResearchPublication[]>([]);
  const [usingSeedFallback, setUsingSeedFallback] = useState(true);

  const [darkMode, setDarkModeState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('pg_theme_dark');
      if (saved !== null) return saved === 'true';
    } catch {
      // ignore storage access errors
    }
    return false;
  });

  const [recentDocIds, setRecentDocIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('pg_recent_docs');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const setDarkMode = useCallback((val: boolean) => {
    setDarkModeState(val);
    try {
      localStorage.setItem('pg_theme_dark', String(val));
    } catch {
      // ignore storage access errors
    }
  }, []);

  const recordDocAccess = useCallback((docId: string) => {
    setRecentDocIds((prev) => {
      const next = [docId, ...prev.filter((id) => id !== docId)].slice(0, 8);
      try {
        localStorage.setItem('pg_recent_docs', JSON.stringify(next));
      } catch {
        // ignore storage access errors
      }
      return next;
    });
  }, []);

  // Apply dynamic theme CSS variables and dark class
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (settings.colors && !darkMode) {
      root.style.setProperty('--color-primary', settings.colors.primary);
      root.style.setProperty('--color-secondary', settings.colors.secondary);
      root.style.setProperty('--color-accent', settings.colors.accent);
      root.style.setProperty('--bg-canvas', settings.colors.canvas);
      root.style.setProperty('--bg-surface', settings.colors.surface);
      root.style.setProperty('--text-primary', settings.colors.text);
    } else if (darkMode) {
      root.style.removeProperty('--color-primary');
      root.style.removeProperty('--color-secondary');
      root.style.removeProperty('--color-accent');
      root.style.removeProperty('--bg-canvas');
      root.style.removeProperty('--bg-surface');
      root.style.removeProperty('--text-primary');
    }
    if (settings.fonts) {
      root.style.setProperty('--font-display', `'${settings.fonts.display}', Georgia, serif`);
      root.style.setProperty('--font-body', `'${settings.fonts.body}', system-ui, sans-serif`);
      root.style.setProperty('--font-blog', `'${settings.fonts.blog}', Georgia, serif`);
    }
    if (settings.layout?.borderRadius) {
      root.style.setProperty('--radius-card', settings.layout.borderRadius);
    }
  }, [darkMode, settings]);

  // Update document title & meta tags dynamically from websiteSettings
  useEffect(() => {
    if (settings.seo?.seoTitle) {
      document.title = settings.seo.seoTitle;
    } else if (settings.siteName) {
      document.title = `${settings.siteName} – Academic Website & Educational Portal`;
    }
  }, [settings]);

  const ensureStudentUserRecords = useCallback(
    async (firebaseUser: User, extra?: Partial<StudentProfile>, invitationCode?: string) => {
      if (!firebaseUser.emailVerified && firebaseUser.providerData[0]?.providerId !== 'google.com') {
        return null;
      }
      const email = firebaseUser.email || '';
      if (email.toLowerCase() === ROOT_ADMIN_EMAIL.toLowerCase()) {
        return null;
      }

      const profileRef = doc(db, 'studentProfiles', firebaseUser.uid);
      const userRef = doc(db, 'users', firebaseUser.uid);
      let existingProfile: StudentProfile | null = null;
      try {
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          existingProfile = snap.data() as StudentProfile;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `studentProfiles/${firebaseUser.uid}`);
      }

      if (existingProfile) {
        setStudentProfile(existingProfile);
        return existingProfile;
      }

      // Determine status from registrationPolicy
      const settingsSnap = await getDoc(doc(db, 'websiteSettings', 'global')).catch(() => null);
      const policy =
        settingsSnap && settingsSnap.exists()
          ? (settingsSnap.data() as WebsiteSettings).registrationPolicy
          : settings.registrationPolicy;

      const initialStatus = policy === 'open' ? 'approved' : 'pending';
      const displayName = extra?.fullName || firebaseUser.displayName || email.split('@')[0] || 'Student';

      const newUserDoc = {
        uid: firebaseUser.uid,
        email,
        displayName,
        role: 'student' as const,
        status: initialStatus as 'approved' | 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const newProfile: Record<string, unknown> = {
        uid: firebaseUser.uid,
        email,
        fullName: displayName,
        rollNumber: extra?.rollNumber || '',
        department: extra?.department || 'Electronics & Communication Engineering',
        program: extra?.program || 'B.Tech ECE',
        semester: extra?.semester || '',
        groupIds: [],
        status: initialStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (invitationCode) {
        newProfile.invitationCode = invitationCode;
      }

      try {
        await setDoc(userRef, newUserDoc);
        await setDoc(profileRef, newProfile);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `studentProfiles/${firebaseUser.uid}`);
      }

      const created: StudentProfile = {
        uid: firebaseUser.uid,
        email,
        fullName: displayName,
        rollNumber: extra?.rollNumber || '',
        department: extra?.department || 'Electronics & Communication Engineering',
        program: extra?.program || 'B.Tech ECE',
        semester: extra?.semester || '',
        groupIds: [],
        status: initialStatus,
        ...(invitationCode ? { invitationCode } : {}),
      };
      setStudentProfile(created);
      return created;
    },
    [settings.registrationPolicy]
  );

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsAdmin(false);
        setStudentProfile(null);
        setAuthReady(true);
        return;
      }

      const email = (firebaseUser.email || '').toLowerCase();
      let adminFlag = email === ROOT_ADMIN_EMAIL.toLowerCase() && firebaseUser.emailVerified;

      if (!adminFlag && firebaseUser.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          if (adminSnap.exists()) {
            adminFlag = true;
          }
        } catch {
          adminFlag = false;
        }
      }

      setIsAdmin(adminFlag);

      if (!adminFlag) {
        try {
          const profSnap = await getDoc(doc(db, 'studentProfiles', firebaseUser.uid));
          if (profSnap.exists()) {
            setStudentProfile(profSnap.data() as StudentProfile);
          } else if (firebaseUser.emailVerified) {
            await ensureStudentUserRecords(firebaseUser);
          }
        } catch {
          setStudentProfile(null);
        }
      } else {
        setStudentProfile(null);
      }

      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [ensureStudentUserRecords]);

  const refreshPublicData = useCallback(async () => {
    if (!authReady) return;
    const isRoot = Boolean(user && user.email?.toLowerCase() === ROOT_ADMIN_EMAIL.toLowerCase() && user.emailVerified);
    const verifiedStudent = Boolean(user && user.emailVerified && !isRoot);

    try {
      // 1. Settings
      const settingsSnap = await getDoc(doc(db, 'websiteSettings', 'global'));
      const hasRemoteSettings = settingsSnap.exists();
      if (hasRemoteSettings) {
        const remote = settingsSnap.data() as WebsiteSettings;
        setSettings({ ...DEFAULT_SETTINGS, ...remote });
      } else {
        setSettings(DEFAULT_SETTINGS);
      }

      // 2. Subjects
      const subjQuery = isRoot
        ? collection(db, 'subjects')
        : verifiedStudent
          ? query(
              collection(db, 'subjects'),
              where('status', '==', 'published'),
              where('visibility', 'in', ['public', 'login_required', 'group_restricted'])
            )
          : query(
              collection(db, 'subjects'),
              where('status', '==', 'published'),
              where('visibility', '==', 'public')
            );
      const subjSnap = await getDocs(subjQuery);
      if (!subjSnap.empty) {
        const list = subjSnap.docs.map((d) => d.data() as Subject);
        list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        setSubjects(list);
        setUsingSeedFallback(false);
      } else if (!hasRemoteSettings) {
        setSubjects(SEED_SUBJECTS);
        setUsingSeedFallback(true);
      } else {
        setSubjects([]);
        setUsingSeedFallback(false);
      }

      // 3. Documents
      const docsQuery = isRoot
        ? collection(db, 'documents')
        : verifiedStudent
          ? query(collection(db, 'documents'), where('visibility', 'in', ['public', 'login_required', 'group_restricted']))
          : query(collection(db, 'documents'), where('visibility', '==', 'public'));
      const docsSnap = await getDocs(docsQuery);
      if (!docsSnap.empty) {
        const list = docsSnap.docs.map((d) => d.data() as DocumentItem);
        list.sort((a, b) => (b.uploadDate || '').localeCompare(a.uploadDate || ''));
        setDocuments(list);
      } else if (!hasRemoteSettings) {
        setDocuments(SEED_DOCUMENTS);
      } else {
        setDocuments([]);
      }

      // 4. Blog Posts
      const blogQuery = isRoot
        ? collection(db, 'blogPosts')
        : verifiedStudent
          ? query(
              collection(db, 'blogPosts'),
              where('status', '==', 'published'),
              where('visibility', 'in', ['public', 'login_required'])
            )
          : query(
              collection(db, 'blogPosts'),
              where('status', '==', 'published'),
              where('visibility', '==', 'public')
            );
      const blogSnap = await getDocs(blogQuery);
      if (!blogSnap.empty) {
        const list = blogSnap.docs.map((d) => d.data() as BlogPost);
        list.sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || ''));
        setBlogPosts(list);
      } else if (!hasRemoteSettings) {
        setBlogPosts(SEED_BLOG_POSTS);
      } else {
        setBlogPosts([]);
      }

      // 5. Custom Pages
      const pagesQuery = isRoot
        ? collection(db, 'pages')
        : verifiedStudent
          ? query(
              collection(db, 'pages'),
              where('status', '==', 'published'),
              where('visibility', 'in', ['public', 'login_required'])
            )
          : query(
              collection(db, 'pages'),
              where('status', '==', 'published'),
              where('visibility', '==', 'public')
            );
      const pagesSnap = await getDocs(pagesQuery);
      if (!pagesSnap.empty) {
        const list = pagesSnap.docs.map((d) => d.data() as CmsPage);
        list.sort((a, b) => (a.navOrder ?? 99) - (b.navOrder ?? 99));
        setPages(list);
      } else if (!hasRemoteSettings) {
        setPages(SEED_PAGES);
      } else {
        setPages([]);
      }

      // 6. Announcements
      const annQuery = isRoot
        ? collection(db, 'announcements')
        : verifiedStudent
          ? query(
              collection(db, 'announcements'),
              where('status', '==', 'published'),
              where('visibility', 'in', ['public', 'login_required'])
            )
          : query(
              collection(db, 'announcements'),
              where('status', '==', 'published'),
              where('visibility', '==', 'public')
            );
      const annSnap = await getDocs(annQuery);
      if (!annSnap.empty) {
        const list = annSnap.docs.map((d) => d.data() as Announcement);
        list.sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false));
        setAnnouncements(list);
      } else if (!hasRemoteSettings) {
        setAnnouncements(SEED_ANNOUNCEMENTS);
      } else {
        setAnnouncements([]);
      }

      // 7. Student Groups & Media (for verified/admin users)
      if (isRoot || verifiedStudent) {
        const grpSnap = await getDocs(collection(db, 'studentGroups'));
        if (!grpSnap.empty) {
          setGroups(grpSnap.docs.map((d) => d.data() as StudentGroup));
        }
        const mediaSnap = await getDocs(collection(db, 'mediaLibrary'));
        if (!mediaSnap.empty) {
          setMediaItems(mediaSnap.docs.map((d) => d.data() as MediaItem));
        }
      }

      // 8. Research Publications (never fabricate fallback records)
      try {
        const pubQuery = isRoot
          ? collection(db, 'researchPublications')
          : query(collection(db, 'researchPublications'), where('published', '==', true));
        const pubSnap = await getDocs(pubQuery);
        const pubList = pubSnap.docs.map((d) => d.data() as ResearchPublication);
        pubList.sort((a, b) => {
          if (b.year !== a.year) return b.year - a.year;
          return (b.displayOrder ?? 0) - (a.displayOrder ?? 0);
        });
        setPublications(pubList);
      } catch (pubErr) {
        console.warn('Research publications fetch warning:', pubErr);
        setPublications([]);
      }
    } catch (err) {
      console.warn('Firestore fetch warning (falling back safely if needed):', err);
    }
  }, [authReady, user]);

  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  const seedFirestoreFromStarter = useCallback(async () => {
    if (!isAdmin) throw new Error('Only the administrator can initialize Firestore.');
    const batch = writeBatch(db);

    batch.set(doc(db, 'websiteSettings', 'global'), {
      ...DEFAULT_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    for (const grp of SEED_GROUPS) {
      batch.set(doc(db, 'studentGroups', grp.id), {
        ...grp,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const sub of SEED_SUBJECTS) {
      batch.set(doc(db, 'subjects', sub.id), {
        ...sub,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const dItem of SEED_DOCUMENTS) {
      batch.set(doc(db, 'documents', dItem.id), {
        ...dItem,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const post of SEED_BLOG_POSTS) {
      batch.set(doc(db, 'blogPosts', post.id), {
        ...post,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const page of SEED_PAGES) {
      batch.set(doc(db, 'pages', page.id), {
        ...page,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const ann of SEED_ANNOUNCEMENTS) {
      batch.set(doc(db, 'announcements', ann.id), {
        ...ann,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const media of SEED_MEDIA) {
      batch.set(doc(db, 'mediaLibrary', media.id), {
        ...media,
        createdAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      await refreshPublicData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch-seed');
    }
  }, [isAdmin, refreshPublicData]);

  const signInWithGoogle = useCallback(async () => {
    const res = await signInWithPopup(auth, googleProvider);
    if (res.user.email?.toLowerCase() !== ROOT_ADMIN_EMAIL.toLowerCase()) {
      await ensureStudentUserRecords(res.user);
    }
  }, [ensureStudentUserRecords]);

  const signInEmail = useCallback(async (email: string, password: string) => {
    const res = await signInWithEmailAndPassword(auth, email, password);
    if (!res.user.emailVerified) {
      throw new Error('Please verify your email address before accessing protected resources. A verification link was sent upon registration.');
    }
  }, []);

  const registerStudentEmail = useCallback(
    async (params: {
      fullName: string;
      email: string;
      password: string;
      rollNumber?: string;
      department?: string;
      program?: string;
      semester?: string;
      invitationCode?: string;
    }) => {
      if (settings.registrationPolicy === 'invitation_only' && !params.invitationCode?.trim()) {
        throw new Error('Registration currently requires a valid invitation code from Dr. Prabir Ghosh.');
      }

      const cred = await createUserWithEmailAndPassword(auth, params.email, params.password);
      await updateProfile(cred.user, { displayName: params.fullName });
      await sendEmailVerification(cred.user);

      // Note: Firestore rules enforce email_verified == true on writes; student record is created upon first verified sign-in
      // Save pending profile details locally so first verified login populates roll/department automatically.
      localStorage.setItem(
        `pg_pending_profile_${cred.user.uid}`,
        JSON.stringify({
          fullName: params.fullName,
          rollNumber: params.rollNumber || '',
          department: params.department || 'ECE',
          program: params.program || 'B.Tech ECE',
          semester: params.semester || '',
          invitationCode: params.invitationCode || '',
        })
      );

      // If invitation code was provided and user is verified (unlikely for email/pwd immediately), mark used later
      return { status: 'verification_sent' };
    },
    [settings.registrationPolicy]
  );

  // Hydrate any locally saved registration metadata once email is verified
  useEffect(() => {
    if (!user || !user.emailVerified || isAdmin) return;
    const key = `pg_pending_profile_${user.uid}`;
    const raw = localStorage.getItem(key);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      void ensureStudentUserRecords(user, parsed, parsed.invitationCode).then(async () => {
        if (parsed.invitationCode) {
          try {
            const invSnap = await getDoc(doc(db, 'invitations', parsed.invitationCode));
            if (invSnap.exists() && !invSnap.data().used) {
              await updateDoc(doc(db, 'invitations', parsed.invitationCode), {
                used: true,
                usedByUid: user.uid,
              });
            }
          } catch {
            // ignore invalid invite
          }
        }
        localStorage.removeItem(key);
      });
    } catch {
      localStorage.removeItem(key);
    }
  }, [user, isAdmin, ensureStudentUserRecords]);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setIsAdmin(false);
    setStudentProfile(null);
  }, []);

  const canAccessResource = useCallback(
    (visibility: AccessVisibility, allowedGroupIds?: string[]) => {
      if (isAdmin) return true;
      if (visibility === 'public') return true;
      if (!user || !user.emailVerified) return false;
      if (!studentProfile || studentProfile.status !== 'approved') return false;
      if (visibility === 'login_required') return true;
      if (visibility === 'group_restricted') {
        if (!allowedGroupIds || allowedGroupIds.length === 0) return false;
        return studentProfile.groupIds?.some((gid) => allowedGroupIds.includes(gid)) ?? false;
      }
      return false;
    },
    [isAdmin, user, studentProfile]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      studentProfile,
      settings,
      subjects,
      documents,
      blogPosts,
      pages,
      announcements,
      groups,
      mediaItems,
      publications,
      usingSeedFallback,
      darkMode,
      setDarkMode,
      recentDocIds,
      recordDocAccess,
      refreshPublicData,
      seedFirestoreFromStarter,
      signInWithGoogle,
      signInEmail,
      registerStudentEmail,
      resetPassword,
      logout,
      canAccessResource,
    }),
    [
      user,
      authReady,
      isAdmin,
      studentProfile,
      settings,
      subjects,
      documents,
      blogPosts,
      pages,
      announcements,
      groups,
      mediaItems,
      publications,
      usingSeedFallback,
      darkMode,
      setDarkMode,
      recentDocIds,
      recordDocAccess,
      refreshPublicData,
      seedFirestoreFromStarter,
      signInWithGoogle,
      signInEmail,
      registerStudentEmail,
      resetPassword,
      logout,
      canAccessResource,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

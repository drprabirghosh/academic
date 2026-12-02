export type AccessVisibility = 'public' | 'login_required' | 'group_restricted' | 'admin_only';
export type RegistrationPolicy = 'open' | 'approval_required' | 'invitation_only';
export type ThemePresetKey =
  | 'academic-blue'
  | 'minimal-white'
  | 'modern-slate'
  | 'dark-academic'
  | 'teal-professional';

export interface SeoMetadata {
  seoTitle?: string;
  metaDescription?: string;
  keywords?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  noIndex?: boolean;
  includeInSitemap?: boolean;
}

export interface AdminRecord {
  uid: string;
  email: string;
  name: string;
  role: 'admin' | 'editor';
  createdAt?: unknown;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'student';
  status: 'approved' | 'pending' | 'disabled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentProfile {
  uid: string;
  email: string;
  fullName: string;
  rollNumber?: string;
  department?: string;
  program?: string;
  semester?: string;
  groupIds: string[];
  status: 'approved' | 'pending' | 'rejected' | 'disabled';
  invitationCode?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentGroup {
  id: string;
  name: string;
  code: string;
  description?: string;
  academicYear?: string;
  semester?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentInvitation {
  id: string;
  code: string;
  email?: string;
  groupId?: string;
  used: boolean;
  usedByUid?: string;
  createdAt?: unknown;
}

export interface SubjectTopic {
  id: string;
  title: string;
  summary?: string;
  duration?: string;
}

export interface SubjectUnit {
  id: string;
  unitNumber: number;
  title: string;
  description: string;
  topics: SubjectTopic[];
}

export interface SubjectSection {
  id: string;
  title: string;
  type: 'text' | 'books' | 'links' | 'syllabus' | 'lab' | 'custom';
  content: string;
  visible: boolean;
  order: number;
  items?: { label: string; url?: string; detail?: string }[];
}

export interface Subject {
  id: string;
  title: string;
  slug: string;
  code: string;
  category?: string;
  description?: string;
  program?: string;
  semester?: string;
  academicYear?: string;
  syllabus?: string;
  iconName?: string;
  thumbnailUrl?: string;
  visibility: AccessVisibility;
  allowedGroupIds?: string[];
  featured?: boolean;
  order?: number;
  status: 'published' | 'draft';
  units?: SubjectUnit[];
  sections?: SubjectSection[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DocumentItem {
  id: string;
  title: string;
  description?: string;
  subjectId: string;
  subjectName?: string;
  unitTitle?: string;
  topic?: string;
  lectureNumber?: string;
  academicYear?: string;
  semester?: string;
  documentType:
    | 'Lecture Notes'
    | 'Presentation'
    | 'Assignment'
    | 'Question Bank'
    | 'Lab Manual'
    | 'Syllabus'
    | 'Reference Material';
  fileName: string;
  fileExt?: string;
  mimeType?: string;
  fileSize?: number;
  storagePath?: string;
  downloadUrl?: string;
  hasInlineBlob?: boolean;
  isSamplePlaceholder?: boolean;
  thumbnailUrl?: string;
  tags?: string[];
  featured?: boolean;
  visibility: AccessVisibility;
  allowDownload: boolean;
  allowedGroupIds?: string[];
  uploadDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  excerpt?: string;
  content: string;
  category: string;
  tags?: string[];
  featuredImage?: string;
  featuredImageAlt?: string;
  authorName?: string;
  readingTimeMinutes?: number;
  status: 'published' | 'draft' | 'scheduled' | 'archived';
  visibility: 'public' | 'login_required' | 'admin_only';
  featured?: boolean;
  allowComments?: boolean;
  isSampleDemo?: boolean;
  seo?: SeoMetadata;
  publishedDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BlogComment {
  id: string;
  postId: string;
  authorUid: string;
  authorName: string;
  content: string;
  status: 'approved' | 'hidden';
  createdAt?: unknown;
}

export interface PageBlock {
  id: string;
  type: 'heading' | 'text' | 'image' | 'button' | 'table' | 'video' | 'document' | 'divider';
  title?: string;
  content?: string;
  url?: string;
  alt?: string;
  label?: string;
  rows?: string[][];
  documentId?: string;
}

export interface CmsPage {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  template: 'standard' | 'wide' | 'academic' | 'resource';
  blocks?: PageBlock[];
  visibility: AccessVisibility;
  allowedGroupIds?: string[];
  showInNav?: boolean;
  navOrder?: number;
  parentSlug?: string;
  status: 'published' | 'draft';
  seo?: SeoMetadata;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  subjectId?: string;
  subjectName?: string;
  linkUrl?: string;
  linkLabel?: string;
  visibility: AccessVisibility;
  allowedGroupIds?: string[];
  pinned?: boolean;
  status: 'published' | 'draft';
  publishedDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HomepageSectionConfig {
  id: string;
  type: 'hero' | 'highlights' | 'announcements' | 'subjects' | 'notes' | 'blog' | 'newsletter';
  title: string;
  subtitle?: string;
  visible: boolean;
  order: number;
}

export interface BiographySection {
  id: string;
  title: string;
  category:
    | 'biography'
    | 'qualifications'
    | 'phd'
    | 'research'
    | 'teaching'
    | 'publications'
    | 'memberships'
    | 'awards'
    | 'projects'
    | 'conferences'
    | 'activities';
  content: string;
  items?: { heading: string; subheading?: string; period?: string; detail?: string }[];
  visible: boolean;
  order: number;
}

export interface WebsiteSettings {
  id: string;
  siteName: string;
  tagline?: string;
  description?: string;
  logoUrl?: string;
  faviconUrl?: string;
  themePreset?: ThemePresetKey;
  colors?: {
    primary: string;
    secondary: string;
    accent: string;
    canvas: string;
    surface: string;
    text: string;
  };
  fonts?: {
    display: string;
    body: string;
    blog: string;
  };
  layout?: {
    maxWidth: '1100px' | '1240px' | '1400px';
    borderRadius: '0.25rem' | '0.5rem' | '0.75rem';
    cardStyle: 'bordered' | 'elevated';
  };
  darkModeDefault?: boolean;
  hero?: {
    designation: string;
    headline: string;
    subtitle: string;
    welcomeMessage: string;
    profileImageUrl: string;
    bannerImageUrl: string;
    primaryButtonText: string;
    primaryButtonLink: string;
    secondaryButtonText: string;
    secondaryButtonLink: string;
    highlights: { label: string; value: string; context: string }[];
  };
  homepageSections?: HomepageSectionConfig[];
  biography?: {
    isPlaceholderNoticeVisible: boolean;
    cvUrl?: string;
    cvFileName?: string;
    cvIsPlaceholder?: boolean;
    sections: BiographySection[];
  };
  contactInfo?: {
    department: string;
    institution: string;
    officeLocation: string;
    officeHours: string;
    publicEmail?: string;
    showPublicEmail: boolean;
    phone?: string;
    showPhone: boolean;
  };
  socialLinks?: {
    linkedin?: string;
    googleScholar?: string;
    orcid?: string;
    researchGate?: string;
    webOfScience?: string;
    ieee?: string;
    github?: string;
    youtube?: string;
    twitter?: string;
    facebook?: string;
    instagram?: string;
  };
  footer?: {
    copyrightText: string;
    disclaimerText: string;
    quickLinks: { label: string; to: string }[];
  };
  registrationPolicy: RegistrationPolicy;
  seo?: SeoMetadata;
  updatedAt?: unknown;
}

export interface MediaItem {
  id: string;
  title: string;
  altText?: string;
  description?: string;
  category?: string;
  url: string;
  storagePath?: string;
  mimeType?: string;
  sizeBytes?: number;
  createdAt?: unknown;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  status: 'active' | 'unsubscribed';
  createdAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'archived';
  createdAt?: unknown;
}

export type PublicationCategory = 'journals' | 'conferences' | 'bookChapters' | 'patents';

export type PatentStatus = 'Filed' | 'Published' | 'Granted' | 'Other';

export interface ResearchPublication {
  id: string;
  category: PublicationCategory;
  title: string;
  authors: string[];
  publicationName?: string;
  bookTitle?: string;
  editors?: string[];
  publisher?: string;
  year: number;
  volume?: string;
  issue?: string;
  pages?: string;
  articleNumber?: string;
  chapterNumber?: string;
  conferenceLocation?: string;
  conferenceDates?: string;
  onlineDate?: string;
  doi?: string;
  isbn?: string;
  issn?: string;
  patentNumber?: string;
  applicationNumber?: string;
  patentAuthority?: string;
  filingDate?: string;
  publicationDate?: string;
  grantDate?: string;
  patentStatus?: PatentStatus;
  referenceText: string;
  publisherUrl?: string;
  notes?: string;
  metadataSource?: 'crossref' | 'datacite' | 'manual';
  published: boolean;
  displayOrder?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}


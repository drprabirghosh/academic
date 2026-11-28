import {
  Announcement,
  BlogPost,
  CmsPage,
  DocumentItem,
  MediaItem,
  StudentGroup,
  Subject,
  ThemePresetKey,
  WebsiteSettings,
} from '../types';

export const THEME_PRESETS: Record<
  ThemePresetKey,
  {
    label: string;
    description: string;
    colors: NonNullable<WebsiteSettings['colors']>;
    darkModeDefault: boolean;
  }
> = {
  'academic-blue': {
    label: 'Academic Blue',
    description: 'Deep navy institutional authority with crisp slate paper.',
    colors: {
      primary: '#0f2a4a',
      secondary: '#334155',
      accent: '#1e40af',
      canvas: '#f8fafc',
      surface: '#ffffff',
      text: '#0f172a',
    },
    darkModeDefault: false,
  },
  'minimal-white': {
    label: 'Minimal White',
    description: 'Clean gallery white with obsidian ink and subtle gray dividers.',
    colors: {
      primary: '#111827',
      secondary: '#4b5563',
      accent: '#2563eb',
      canvas: '#ffffff',
      surface: '#f9fafb',
      text: '#111827',
    },
    darkModeDefault: false,
  },
  'modern-slate': {
    label: 'Modern Slate',
    description: 'Cool architectural stone and steel-blue editorial contrast.',
    colors: {
      primary: '#1e293b',
      secondary: '#475569',
      accent: '#0f766e',
      canvas: '#f1f5f9',
      surface: '#ffffff',
      text: '#0f172a',
    },
    darkModeDefault: false,
  },
  'dark-academic': {
    label: 'Dark Academic',
    description: 'Midnight slate study surface with crisp ice-blue accents.',
    colors: {
      primary: '#e2e8f0',
      secondary: '#94a3b8',
      accent: '#38bdf8',
      canvas: '#0b1120',
      surface: '#111827',
      text: '#f1f5f9',
    },
    darkModeDefault: true,
  },
  'teal-professional': {
    label: 'Teal Professional',
    description: 'Engineering laboratory teal paired with clean alabaster paper.',
    colors: {
      primary: '#134e4a',
      secondary: '#334155',
      accent: '#0d9488',
      canvas: '#f8fafc',
      surface: '#ffffff',
      text: '#0f172a',
    },
    darkModeDefault: false,
  },
};

export const DEFAULT_SETTINGS: WebsiteSettings = {
  id: 'global',
  siteName: 'Dr. Prabir Ghosh',
  tagline: 'Assistant Professor · Electronics & Communication Engineering',
  description:
    'Academic portal, lecture notes repository, and educational essays on Control Systems, Wireless Communication, Mobile Networks, and IoT.',
  themePreset: 'academic-blue',
  colors: THEME_PRESETS['academic-blue'].colors,
  fonts: {
    display: 'Fraunces',
    body: 'Plus Jakarta Sans',
    blog: 'Lora',
  },
  layout: {
    maxWidth: '1240px',
    borderRadius: '0.5rem',
    cardStyle: 'bordered',
  },
  darkModeDefault: false,
  hero: {
    designation: 'Assistant Professor · Department of Electronics & Communication Engineering',
    headline: 'Advancing Control Systems, Wireless Networks & Embedded IoT Education',
    subtitle: 'Dr. Prabir Ghosh — Faculty Portal, Teaching Repository & Research Notes',
    welcomeMessage:
      'Welcome to my academic portal. Here you will find structured course syllabi, daily lecture notes, laboratory manuals, and technical essays designed to bridge mathematical foundations with practical engineering systems.',
    profileImageUrl: '/src/assets/images/faculty_portrait_prabir_1795683086257.jpg',
    bannerImageUrl: '/src/assets/images/hero_ece_lab_1795683086412.jpg',
    primaryButtonText: 'Explore Teaching Resources',
    primaryButtonLink: '/teaching',
    secondaryButtonText: 'Academic Biography',
    secondaryButtonLink: '/biography',
    highlights: [
      {
        label: 'Core Teaching Domains',
        value: '5+ Subjects',
        context: 'Control Systems, 4G/5G Mobile Networks, IoT & RF',
      },
      {
        label: 'Lecture Repository',
        value: 'Unit-Wise Notes',
        context: 'Structured PDFs, slides, lab manuals & question banks',
      },
      {
        label: 'Research Focus',
        value: 'ECE & Wireless',
        context: 'Feedback control, wireless channels & smart IoT nodes',
      },
      {
        label: 'Student Access',
        value: 'Role-Protected',
        context: 'Public previews and cohort-verified course packs',
      },
    ],
  },
  homepageSections: [
    { id: 'sec-hero', type: 'hero', title: 'Faculty Introduction', visible: true, order: 1 },
    { id: 'sec-highlights', type: 'highlights', title: 'Academic Focus', visible: true, order: 2 },
    { id: 'sec-announcements', type: 'announcements', title: 'Latest Announcements', visible: true, order: 3 },
    { id: 'sec-subjects', type: 'subjects', title: 'Teaching Subjects & Courses', visible: true, order: 4 },
    { id: 'sec-notes', type: 'notes', title: 'Recent Lecture Notes', visible: true, order: 5 },
    { id: 'sec-blog', type: 'blog', title: 'Educational Blog & Tutorials', visible: true, order: 6 },
    { id: 'sec-newsletter', type: 'newsletter', title: 'Academic Dispatch', visible: true, order: 7 },
  ],
  biography: {
    isPlaceholderNoticeVisible: true,
    cvIsPlaceholder: true,
    cvFileName: 'Dr_Prabir_Ghosh_CV_Placeholder.pdf',
    sections: [
      {
        id: 'bio-overview',
        title: 'Academic Biography (Placeholder)',
        category: 'biography',
        visible: true,
        order: 1,
        content:
          'Dr. Prabir Ghosh serves as an Assistant Professor in Electronics and Communication Engineering at a private engineering college. His academic work focuses on undergraduate and postgraduate instruction across Control Systems, Mobile Communication and Networks, Wireless Communication, and Internet of Things architectures.\n\nNote: This biography text is pre-populated placeholder content. You can customize every paragraph, degree, publication, and membership directly from the Admin Dashboard.',
      },
      {
        id: 'bio-qualifications',
        title: 'Academic Qualifications (Placeholder)',
        category: 'qualifications',
        visible: true,
        order: 2,
        content: 'Formal academic degrees and engineering credentials (replace with verified institutional details):',
        items: [
          {
            heading: 'Ph.D. in Electronics and Communication Engineering',
            subheading: 'University / Institute Name (Placeholder)',
            period: 'Year (Placeholder)',
            detail: 'Doctoral research focused on wireless communication systems and networked control.',
          },
          {
            heading: 'M.Tech. in Communication Engineering / Signal Processing',
            subheading: 'University / Institute Name (Placeholder)',
            period: 'Year (Placeholder)',
            detail: 'Postgraduate specialization in wireless networks and embedded electronics.',
          },
          {
            heading: 'B.Tech. / B.E. in Electronics and Communication Engineering',
            subheading: 'University / Institute Name (Placeholder)',
            period: 'Year (Placeholder)',
            detail: 'Undergraduate foundational engineering degree.',
          },
        ],
      },
      {
        id: 'bio-research',
        title: 'Research Interests',
        category: 'research',
        visible: true,
        order: 3,
        content:
          'Primary areas of academic study, laboratory mentoring, and interdisciplinary engineering exploration:',
        items: [
          { heading: 'Control Systems & Networked Feedback', detail: 'Stability analysis, PID tuning, state-space modeling, and discrete-time control.' },
          { heading: 'Mobile Communication & Cellular Networks', detail: '4G LTE, 5G NR architecture, handover management, and spectrum efficiency.' },
          { heading: 'Internet of Things (IoT) Systems', detail: 'Low-power sensor nodes, LPWAN/LoRaWAN, MQTT telemetry, and edge instrumentation.' },
          { heading: 'Wireless Propagation & Antennas', detail: 'Multipath fading models, MIMO diversity, and microstrip patch antennas.' },
        ],
      },
      {
        id: 'bio-teaching',
        title: 'Teaching & Academic Experience (Placeholder)',
        category: 'teaching',
        visible: true,
        order: 4,
        content: 'Academic appointments and instructional responsibilities:',
        items: [
          {
            heading: 'Assistant Professor, Dept. of Electronics & Communication Engineering',
            subheading: 'Private Engineering College (Placeholder)',
            period: 'Present',
            detail: 'Teaching Control Systems, Mobile Communication, IoT, Wireless Communication, and supervising final-year B.Tech capstone projects.',
          },
        ],
      },
      {
        id: 'bio-publications',
        title: 'Research Publications (Placeholder)',
        category: 'publications',
        visible: true,
        order: 5,
        content:
          'No fabricated publications are listed here. Use the Admin Dashboard → Biography & CV editor to add your verified peer-reviewed journal articles, IEEE conference papers, book chapters, and patents with DOI links.',
        items: [
          {
            heading: '[Sample Entry] Journal / Conference Paper Title Placeholder',
            subheading: 'Author List · Journal or IEEE Conference Name',
            period: 'Year · DOI Placeholder',
            detail: 'Replace this entry with your actual published work from Google Scholar or ORCID.',
          },
        ],
      },
      {
        id: 'bio-memberships',
        title: 'Professional Memberships & Activities (Placeholder)',
        category: 'memberships',
        visible: true,
        order: 6,
        content: 'Professional engineering societies and academic service roles:',
        items: [
          {
            heading: 'IEEE Member (Placeholder)',
            subheading: 'Institute of Electrical and Electronics Engineers',
            detail: 'Update with your IEEE Membership ID, Communications Society affiliation, or reviewer roles.',
          },
        ],
      },
      {
        id: 'bio-awards',
        title: 'Awards, Projects & Recognitions (Placeholder)',
        category: 'awards',
        visible: true,
        order: 7,
        content:
          'Add funded research grants, faculty awards, FDP certifications, and invited technical talks via the Admin Dashboard.',
      },
    ],
  },
  contactInfo: {
    department: 'Department of Electronics & Communication Engineering',
    institution: 'Engineering Faculty Office (Configure in Admin Settings)',
    officeLocation: 'Academic Block, Faculty Room (Placeholder)',
    officeHours: 'Monday – Friday · 10:00 AM – 4:30 PM (By Appointment)',
    publicEmail: 'contact@example.edu',
    showPublicEmail: false,
    phone: '',
    showPhone: false,
  },
  socialLinks: {
    linkedin: 'https://linkedin.com',
    googleScholar: 'https://scholar.google.com',
    orcid: 'https://orcid.org',
    researchGate: 'https://www.researchgate.net',
    webOfScience: 'https://www.webofscience.com',
    ieee: 'https://www.ieee.org',
    github: 'https://github.com',
    youtube: '',
    twitter: '',
    facebook: '',
    instagram: '',
  },
  footer: {
    copyrightText: '© 2026 Dr. Prabir Ghosh. All academic materials are provided for educational use.',
    disclaimerText:
      'Starter academic content includes clearly labeled placeholder biography details and demonstration articles customizable from the Admin Dashboard.',
    quickLinks: [
      { label: 'Home', to: '/' },
      { label: 'Biography', to: '/biography' },
      { label: 'Teaching Resources', to: '/teaching' },
      { label: 'Lecture Repository', to: '/repository' },
      { label: 'Educational Blog', to: '/blog' },
      { label: 'Contact', to: '/contact' },
    ],
  },
  registrationPolicy: 'approval_required',
  seo: {
    seoTitle: 'Dr. Prabir Ghosh – Academic Website & Educational Portal',
    metaDescription:
      'Official academic website, lecture notes repository, and educational blog of Dr. Prabir Ghosh, Assistant Professor in Electronics and Communication Engineering.',
    keywords:
      'Dr. Prabir Ghosh, Control Systems, Mobile Communication, IoT, Wireless Communication, ECE Lecture Notes',
    includeInSitemap: true,
  },
};

export const SEED_GROUPS: StudentGroup[] = [
  {
    id: 'grp_ece_sem5',
    name: 'B.Tech ECE — Semester V',
    code: 'ECE-SEM5',
    description: 'Undergraduate students enrolled in Control Systems and Core ECE courses.',
    academicYear: '2026–27',
    semester: 'Semester V',
  },
  {
    id: 'grp_ece_sem6',
    name: 'B.Tech ECE — Semester VI',
    code: 'ECE-SEM6',
    description: 'Undergraduate cohort for Wireless Communication and Mobile Networks.',
    academicYear: '2026–27',
    semester: 'Semester VI',
  },
  {
    id: 'grp_ece_sem7',
    name: 'B.Tech ECE — Semester VII (IoT)',
    code: 'ECE-SEM7-IOT',
    description: 'Final-year students enrolled in Internet of Things & Embedded Projects.',
    academicYear: '2026–27',
    semester: 'Semester VII',
  },
];

export const SEED_SUBJECTS: Subject[] = [
  {
    id: 'sub_control_systems',
    title: 'Control Systems',
    slug: 'control-systems',
    code: 'EC-501',
    category: 'Core ECE',
    description:
      'Mathematical modeling of linear time-invariant systems, block diagram reduction, time-domain response, Routh-Hurwitz stability, root locus, Bode/Nyquist frequency analysis, and state-space representation.',
    program: 'B.Tech ECE',
    semester: 'Semester V',
    academicYear: '2026–27',
    syllabus:
      'Module 1: Open & closed-loop systems, transfer functions, signal flow graphs (Mason’s Gain Formula).\nModule 2: Time response of 1st & 2nd order systems, steady-state error constants, PID controllers.\nModule 3: Stability via Routh-Hurwitz criterion & Root Locus techniques.\nModule 4: Frequency response — Bode plots, Polar plots, Nyquist stability criterion.\nModule 5: State variable modeling, controllability & observability.',
    iconName: 'Sliders',
    thumbnailUrl: '/src/assets/images/blog_control_systems_1795683086676.jpg',
    visibility: 'public',
    allowedGroupIds: ['grp_ece_sem5'],
    featured: true,
    order: 1,
    status: 'published',
    units: [
      {
        id: 'u_cs_1',
        unitNumber: 1,
        title: 'System Modeling & Transfer Functions',
        description: 'Laplace domain modeling of electrical, mechanical, and electromechanical systems.',
        topics: [
          { id: 't_cs_1a', title: 'Open-Loop vs Closed-Loop Feedback Topologies', duration: '2 Lectures' },
          { id: 't_cs_1b', title: 'Block Diagram Algebra & Signal Flow Graphs', duration: '3 Lectures' },
        ],
      },
      {
        id: 'u_cs_2',
        unitNumber: 2,
        title: 'Time-Domain Response & Stability',
        description: 'Transient specifications, damping ratio, natural frequency, and Routh arrays.',
        topics: [
          { id: 't_cs_2a', title: 'Second-Order Underdamped Step Response', duration: '2 Lectures' },
          { id: 't_cs_2b', title: 'Routh-Hurwitz Criterion & Special Cases', duration: '2 Lectures' },
        ],
      },
      {
        id: 'u_cs_3',
        unitNumber: 3,
        title: 'Frequency Domain & State Space',
        description: 'Bode magnitude/phase margins, Nyquist contours, and state transition matrices.',
        topics: [
          { id: 't_cs_3a', title: 'Gain Margin & Phase Margin on Bode Plots', duration: '3 Lectures' },
          { id: 't_cs_3b', title: 'State-Space Controllability & Observability', duration: '3 Lectures' },
        ],
      },
    ],
    sections: [
      {
        id: 'sec_cs_books',
        title: 'Recommended Reference Textbooks',
        type: 'books',
        visible: true,
        order: 1,
        content: 'Standard textbooks used for problem sets and derivations:',
        items: [
          { label: 'Modern Control Engineering — Katsuhiko Ogata', detail: 'Pearson Education (5th Edition)' },
          { label: 'Control Systems Engineering — Norman S. Nise', detail: 'Wiley (8th Edition)' },
          { label: 'Automatic Control Systems — Benjamin C. Kuo', detail: 'Wiley' },
        ],
      },
      {
        id: 'sec_cs_links',
        title: 'Simulation & External Links',
        type: 'links',
        visible: true,
        order: 2,
        content: 'Interactive laboratory tools and open-source simulation references:',
        items: [
          { label: 'Control Tutorials for MATLAB & Simulink (CTMS)', url: 'https://ctms.engin.umich.edu/', detail: 'University of Michigan interactive step-response guides' },
        ],
      },
    ],
  },
  {
    id: 'sub_mobile_comm',
    title: 'Mobile Communication and Networks',
    slug: 'mobile-communication-and-networks',
    code: 'EC-602',
    category: 'Communication Engineering',
    description:
      'Cellular system architecture, frequency reuse, co-channel interference, GSM/UMTS/LTE/5G NR air interfaces, mobility management, handover protocols, and multiple access schemes.',
    program: 'B.Tech ECE',
    semester: 'Semester VI',
    academicYear: '2026–27',
    syllabus:
      'Module 1: Cellular concept, cluster size, frequency reuse, trunking & Grade of Service (Erlang-B/C).\nModule 2: Mobile radio propagation, path loss, shadowing, and small-scale fading.\nModule 3: Multiple access — FDMA, TDMA, CDMA, OFDMA & SC-FDMA.\nModule 4: GSM, GPRS, UMTS, and 4G LTE EPC architecture.\nModule 5: 5G New Radio (NR), network slicing, and massive MIMO.',
    iconName: 'Radio',
    thumbnailUrl: '/src/assets/images/hero_ece_lab_1795683086412.jpg',
    visibility: 'public',
    allowedGroupIds: ['grp_ece_sem6'],
    featured: true,
    order: 2,
    status: 'published',
    units: [
      {
        id: 'u_mc_1',
        unitNumber: 1,
        title: 'Cellular Fundamentals & Trunking',
        description: 'Hexagonal cell geometry, co-channel reuse ratio, and Erlang capacity planning.',
        topics: [
          { id: 't_mc_1a', title: 'Cluster Size N = i² + ij + j² & Co-Channel Interference', duration: '2 Lectures' },
          { id: 't_mc_1b', title: 'Cell Splitting, Sectoring & Erlang Blocking', duration: '2 Lectures' },
        ],
      },
      {
        id: 'u_mc_2',
        unitNumber: 2,
        title: 'Multiple Access & 4G/5G Architectures',
        description: 'OFDM resource blocks, MIMO spatial multiplexing, and 5G core slicing.',
        topics: [
          { id: 't_mc_2a', title: 'OFDMA Downlink & Resource Grid Allocation', duration: '3 Lectures' },
          { id: 't_mc_2b', title: '5G Service-Based Architecture (SBA)', duration: '2 Lectures' },
        ],
      },
    ],
    sections: [
      {
        id: 'sec_mc_books',
        title: 'Reference Books',
        type: 'books',
        visible: true,
        order: 1,
        content: 'Core reference texts:',
        items: [
          { label: 'Wireless Communications: Principles & Practice — T. S. Rappaport', detail: 'Pearson' },
          { label: 'Mobile Communications — Jochen Schiller', detail: 'Addison-Wesley' },
        ],
      },
    ],
  },
  {
    id: 'sub_iot',
    title: 'Internet of Things',
    slug: 'internet-of-things',
    code: 'EC-701',
    category: 'Embedded & IoT',
    description:
      'End-to-end IoT engineering covering smart sensors, microcontroller interfacing (ESP32/ARM), short-range & LPWAN protocols (BLE, Zigbee, LoRaWAN, NB-IoT), MQTT/CoAP messaging, and cloud telemetry.',
    program: 'B.Tech ECE',
    semester: 'Semester VII',
    academicYear: '2026–27',
    syllabus:
      'Module 1: IoT architectural layers, smart objects, sensors & actuators.\nModule 2: Embedded hardware platforms, ADC sampling, I2C/SPI/UART buses.\nModule 3: IoT connectivity — IEEE 802.15.4, BLE, LoRaWAN, NB-IoT.\nModule 4: Application protocols — MQTT, CoAP, HTTP/REST & security.\nModule 5: Edge analytics and smart engineering case studies.',
    iconName: 'Cpu',
    thumbnailUrl: '/src/assets/images/blog_wireless_iot_1795683086973.jpg',
    visibility: 'public',
    allowedGroupIds: ['grp_ece_sem7'],
    featured: true,
    order: 3,
    status: 'published',
    units: [
      {
        id: 'u_iot_1',
        unitNumber: 1,
        title: 'IoT Sensing & Hardware Interfaces',
        description: 'Signal conditioning, low-power sleep cycles, and serial bus protocols.',
        topics: [
          { id: 't_iot_1a', title: 'I2C, SPI & UART Timing for Sensor Nodes', duration: '2 Lectures' },
          { id: 't_iot_1b', title: 'Power Budgeting for Battery-Operated Nodes', duration: '2 Lectures' },
        ],
      },
      {
        id: 'u_iot_2',
        unitNumber: 2,
        title: 'LPWAN & Application Messaging Protocols',
        description: 'Chirp spread spectrum in LoRa and publish-subscribe brokers in MQTT.',
        topics: [
          { id: 't_iot_2a', title: 'MQTT QoS Levels 0, 1, 2 & Broker Security', duration: '2 Lectures' },
          { id: 't_iot_2b', title: 'LoRaWAN Spreading Factors & Link Budget', duration: '2 Lectures' },
        ],
      },
    ],
    sections: [
      {
        id: 'sec_iot_books',
        title: 'Reference Books',
        type: 'books',
        visible: true,
        order: 1,
        content: 'Recommended study texts:',
        items: [
          { label: 'Internet of Things: A Hands-On Approach — Arshdeep Bahga & Vijay Madisetti', detail: 'Universities Press' },
          { label: 'IoT Fundamentals — David Hanes et al.', detail: 'Cisco Press' },
        ],
      },
    ],
  },
  {
    id: 'sub_wireless_comm',
    title: 'Wireless Communication',
    slug: 'wireless-communication',
    code: 'EC-604',
    category: 'Communication Engineering',
    description:
      'Radio propagation models, multipath fading channels, Doppler spread, coherence bandwidth, diversity combining, equalization, spread spectrum, and MIMO wireless capacity.',
    program: 'B.Tech ECE',
    semester: 'Semester VI',
    academicYear: '2026–27',
    syllabus:
      'Module 1: Large-scale path loss, Okumura-Hata & log-normal shadowing.\nModule 2: Small-scale Rayleigh & Rician fading, delay spread & coherence time.\nModule 3: Diversity techniques — MRC, EGC, Selection Combining & RAKE receivers.\nModule 4: MIMO channel capacity & Alamouti space-time block coding.',
    iconName: 'Wifi',
    thumbnailUrl: '/src/assets/images/hero_ece_lab_1795683086412.jpg',
    visibility: 'login_required',
    allowedGroupIds: ['grp_ece_sem6'],
    featured: true,
    order: 4,
    status: 'published',
    units: [
      {
        id: 'u_wc_1',
        unitNumber: 1,
        title: 'Multipath Fading & Channel Characterization',
        description: 'Impulse response modeling, RMS delay spread, and Doppler spectrum.',
        topics: [
          { id: 't_wc_1a', title: 'Flat vs Frequency-Selective Fading Regimes', duration: '2 Lectures' },
          { id: 't_wc_1b', title: 'Maximal Ratio Combining (MRC) SNR Gain', duration: '2 Lectures' },
        ],
      },
    ],
    sections: [
      {
        id: 'sec_wc_note',
        title: 'Student Access Notice',
        type: 'text',
        visible: true,
        order: 1,
        content:
          'This course demonstrates student-login protected access control. Approved students signed in via the Student Portal can access all unit materials and problem sets.',
      },
    ],
  },
  {
    id: 'sub_ece_core',
    title: 'Electronics and Communication Engineering',
    slug: 'electronics-and-communication-engineering',
    code: 'EC-301',
    category: 'Core ECE',
    description:
      'Foundational analog & digital electronics, semiconductor devices, operational amplifiers, modulation theory (AM/FM/PSK/QAM), and laboratory instrumentation.',
    program: 'B.Tech ECE',
    semester: 'Semester III',
    academicYear: '2026–27',
    syllabus:
      'Module 1: Semiconductor diodes, BJT/MOSFET small-signal models.\nModule 2: Operational amplifier circuits, active filters, oscillators.\nModule 3: Analog & digital modulation techniques and noise performance.',
    iconName: 'CircuitBoard',
    visibility: 'public',
    allowedGroupIds: [],
    featured: false,
    order: 5,
    status: 'published',
    units: [
      {
        id: 'u_ece_1',
        unitNumber: 1,
        title: 'Semiconductor Amplifiers & Op-Amps',
        description: 'Biasing stability, frequency response, and feedback amplifier topologies.',
        topics: [
          { id: 't_ece_1a', title: 'MOSFET Common-Source Small-Signal Gain', duration: '2 Lectures' },
        ],
      },
    ],
    sections: [],
  },
  {
    id: 'sub_other_topics',
    title: 'Other Engineering Topics',
    slug: 'other-engineering-topics',
    code: 'EC-ELEC',
    category: 'Electives & Seminars',
    description:
      'Special engineering seminars, technical project methodology, antenna measurement workshops, and academic career guidance resources.',
    program: 'Elective / All Semesters',
    semester: 'All Semesters',
    academicYear: '2026–27',
    syllabus:
      'Seminar modules covering PCB layout best practices, RF test bench safety, LaTeX technical report writing, and undergraduate research methodology.',
    iconName: 'BookOpen',
    visibility: 'public',
    allowedGroupIds: [],
    featured: false,
    order: 6,
    status: 'published',
    units: [
      {
        id: 'u_other_1',
        unitNumber: 1,
        title: 'Academic Writing & Capstone Project Design',
        description: 'Structuring IEEE-format project reports and experimental validation.',
        topics: [
          { id: 't_other_1a', title: 'Writing Technical Abstracts & Literature Reviews', duration: '1 Seminar' },
        ],
      },
    ],
    sections: [],
  },
];

export const SEED_DOCUMENTS: DocumentItem[] = [
  {
    id: 'doc_sample_cs_01',
    title: 'Sample Entry: Lecture 01 — Block Diagram Reduction & Signal Flow Graphs',
    description:
      'Demonstration placeholder card showing how daily lecture notes appear once uploaded via the Admin Dashboard. Replace with your actual PDF or slide deck.',
    subjectId: 'sub_control_systems',
    subjectName: 'Control Systems',
    unitTitle: 'Unit 1: System Modeling & Transfer Functions',
    topic: 'Mason’s Gain Formula',
    lectureNumber: 'Lecture 01',
    academicYear: '2026–27',
    semester: 'Semester V',
    documentType: 'Lecture Notes',
    fileName: 'Sample_Control_Systems_L01.pdf',
    fileExt: 'PDF',
    mimeType: 'application/pdf',
    fileSize: 0,
    isSamplePlaceholder: true,
    hasInlineBlob: false,
    tags: ['Control Systems', 'Signal Flow', 'Placeholder'],
    featured: true,
    visibility: 'public',
    allowDownload: true,
    allowedGroupIds: ['grp_ece_sem5'],
    uploadDate: '2026-11-20',
  },
  {
    id: 'doc_sample_mc_02',
    title: 'Sample Entry: Cellular Frequency Reuse & Co-Channel Interference',
    description:
      'Demonstration placeholder entry for Mobile Communication and Networks. Upload your real lecture PDF or PPTX in Admin → Documents.',
    subjectId: 'sub_mobile_comm',
    subjectName: 'Mobile Communication and Networks',
    unitTitle: 'Unit 1: Cellular Fundamentals & Trunking',
    topic: 'Cluster Geometry',
    lectureNumber: 'Lecture 04',
    academicYear: '2026–27',
    semester: 'Semester VI',
    documentType: 'Presentation',
    fileName: 'Sample_Cellular_Reuse_Slides.pptx',
    fileExt: 'PPTX',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    fileSize: 0,
    isSamplePlaceholder: true,
    hasInlineBlob: false,
    tags: ['Cellular', '5G', 'Placeholder'],
    featured: true,
    visibility: 'public',
    allowDownload: true,
    allowedGroupIds: ['grp_ece_sem6'],
    uploadDate: '2026-11-22',
  },
  {
    id: 'doc_sample_iot_03',
    title: 'Sample Entry: ESP32 & LoRaWAN Sensor Node Lab Manual',
    description:
      'Demonstration placeholder lab manual entry restricted to authenticated students to showcase role-based repository access control.',
    subjectId: 'sub_iot',
    subjectName: 'Internet of Things',
    unitTitle: 'Unit 2: LPWAN & Application Messaging Protocols',
    topic: 'LoRaWAN Telemetry',
    lectureNumber: 'Lab 03',
    academicYear: '2026–27',
    semester: 'Semester VII',
    documentType: 'Lab Manual',
    fileName: 'Sample_IoT_LoRaWAN_Lab.pdf',
    fileExt: 'PDF',
    mimeType: 'application/pdf',
    fileSize: 0,
    isSamplePlaceholder: true,
    hasInlineBlob: false,
    tags: ['IoT', 'LoRaWAN', 'Lab Manual'],
    featured: true,
    visibility: 'login_required',
    allowDownload: true,
    allowedGroupIds: ['grp_ece_sem7'],
    uploadDate: '2026-11-24',
  },
  {
    id: 'doc_sample_wc_04',
    title: 'Sample Entry: Multipath Fading & Diversity Combining Problem Bank',
    description:
      'Demonstration placeholder question bank demonstrating group-restricted course material access.',
    subjectId: 'sub_wireless_comm',
    subjectName: 'Wireless Communication',
    unitTitle: 'Unit 1: Multipath Fading & Channel Characterization',
    topic: 'Rayleigh Fading & MRC',
    lectureNumber: 'Assignment 02',
    academicYear: '2026–27',
    semester: 'Semester VI',
    documentType: 'Question Bank',
    fileName: 'Sample_Wireless_Problem_Bank.docx',
    fileExt: 'DOCX',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    fileSize: 0,
    isSamplePlaceholder: true,
    hasInlineBlob: false,
    tags: ['Wireless', 'Fading', 'Assignment'],
    featured: false,
    visibility: 'login_required',
    allowDownload: true,
    allowedGroupIds: ['grp_ece_sem6'],
    uploadDate: '2026-11-25',
  },
];

export const SEED_BLOG_POSTS: BlogPost[] = [
  {
    id: 'post_intro_control_systems',
    title: 'Introduction to Control Systems',
    slug: 'introduction-to-control-systems',
    subtitle: 'Demonstration Article · From Open-Loop Actuation to Closed-Loop Precision',
    excerpt:
      'An engineering primer on how dynamic physical plants are modeled in the Laplace domain and stabilized through negative feedback.',
    category: 'Control Systems',
    tags: ['Control Systems', 'Transfer Functions', 'Feedback', 'ECE'],
    featuredImage: '/src/assets/images/blog_control_systems_1795683086676.jpg',
    featuredImageAlt: 'Laboratory inverted pendulum and digital oscilloscope displaying step response curves',
    authorName: 'Dr. Prabir Ghosh',
    readingTimeMinutes: 6,
    status: 'published',
    visibility: 'public',
    featured: true,
    allowComments: true,
    isSampleDemo: true,
    publishedDate: '2026-11-18',
    content: `> Note: This article is pre-populated demonstration content designed to showcase the educational blog layout, equations, code blocks, and tables. Edit or replace it anytime in the Admin Dashboard.

## Why Control Theory Matters in Modern Engineering

Every autonomous drone, industrial robotic arm, power grid inverter, and thermal chamber relies on a **control system** to maintain desired behavior despite external disturbances and model uncertainty. At its core, control engineering asks a clean mathematical question: given a physical plant $G(s)$, how should we design a compensator $C(s)$ so that the output $y(t)$ tracks a reference $r(t)$ quickly, accurately, and stably?

## Open-Loop vs. Closed-Loop Architectures

In an **open-loop system**, the controller issues commands based solely on a pre-calibrated model without observing the actual output. While simple and inexpensive, open-loop control cannot reject disturbances such as wind gusts or load torque changes.

In a **closed-loop (feedback) system**, a sensor measures the output $y(t)$, compares it against the reference $r(t)$ to compute the error $e(t) = r(t) - y(t)$, and feeds that error into the controller:

$$T(s) = \\frac{Y(s)}{R(s)} = \\frac{C(s)G(s)}{1 + C(s)G(s)H(s)}$$

## Comparing Standard Second-Order Responses

| Damping Ratio ($\\zeta$) | Regime | Step Response Characteristic |
| :--- | :--- | :--- |
| $\\zeta = 0$ | Undamped | Sustained oscillation at natural frequency $\\omega_n$ |
| $0 < \\zeta < 1$ | Underdamped | Fast rise time with decaying overshoot |
| $\\zeta = 1$ | Critically Damped | Fastest non-oscillatory settling |
| $\\zeta > 1$ | Overdamped | Sluggish response without overshoot |

## Quick Step-Response Verification in Python

\`\`\`python
import numpy as np

# Second-order plant: wn = 4 rad/s, zeta = 0.5
wn, zeta = 4.0, 0.5
wd = wn * np.sqrt(1 - zeta**2)
peak_overshoot = np.exp(-np.pi * zeta / np.sqrt(1 - zeta**2)) * 100
print(f"Damped frequency: {wd:.2f} rad/s, Overshoot: {peak_overshoot:.1f}%")
\`\`\`

## References & Further Reading
1. K. Ogata, *Modern Control Engineering*, 5th Edition, Pearson.
2. N. S. Nise, *Control Systems Engineering*, 8th Edition, Wiley.`,
    seo: {
      seoTitle: 'Introduction to Control Systems | Dr. Prabir Ghosh',
      metaDescription: 'Foundational engineering guide to open-loop vs closed-loop control systems, transfer functions, and damping regimes.',
      includeInSitemap: true,
    },
  },
  {
    id: 'post_fundamentals_mobile_networks',
    title: 'Fundamentals of Mobile Communication Networks',
    slug: 'fundamentals-of-mobile-communication-networks',
    subtitle: 'Demonstration Article · Cellular Reuse, Interference Ratios, and Evolution to 5G NR',
    excerpt:
      'How hexagonal cellular geometry, trunking theory, and orthogonal frequency-division multiplexing scale wireless capacity to millions of subscribers.',
    category: 'Mobile Communication',
    tags: ['Mobile Networks', 'Cellular', '5G', 'OFDMA'],
    featuredImage: '/src/assets/images/hero_ece_lab_1795683086412.jpg',
    featuredImageAlt: 'RF spectrum analyzer and microstrip antenna test bench in an ECE laboratory',
    authorName: 'Dr. Prabir Ghosh',
    readingTimeMinutes: 7,
    status: 'published',
    visibility: 'public',
    featured: false,
    allowComments: true,
    isSampleDemo: true,
    publishedDate: '2026-11-15',
    content: `> Demonstration Content: Pre-populated sample educational article. Customize or publish new articles via Admin → Blog Management.

## The Cellular Paradigm

Limited radio spectrum makes single high-power base stations impractical for dense metropolitan coverage. By partitioning a geographical region into smaller **cells** and reusing carrier frequencies across spatially separated clusters, cellular networks achieve massive spectral efficiency.

## Frequency Reuse Geometry

For hexagonal cells, the permissible cluster size $N$ follows the integer lattice relation:

$$N = i^2 + ij + j^2, \\quad i, j \\in \\mathbb{Z}_{\\ge 0}$$

Common cluster sizes include $N = 3, 4, 7, 12$. The co-channel reuse ratio $Q = D/R = \\sqrt{3N}$ governs the Signal-to-Interference Ratio ($S/I$):

$$\\frac{S}{I} \\approx \\frac{(\\sqrt{3N})^n}{i_0}$$

where $n$ is the path-loss exponent (typically $2.7$ to $4.0$ in urban environments) and $i_0$ is the number of first-tier interfering co-channel base stations.

## Evolution Across Cellular Generations

| Generation | Primary Access Scheme | Core Milestone |
| :--- | :--- | :--- |
| 2G (GSM) | TDMA / FDMA | Digital voice & SMS |
| 3G (UMTS) | W-CDMA | Mobile broadband packet data |
| 4G (LTE) | OFDMA / SC-FDMA | All-IP flat EPC core |
| 5G (NR) | Flexible Numerology OFDM | eMBB, URLLC & massive mMTC slicing |`,
    seo: {
      seoTitle: 'Fundamentals of Mobile Communication Networks | Dr. Prabir Ghosh',
      metaDescription: 'Explore cellular frequency reuse, co-channel interference, and the evolution from GSM to 5G NR.',
      includeInSitemap: true,
    },
  },
  {
    id: 'post_intro_iot',
    title: 'Introduction to Internet of Things',
    slug: 'introduction-to-internet-of-things',
    subtitle: 'Demonstration Article · Layered Architectures from Physical Sensors to Cloud Telemetry',
    excerpt:
      'Understanding the hardware, low-power wireless links, and lightweight messaging protocols that power modern connected engineering systems.',
    category: 'Internet of Things',
    tags: ['IoT', 'Embedded Systems', 'MQTT', 'LoRaWAN'],
    featuredImage: '/src/assets/images/blog_wireless_iot_1795683086973.jpg',
    featuredImageAlt: 'Custom IoT PCB with microstrip 868MHz patch antenna and LoRa transceiver module',
    authorName: 'Dr. Prabir Ghosh',
    readingTimeMinutes: 5,
    status: 'published',
    visibility: 'public',
    featured: false,
    allowComments: true,
    isSampleDemo: true,
    publishedDate: '2026-11-12',
    content: `> Demonstration Content: Pre-populated sample educational article.

## What Defines an Engineering IoT Node?

An Internet of Things (IoT) device integrates **physical sensing or actuation**, **embedded computation**, **low-power wireless connectivity**, and **application-layer telemetry**. Unlike general-purpose computing nodes, IoT endpoints operate under tight constraints on energy budget, memory footprint, and link reliability.

## Four-Layer IoT Reference Stack

1. **Perception & Actuation Layer**: Analog/digital transducers (temperature, IMU, current sense), signal conditioning, and PWM/relay actuators.
2. **Network & Link Layer**: Short-range (BLE, Zigbee, Wi-Fi HaLow) or LPWAN (LoRaWAN, NB-IoT, LTE-M).
3. **Middleware & Messaging Layer**: Lightweight brokers implementing **MQTT** (TCP publish/subscribe) or **CoAP** (UDP RESTful endpoints).
4. **Application & Analytics Layer**: Time-series storage, anomaly detection, and remote control dashboards.

## Sample Telemetry Payload Structure

\`\`\`json
{
  "deviceId": "ece-lab-node-04",
  "rssiDbm": -84,
  "snrDb": 7.5,
  "telemetry": {
    "temperatureC": 26.4,
    "humidityPct": 51.2,
    "batteryV": 3.82
  }
}
\`\`\``,
  },
  {
    id: 'post_understanding_feedback',
    title: 'Understanding Feedback Systems',
    slug: 'understanding-feedback-systems',
    subtitle: 'Demonstration Article · Sensitivity Reduction, Disturbance Rejection, and Stability Trade-offs',
    excerpt:
      'Why negative feedback makes imperfect amplifiers and mechanical actuators remarkably linear—and when excess loop gain causes oscillation.',
    category: 'Control Systems',
    tags: ['Feedback', 'Bode Plot', 'Stability', 'Electronics'],
    featuredImage: '/src/assets/images/blog_control_systems_1795683086676.jpg',
    featuredImageAlt: 'Servo test rig and oscilloscope waveform showing closed-loop feedback settling',
    authorName: 'Dr. Prabir Ghosh',
    readingTimeMinutes: 6,
    status: 'published',
    visibility: 'public',
    featured: false,
    allowComments: true,
    isSampleDemo: true,
    publishedDate: '2026-11-08',
    content: `> Demonstration Content: Pre-populated sample educational article.

## The Power of Negative Feedback

From Harold Black’s negative-feedback amplifier in 1927 to modern flight controllers, feedback serves four indispensable engineering roles:

- **Reduced Parameter Sensitivity**: Variation in plant gain $G$ is attenuated by the return difference $1 + G(s)H(s)$.
- **Disturbance Rejection**: External load disturbances entering downstream of the controller are suppressed by loop gain.
- **Bandwidth Extension**: Closed-loop bandwidth increases proportionally as mid-band gain is traded for stability.
- **Linearization**: Nonlinear distortion inside the forward path is reduced by the loop factor.

## Bode’s Stability Criterion & Margins

A closed-loop system becomes unstable if the open-loop transfer function $L(j\\omega) = C(j\\omega)G(j\\omega)$ reaches magnitude $1$ ($0\\text{ dB}$) simultaneously with a $-180^\\circ$ phase shift. Engineers therefore design for healthy **Gain Margin (GM > 6 dB)** and **Phase Margin (PM between 45° and 65°)**.`,
  },
  {
    id: 'post_intro_wireless_comm',
    title: 'Introduction to Wireless Communication',
    slug: 'introduction-to-wireless-communication',
    subtitle: 'Demonstration Article · Path Loss, Multipath Fading, and Link Budget Calculations',
    excerpt:
      'A practical guide to modeling electromagnetic propagation, Rayleigh fading, and calculating received signal strength in wireless links.',
    category: 'Wireless Networks',
    tags: ['Wireless Communication', 'RF', 'Link Budget', 'Antennas'],
    featuredImage: '/src/assets/images/hero_ece_lab_1795683086412.jpg',
    featuredImageAlt: 'Spectrum analyzer and RF coaxial test setup in wireless engineering laboratory',
    authorName: 'Dr. Prabir Ghosh',
    readingTimeMinutes: 6,
    status: 'published',
    visibility: 'public',
    featured: false,
    allowComments: true,
    isSampleDemo: true,
    publishedDate: '2026-11-04',
    content: `> Demonstration Content: Pre-populated sample educational article.

## The Friis Free-Space Transmission Equation

In an unobstructed line-of-sight environment, received power $P_r$ at distance $d$ depends on transmit power $P_t$, antenna gains $G_t, G_r$, and wavelength $\\lambda$:

$$P_r(d) = P_t G_t G_r \\left(\\frac{\\lambda}{4\\pi d}\\right)^2$$

In decibel form, engineers compute a complete **RF Link Budget**:

$$P_{rx\\text{ (dBm)}} = P_{tx\\text{ (dBm)}} + G_{tx\\text{ (dBi)}} + G_{rx\\text{ (dBi)}} - L_{path\\text{ (dB)}} - L_{misc\\text{ (dB)}}$$

## Multipath & Small-Scale Fading

Real indoor and urban channels exhibit reflections, diffraction, and scattering. When multiple delayed waves combine at the receiver antenna, constructive and destructive interference causes rapid signal fluctuations modeled by **Rayleigh** (no line-of-sight) or **Rician** (dominant line-of-sight) distributions.`,
  },
  {
    id: 'post_iot_applications',
    title: 'IoT Applications in Engineering',
    slug: 'iot-applications-in-engineering',
    subtitle: 'Demonstration Article · Smart Grids, Predictive Maintenance, and Precision Instrumentation',
    excerpt:
      'How ECE students and researchers apply embedded wireless sensor networks to industrial condition monitoring, energy systems, and environmental telemetry.',
    category: 'Student Projects',
    tags: ['IoT', 'Smart Grid', 'Capstone Projects', 'Engineering Education'],
    featuredImage: '/src/assets/images/blog_wireless_iot_1795683086973.jpg',
    featuredImageAlt: 'IoT sensor hardware prototype resting on engineering schematic paper',
    authorName: 'Dr. Prabir Ghosh',
    readingTimeMinutes: 5,
    status: 'published',
    visibility: 'public',
    featured: false,
    allowComments: true,
    isSampleDemo: true,
    publishedDate: '2026-10-29',
    content: `> Demonstration Content: Pre-populated sample educational article.

## Bridging Classroom Theory and Capstone Hardware

Final-year Electronics and Communication Engineering projects excel when students combine **analog front-end design**, **digital signal processing**, and **wireless telemetry**. Three high-impact engineering domains include:

1. **Predictive Motor & Vibration Monitoring**: Sampling 3-axis MEMS accelerometers on industrial induction motors and running onboard FFT spectral checks to flag bearing wear before failure.
2. **Smart Microgrid & Energy Metering**: Measuring real-time voltage, current, and power factor via isolated Hall-effect sensors and reporting harmonic quality over MQTT.
3. **Agricultural & Environmental Telemetry**: Deploying solar-assisted LoRaWAN weather stations for soil moisture and evapotranspiration monitoring across multi-kilometer campuses.`,
  },
];

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann_portal_welcome',
    title: 'Academic Portal & Lecture Repository Launched (2026–27 Session)',
    content:
      'Students enrolled in Control Systems (EC-501), Mobile Communication (EC-602), Wireless Communication (EC-604), and IoT (EC-701) can register in the Student Portal for cohort-restricted lab manuals and problem banks.',
    visibility: 'public',
    pinned: true,
    status: 'published',
    publishedDate: '2026-11-24',
  },
  {
    id: 'ann_wireless_access',
    title: 'Wireless Communication (EC-604) Course Pack Notice',
    content:
      'Registered Semester VI students: please sign in through the Student Portal so your account can be approved and assigned to ECE-SEM6 for full access to fading channel notes.',
    subjectId: 'sub_wireless_comm',
    subjectName: 'Wireless Communication',
    linkUrl: '/portal',
    linkLabel: 'Open Student Portal',
    visibility: 'public',
    pinned: false,
    status: 'published',
    publishedDate: '2026-11-22',
  },
];

export const SEED_PAGES: CmsPage[] = [
  {
    id: 'page_research_lab',
    title: 'Research & Student Projects Guide',
    slug: 'student-projects',
    subtitle: 'Guidelines for undergraduate capstone projects in ECE, Control, Wireless, and IoT.',
    template: 'academic',
    visibility: 'public',
    allowedGroupIds: [],
    showInNav: false,
    navOrder: 1,
    status: 'published',
    blocks: [
      {
        id: 'blk_proj_1',
        type: 'heading',
        content: 'Capstone Project Expectations',
      },
      {
        id: 'blk_proj_2',
        type: 'text',
        content:
          'Students interested in pursuing final-year hardware or simulation projects in Control Systems, RF/Antennas, or Embedded IoT should prepare a 1-page problem statement including block diagram, measurable performance targets, and component budget.',
      },
      {
        id: 'blk_proj_3',
        type: 'table',
        rows: [
          ['Track', 'Core Tools', 'Typical Deliverable'],
          ['Control Systems', 'MATLAB / Simulink / STM32', 'PID / State-Space Closed-Loop Prototype'],
          ['Wireless & Antennas', 'HFSS / CST / SDR', '2.4 GHz Microstrip Patch or Link Study'],
          ['Embedded IoT', 'ESP32 / LoRaWAN / MQTT', 'Low-Power Field Telemetry System'],
        ],
      },
    ],
    seo: {
      seoTitle: 'Student Projects Guide | Dr. Prabir Ghosh',
      metaDescription: 'Capstone project guidelines for ECE students in Control Systems, Wireless Networks, and IoT.',
      includeInSitemap: true,
    },
  },
];

export const SEED_MEDIA: MediaItem[] = [
  {
    id: 'media_portrait',
    title: 'Dr. Prabir Ghosh Editorial Portrait',
    altText: 'Editorial portrait of Dr. Prabir Ghosh in electronics laboratory',
    description: 'Primary faculty portrait used in Hero and Biography.',
    category: 'Profile',
    url: '/src/assets/images/faculty_portrait_prabir_1795683086257.jpg',
  },
  {
    id: 'media_lab_hero',
    title: 'Wireless & ECE Research Workbench',
    altText: 'RF spectrum analyzer and antenna workbench in ECE laboratory',
    description: 'Laboratory banner image for courses and blog posts.',
    category: 'Banner',
    url: '/src/assets/images/hero_ece_lab_1795683086412.jpg',
  },
  {
    id: 'media_control_rig',
    title: 'Inverted Pendulum Control Rig',
    altText: 'Precision servo pendulum test rig and digital oscilloscope',
    description: 'Control Systems course and blog visual.',
    category: 'Blog',
    url: '/src/assets/images/blog_control_systems_1795683086676.jpg',
  },
  {
    id: 'media_iot_node',
    title: 'IoT RF Sensor Node PCB',
    altText: 'Custom IoT sensor PCB with 868MHz microstrip patch antenna',
    description: 'Internet of Things course and blog visual.',
    category: 'Blog',
    url: '/src/assets/images/blog_wireless_iot_1795683086973.jpg',
  },
];


import { User, UserRole, Meeting, MeetingStatus, ActionItem, AttendanceRecord, MeetingRoom, RoleDefinition, Permission, AuditLogEntry, ApiToken, Notification, Attachment } from './types';

export const PERMISSIONS_LIST: { id: Permission; label: string; group: string }[] = [
  { id: 'VIEW_DASHBOARD', label: 'View Dashboard', group: 'General' },
  { id: 'VIEW_ANALYTICS', label: 'View Analytics', group: 'General' },
  { id: 'MANAGE_MEETINGS', label: 'Create & Edit Meetings', group: 'Meetings' },
  { id: 'VIEW_ALL_MEETINGS', label: 'View All Meetings', group: 'Meetings' },
  { id: 'EDIT_MINUTES', label: 'Edit Minutes & Transcripts', group: 'Meetings' },
  { id: 'APPROVE_ACTIONS', label: 'Approve Action Items', group: 'Actions' },
  { id: 'MANAGE_USERS', label: 'Manage Users', group: 'Administration' },
  { id: 'MANAGE_ROOMS', label: 'Manage Rooms', group: 'Administration' },
  { id: 'MANAGE_ROLES', label: 'Manage Roles', group: 'Administration' },
  { id: 'MANAGE_SYSTEM', label: 'System Configuration', group: 'Administration' },
  { id: 'VIEW_AUDIT_LOGS', label: 'View Audit Logs', group: 'Compliance' },
  { id: 'MANAGE_API', label: 'Manage API Tokens', group: 'Integration' },
  { id: 'TRIGGER_CRISIS', label: 'Trigger Crisis Mode', group: 'Emergency' },
];

export const MOCK_ROLES: RoleDefinition[] = [
  {
    id: UserRole.ADMIN,
    name: 'Super Administrator',
    description: 'Full system access and configuration.',
    permissions: ['VIEW_DASHBOARD', 'MANAGE_MEETINGS', 'VIEW_ALL_MEETINGS', 'MANAGE_USERS', 'MANAGE_ROOMS', 'MANAGE_ROLES', 'VIEW_ANALYTICS', 'EDIT_MINUTES', 'APPROVE_ACTIONS', 'MANAGE_SYSTEM', 'VIEW_AUDIT_LOGS', 'MANAGE_API', 'TRIGGER_CRISIS'],
    isSystem: true
  },
  {
    id: UserRole.MINISTER,
    name: 'Minister / Executive',
    description: 'High-level access to dashboard, analytics, and meetings.',
    permissions: ['VIEW_DASHBOARD', 'VIEW_ANALYTICS', 'VIEW_ALL_MEETINGS', 'APPROVE_ACTIONS', 'TRIGGER_CRISIS', 'VIEW_AUDIT_LOGS'],
    isSystem: true
  },
  {
    id: UserRole.DIRECTOR,
    name: 'Director',
    description: 'Departmental oversight and meeting management.',
    permissions: ['VIEW_DASHBOARD', 'MANAGE_MEETINGS', 'VIEW_ANALYTICS', 'EDIT_MINUTES', 'APPROVE_ACTIONS'],
    isSystem: true
  },
  {
    id: UserRole.SECRETARIAT,
    name: 'Secretariat',
    description: 'Administrative support for meetings and documentation.',
    permissions: ['VIEW_DASHBOARD', 'MANAGE_MEETINGS', 'EDIT_MINUTES', 'MANAGE_ROOMS'],
    isSystem: true
  },
  {
    id: UserRole.STAFF,
    name: 'Staff',
    description: 'Standard access to assigned meetings and actions.',
    permissions: ['VIEW_DASHBOARD'],
    isSystem: true
  }
];

export const CURRENT_USER: User = {
  id: 'u0',
  name: 'SysAdmin Root',
  role: UserRole.ADMIN,
  department: 'ICT Directorate',
  email: 'admin@gov.mock',
  avatar: 'https://ui-avatars.com/api/?name=Sys+Admin&background=0D8ABC&color=fff',
  isActive: true,
  hourlyRate: 150
};

export const MOCK_USERS: User[] = [
  CURRENT_USER,
  { 
    id: 'u1', 
    name: 'Hon. Sarah Connors', 
    role: UserRole.MINISTER, 
    department: 'Ministry of Innovation', 
    email: 'minister@gov.mock', 
    avatar: 'https://picsum.photos/id/64/200/200',
    isActive: true,
    hourlyRate: 300 // High value time
  },
  { 
    id: 'u2', 
    name: 'Dr. John Smith', 
    role: UserRole.DIRECTOR, 
    department: 'Health', 
    email: 'john@gov.mock', 
    avatar: 'https://picsum.photos/id/32/200/200',
    isActive: true,
    hourlyRate: 200
  },
  { 
    id: 'u3', 
    name: 'Alice Chen', 
    role: UserRole.SECRETARIAT, 
    department: 'Admin', 
    email: 'alice@gov.mock', 
    avatar: 'https://picsum.photos/id/45/200/200',
    isActive: true,
    hourlyRate: 85
  },
  { 
    id: 'u4', 
    name: 'Robert Fox', 
    role: UserRole.STAFF, 
    department: 'IT', 
    email: 'bob@gov.mock', 
    avatar: 'https://picsum.photos/id/12/200/200',
    isActive: true,
    hourlyRate: 60
  },
  { 
    id: 'u5', 
    name: 'Emily Blunt', 
    role: UserRole.STAFF, 
    department: 'Finance', 
    email: 'emily@gov.mock', 
    avatar: 'https://picsum.photos/id/22/200/200',
    isActive: false,
    hourlyRate: 65 
  },
];

export const MOCK_ROOMS: MeetingRoom[] = [
  { 
    id: 'r1', 
    name: 'Conference Room A', 
    capacity: 20, 
    equipment: ['Projector', 'Video Conf', 'Sound System'], 
    location: 'Floor 1, East Wing', 
    isAvailable: true 
  },
  { 
    id: 'r2', 
    name: 'Boardroom', 
    capacity: 12, 
    equipment: ['4K Screen', 'Video Conf', 'Whiteboard'], 
    location: 'Floor 5, Executive Suite', 
    isAvailable: true 
  },
  { 
    id: 'r3', 
    name: 'Huddle Room 1', 
    capacity: 4, 
    equipment: ['Monitor'], 
    location: 'Floor 2', 
    isAvailable: true 
  },
];

const MOCK_ATTACHMENTS: Attachment[] = [
  { id: 'att1', name: 'Q3_Financial_Report.pdf', type: 'application/pdf', url: '#', uploadedBy: 'u5', timestamp: new Date().toISOString() },
  { id: 'att2', name: 'Strategic_Plan_Draft.docx', type: 'application/word', url: '#', uploadedBy: 'u1', timestamp: new Date().toISOString() }
];

export const MOCK_MEETINGS: Meeting[] = [
  {
    id: 'm1',
    title: 'Q3 Strategy Review',
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '10:30',
    location: 'Conference Room A',
    status: MeetingStatus.COMPLETED,
    organizerId: 'u3',
    qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=SMAL-m1',
    agenda: ['Review Q2 Performance', 'Budget Allocation', 'New Hiring'],
    attendees: ['u1', 'u2', 'u3', 'u4'],
    isCrisis: false,
    minuteHistory: [],
    attachments: [MOCK_ATTACHMENTS[0]],
    minutesPublished: true,
    currentCost: 1240.50,
    approvalChain: [
      { stepId: 'step1', roleRequired: UserRole.SECRETARIAT, label: 'Secretariat Review', status: 'APPROVED', signedBy: 'u3', signedByName: 'Alice Chen', timestamp: new Date().toISOString(), signatureHash: '7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069' },
      { stepId: 'step2', roleRequired: UserRole.DIRECTOR, label: 'Director Approval', status: 'PENDING' },
      { stepId: 'step3', roleRequired: UserRole.MINISTER, label: 'Minister Sign-off', status: 'PENDING' }
    ]
  },
  {
    id: 'm2',
    title: 'Digital Transformation Taskforce',
    date: new Date().toISOString().split('T')[0],
    startTime: '14:00',
    endTime: '15:00',
    location: 'Virtual',
    status: MeetingStatus.SCHEDULED,
    organizerId: 'u1',
    qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=SMAL-m2',
    agenda: ['AI Adoption Guidelines', 'Cybersecurity Update'],
    attendees: ['u1', 'u4'],
    isCrisis: false,
    minuteHistory: [],
    attachments: [MOCK_ATTACHMENTS[1]],
    currentCost: 0,
    approvalChain: [
        { stepId: 'step1', roleRequired: UserRole.SECRETARIAT, label: 'Minute Review', status: 'PENDING' },
        { stepId: 'step2', roleRequired: UserRole.MINISTER, label: 'Final Authorization', status: 'PENDING' }
    ]
  }
];

export const MOCK_ACTIONS: ActionItem[] = [
  { id: 'a1', meetingId: 'm1', description: 'Finalize budget report for Q2', assigneeId: 'u2', deadline: '2023-11-01', priority: 'HIGH', status: 'IN_PROGRESS', attachments: [MOCK_ATTACHMENTS[0]] },
  { id: 'a2', meetingId: 'm1', description: 'Draft new remote work policy', assigneeId: 'u3', deadline: '2023-10-25', priority: 'MEDIUM', status: 'NEW' },
  { id: 'a3', meetingId: 'm0', description: 'Update server infrastructure', assigneeId: 'u4', deadline: '2023-10-15', priority: 'HIGH', status: 'COMPLETED' },
];

export const MOCK_ATTENDANCE: AttendanceRecord[] = [
  { id: 'at1', meetingId: 'm1', userId: 'u1', timestamp: '2023-10-20T08:55:00Z', method: 'QR', status: 'PRESENT' },
  { id: 'at2', meetingId: 'm1', userId: 'u2', timestamp: '2023-10-20T09:05:00Z', method: 'MANUAL', status: 'LATE' },
  { id: 'at3', meetingId: 'm1', userId: 'u3', timestamp: '2023-10-20T08:50:00Z', method: 'QR', status: 'PRESENT' },
];

export const MOCK_AUDIT_LOGS: AuditLogEntry[] = [
  { id: 'log1', timestamp: new Date(Date.now() - 86400000).toISOString(), actorId: 'u0', action: 'SYSTEM_CONFIG', resourceId: 'system', details: 'Updated security policy', hash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4' },
  { id: 'log2', timestamp: new Date(Date.now() - 3600000).toISOString(), actorId: 'u1', action: 'MEETING_CREATE', resourceId: 'm2', details: 'Created Digital Transformation Taskforce', hash: '121b6831d10e82c892825441a120000a6e3441551a31d99047970d4f6d45903c' },
  { id: 'log3', timestamp: new Date(Date.now() - 1200000).toISOString(), actorId: 'u2', action: 'APPROVE_MINUTES', resourceId: 'm1', details: 'Approved minutes for Q3 Strategy', hash: '334b6831d10e82c892825441a120000a6e3441551a31d99047970d4f6d45903c' }
];

export const MOCK_API_TOKENS: ApiToken[] = [
  { id: 'tk1', name: 'HR System Sync', service: 'Ministry HR Portal', token: 'sk_live_83928492...', lastUsed: '2023-10-20', status: 'ACTIVE' },
  { id: 'tk2', name: 'Public Calendar', service: 'Gov.mock Website', token: 'sk_read_9928374...', lastUsed: '2023-10-18', status: 'ACTIVE' }
];

export const MOCK_NOTIFICATIONS: Notification[] = [
  { id: 'n1', userId: 'u0', title: 'System Update', message: 'Security patch v2.4 applied successfully.', timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), isRead: false, type: 'INFO' },
  { id: 'n2', userId: 'u1', title: 'Action Item Overdue', message: 'Budget report for Q3 is past deadline.', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), isRead: false, type: 'ALERT' },
  { id: 'n3', userId: 'u0', title: 'New User Registration', message: 'Emily Blunt has been added to Finance.', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), isRead: true, type: 'SUCCESS' },
  { id: 'n4', userId: 'all', title: 'Crisis Drill Scheduled', message: 'Annual emergency response drill at 14:00.', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), isRead: true, type: 'INFO' },
];

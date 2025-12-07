
import { Meeting, ActionItem, AttendanceRecord, User, MeetingRoom, RoleDefinition, AuditLogEntry, ApiToken, MeetingMinutes, MinuteVersion, Notification, ToDoItem, Attachment, CloudDocument } from "../types";
import { MOCK_MEETINGS, MOCK_ACTIONS, MOCK_ATTENDANCE, MOCK_USERS, MOCK_ROOMS, MOCK_ROLES, MOCK_AUDIT_LOGS, MOCK_API_TOKENS, MOCK_NOTIFICATIONS } from "../constants";

let meetings = [...MOCK_MEETINGS];
let actions = [...MOCK_ACTIONS];
let attendance = [...MOCK_ATTENDANCE];
let users = [...MOCK_USERS]; 
let rooms = [...MOCK_ROOMS]; 
let roles = [...MOCK_ROLES]; 
let auditLogs = [...MOCK_AUDIT_LOGS];
let apiTokens = [...MOCK_API_TOKENS];
let notifications = [...MOCK_NOTIFICATIONS];
let toDos: ToDoItem[] = []; 
let offlineAttendanceQueue: AttendanceRecord[] = [];

let cloudDocuments: CloudDocument[] = [
  { id: 'doc1', name: 'National_Security_Policy_2024.pdf', type: 'application/pdf', size: '4.2 MB', url: '#', uploadedBy: 'u0', uploadedByName: 'SysAdmin Root', timestamp: new Date(Date.now() - 86400000 * 5).toISOString(), category: 'POLICY', isSecured: true },
  { id: 'doc2', name: 'Q3_Fiscal_Review.xlsx', type: 'application/xlsx', size: '1.8 MB', url: '#', uploadedBy: 'u2', uploadedByName: 'Dr. John Smith', timestamp: new Date(Date.now() - 86400000 * 2).toISOString(), category: 'REPORT', isSecured: false },
  { id: 'doc3', name: 'Standard_Operating_Procedures_v9.docx', type: 'application/docx', size: '2.4 MB', url: '#', uploadedBy: 'u3', uploadedByName: 'Alice Chen', timestamp: new Date(Date.now() - 86400000 * 10).toISOString(), category: 'OTHER', isSecured: true }
];

const logAction = (actorId: string, action: string, resourceId: string, details: string) => {
  const entry: AuditLogEntry = {
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    actorId,
    action,
    resourceId,
    details,
    hash: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15) // Sim hash
  };
  auditLogs.unshift(entry);
};

export const getMeetings = async (): Promise<Meeting[]> => {
  return new Promise((resolve) => setTimeout(() => resolve(meetings), 500));
};

export const getMeetingById = async (id: string): Promise<Meeting | undefined> => {
  return new Promise((resolve) => setTimeout(() => resolve(meetings.find(m => m.id === id)), 300));
};

export const createMeeting = async (meeting: Meeting): Promise<void> => {
  meetings.unshift(meeting);
  logAction(meeting.organizerId, 'CREATE_MEETING', meeting.id, `Created meeting: ${meeting.title}`);
  return new Promise((resolve) => setTimeout(resolve, 500));
};

export const updateMeeting = async (id: string, updates: Partial<Meeting>, userId: string): Promise<void> => {
  const index = meetings.findIndex(m => m.id === id);
  if (index !== -1) {
    const oldMeeting = meetings[index];
    
    if (updates.minutes && JSON.stringify(updates.minutes) !== JSON.stringify(oldMeeting.minutes)) {
       const version: MinuteVersion = {
         versionId: `v_${Date.now()}`,
         timestamp: new Date().toISOString(),
         editorId: userId,
         content: oldMeeting.minutes || { 
           summary: '', 
           keyPoints: [], 
           decisions: [], 
           resolutions: [], 
           actionItems: [] 
         },
         changeNote: 'Minutes updated'
       };
       const history = oldMeeting.minuteHistory || [];
       updates.minuteHistory = [version, ...history];
    }

    meetings[index] = { ...meetings[index], ...updates };
    logAction(userId, 'UPDATE_MEETING', id, `Updated meeting details`);
  }
};

export const deleteMeeting = async (id: string, userId: string): Promise<void> => {
  return new Promise((resolve) => {
    const m = meetings.find(m => m.id === id);
    meetings = meetings.filter(m => m.id !== id);
    if (m) {
        logAction(userId, 'DELETE_MEETING', id, `Deleted meeting: ${m.title}`);
    }
    setTimeout(resolve, 500);
  });
};

export const distributeMinutes = async (meetingId: string, userId: string): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    const meeting = meetings.find(m => m.id === meetingId);
    if (meeting) {
      meeting.minutesPublished = true;
      meeting.attendees.forEach(uid => {
        notifications.unshift({
          id: `n_${Date.now()}_${uid}`,
          userId: uid,
          title: 'Minutes Published',
          message: `Official minutes for "${meeting.title}" are now available.`,
          timestamp: new Date().toISOString(),
          isRead: false,
          type: 'INFO'
        });
      });
      logAction(userId, 'PUBLISH_MINUTES', meetingId, `Distributed minutes for: ${meeting.title}`);
    }
    resolve();
  }, 1000));
};

// NEW: Digital Signature Logic
export const approveMeetingStep = async (meetingId: string, stepId: string, userId: string): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    const meeting = meetings.find(m => m.id === meetingId);
    if (meeting && meeting.approvalChain) {
       const updatedChain = meeting.approvalChain.map(step => {
         if (step.stepId === stepId) {
           return {
             ...step,
             status: 'APPROVED' as const,
             signedBy: userId,
             signedByName: users.find(u => u.id === userId)?.name || 'Unknown',
             timestamp: new Date().toISOString(),
             signatureHash: Math.random().toString(36).substring(2) + Date.now().toString(36) // Crypto sim
           };
         }
         return step;
       });
       
       meeting.approvalChain = updatedChain;
       logAction(userId, 'DIGITAL_SIGN', meetingId, `Digitally signed approval step: ${stepId}`);
    }
    resolve();
  }, 1000));
};

export const getActionItems = async (): Promise<ActionItem[]> => {
  return new Promise((resolve) => setTimeout(() => resolve(actions), 500));
};

export const updateActionItem = async (id: string, updates: Partial<ActionItem>): Promise<ActionItem> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const index = actions.findIndex(a => a.id === id);
      if (index !== -1) {
        actions[index] = { ...actions[index], ...updates };
        logAction('admin', 'UPDATE_ACTION', id, `Modified action item details`);
        resolve(actions[index]);
      } else {
        reject(new Error("Action not found"));
      }
    }, 600);
  });
};

export const deleteActionItem = async (id: string): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    const a = actions.find(action => action.id === id);
    actions = actions.filter(action => action.id !== id);
    if (a) {
       logAction('admin', 'DELETE_ACTION', id, `Deleted action item: ${a.description}`);
    }
    resolve();
  }, 600));
};

export const sendActionReminder = async (actionId: string, requesterId: string): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    const action = actions.find(a => a.id === actionId);
    if (action) {
      notifications.unshift({
        id: `n_remind_${Date.now()}`,
        userId: action.assigneeId,
        title: 'Action Item Reminder',
        message: `Reminder: ${action.description} is due on ${action.deadline}.`,
        timestamp: new Date().toISOString(),
        isRead: false,
        type: 'ALERT'
      });
      logAction(requesterId, 'SEND_REMINDER', actionId, `Sent nudge for action item`);
    }
    resolve();
  }, 500));
};

export const getAttendance = async (meetingId: string): Promise<AttendanceRecord[]> => {
  return new Promise((resolve) => setTimeout(() => resolve(attendance.filter(a => a.meetingId === meetingId)), 400));
};

export const checkInUser = async (record: AttendanceRecord): Promise<void> => {
  attendance.push({ ...record, syncStatus: 'SYNCED' });
  logAction(record.userId, 'CHECK_IN', record.meetingId, `Checked in via ${record.method}`);
  return new Promise((resolve) => setTimeout(resolve, 600));
};

export const queueOfflineAttendance = (record: AttendanceRecord) => {
  offlineAttendanceQueue.push({ ...record, syncStatus: 'PENDING' });
  console.log("Queued offline attendance:", record);
};

export const syncOfflineQueue = async (): Promise<number> => {
  const count = offlineAttendanceQueue.length;
  if (count > 0) {
    for (const record of offlineAttendanceQueue) {
      attendance.push({ ...record, syncStatus: 'SYNCED' });
      logAction(record.userId, 'CHECK_IN_SYNC', record.meetingId, `Synced offline check-in via ${record.method}`);
    }
    offlineAttendanceQueue = [];
  }
  return Promise.resolve(count);
};

export const getUsers = async (): Promise<User[]> => {
    return Promise.resolve(users);
};

export const getUserById = async (id: string): Promise<User | undefined> => {
  return new Promise((resolve) => setTimeout(() => resolve(users.find(u => u.id === id)), 300));
};

export const createUser = async (user: User): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      users.push(user);
      logAction('system', 'CREATE_USER', user.id, `Created user ${user.email}`);
      resolve();
    }, 600);
  });
};

export const updateUser = async (userId: string, updates: Partial<User>): Promise<User> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const index = users.findIndex(u => u.id === userId);
      if (index !== -1) {
        users[index] = { ...users[index], ...updates };
        resolve(users[index]);
      } else {
        reject(new Error("User not found"));
      }
    }, 800);
  });
};

export const getRooms = async (): Promise<MeetingRoom[]> => {
  return new Promise((resolve) => setTimeout(() => resolve(rooms), 400));
};

export const createRoom = async (room: MeetingRoom): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      rooms.push(room);
      resolve();
    }, 600);
  });
};

export const updateRoom = async (roomId: string, updates: Partial<MeetingRoom>): Promise<MeetingRoom> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const index = rooms.findIndex(r => r.id === roomId);
      if (index !== -1) {
        rooms[index] = { ...rooms[index], ...updates };
        resolve(rooms[index]);
      } else {
        reject(new Error("Room not found"));
      }
    }, 600);
  });
};

export const deleteRoom = async (roomId: string): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      rooms = rooms.filter(r => r.id !== roomId);
      resolve();
    }, 600);
  });
};

export const getRoles = async (): Promise<RoleDefinition[]> => {
  return new Promise((resolve) => setTimeout(() => resolve(roles), 300));
};

export const createRole = async (role: RoleDefinition): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      roles.push(role);
      resolve();
    }, 600);
  });
};

export const updateRole = async (roleId: string, updates: Partial<RoleDefinition>): Promise<RoleDefinition> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const index = roles.findIndex(r => r.id === roleId);
      if (index !== -1) {
        roles[index] = { ...roles[index], ...updates };
        resolve(roles[index]);
      } else {
        reject(new Error("Role not found"));
      }
    }, 600);
  });
};

export const deleteRole = async (roleId: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const index = roles.findIndex(r => r.id === roleId);
      if (index !== -1) {
        if (roles[index].isSystem) {
          reject(new Error("Cannot delete system role"));
        } else {
          roles = roles.filter(r => r.id !== roleId);
          resolve();
        }
      } else {
        resolve();
      }
    }, 600);
  });
};

export const uploadFile = async (file: File, userId: string): Promise<Attachment> => {
  return new Promise(resolve => setTimeout(() => {
    const att: Attachment = {
      id: `att_${Date.now()}`,
      name: file.name,
      type: file.type,
      url: URL.createObjectURL(file), 
      uploadedBy: userId,
      timestamp: new Date().toISOString()
    };
    logAction(userId, 'UPLOAD_FILE', att.id, `Uploaded document: ${file.name}`);
    resolve(att);
  }, 1500));
};

export const getCloudDocuments = async (): Promise<CloudDocument[]> => {
  return new Promise(resolve => setTimeout(() => resolve(cloudDocuments), 400));
};

export const uploadCloudDocument = async (file: File, userId: string, userName: string, category: CloudDocument['category']): Promise<CloudDocument> => {
  return new Promise(resolve => setTimeout(() => {
    const doc: CloudDocument = {
      id: `cloud_${Date.now()}`,
      name: file.name,
      type: file.type,
      size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
      url: URL.createObjectURL(file),
      uploadedBy: userId,
      uploadedByName: userName,
      timestamp: new Date().toISOString(),
      category: category,
      isSecured: true
    };
    cloudDocuments.unshift(doc);
    logAction(userId, 'CLOUD_UPLOAD', doc.id, `Uploaded to Document Cloud: ${file.name}`);
    resolve(doc);
  }, 1500));
};

export const deleteCloudDocument = async (id: string, userId: string): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    const doc = cloudDocuments.find(d => d.id === id);
    if (doc) {
       cloudDocuments = cloudDocuments.filter(d => d.id !== id);
       logAction(userId, 'CLOUD_DELETE', id, `Deleted from Document Cloud: ${doc.name}`);
    }
    resolve();
  }, 500));
};

export const getAuditLogs = async (): Promise<AuditLogEntry[]> => {
  return new Promise(resolve => setTimeout(() => resolve(auditLogs), 600));
};

export const searchKnowledgeBase = async (query: string): Promise<{ meetings: Meeting[], actions: ActionItem[] }> => {
  const lowerQ = query.toLowerCase();
  await new Promise(r => setTimeout(r, 800)); 
  
  const foundMeetings = meetings.filter(m => 
    m.title.toLowerCase().includes(lowerQ) || 
    m.minutes?.decisions.some(d => d.toLowerCase().includes(lowerQ)) ||
    m.transcript?.toLowerCase().includes(lowerQ)
  );
  
  const foundActions = actions.filter(a => 
    a.description.toLowerCase().includes(lowerQ)
  );

  return { meetings: foundMeetings, actions: foundActions };
};

export const getApiTokens = async (): Promise<ApiToken[]> => {
  return new Promise(resolve => setTimeout(() => resolve(apiTokens), 300));
};

export const generateApiToken = async (name: string, service: string): Promise<ApiToken> => {
  const token: ApiToken = {
    id: `tk_${Date.now()}`,
    name,
    service,
    token: `sk_gov_${Math.random().toString(36).substr(2)}_${Date.now()}`,
    lastUsed: 'Never',
    status: 'ACTIVE'
  };
  apiTokens.push(token);
  return Promise.resolve(token);
};

export const getNotifications = async (userId: string): Promise<Notification[]> => {
  return new Promise(resolve => setTimeout(() => {
    const userNotifs = notifications.filter(n => n.userId === userId || n.userId === 'all');
    resolve(userNotifs.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
  }, 400));
};

export const markNotificationRead = async (id: string): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    const index = notifications.findIndex(n => n.id === id);
    if (index !== -1) {
      notifications[index] = { ...notifications[index], isRead: true };
    }
    resolve();
  }, 200));
};

export const markNotificationUnread = async (id: string): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    const index = notifications.findIndex(n => n.id === id);
    if (index !== -1) {
      notifications[index] = { ...notifications[index], isRead: false };
    }
    resolve();
  }, 200));
};

export const deleteNotification = async (id: string): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    notifications = notifications.filter(n => n.id !== id);
    resolve();
  }, 300));
};

export const simulateIncomingNotification = () => {
  const titles = ["System Maintenance", "New Meeting Invite", "Action Item Update", "Security Alert", "Minutes Published"];
  const messages = [
    "Scheduled downtime tonight at 02:00 AM.",
    "You have been invited to 'Emergency Response Sync'.",
    "Status changed to 'Completed' for task #4023.",
    "Unusual login attempt detected from new device.",
    "Minutes for 'Cabinet Strategy' are now available for review."
  ];
  const types: Notification['type'][] = ['INFO', 'INFO', 'SUCCESS', 'ALERT', 'INFO'];
  
  const rand = Math.floor(Math.random() * titles.length);
  const newNote: Notification = {
    id: `n_${Date.now()}`,
    userId: 'all', 
    title: titles[rand],
    message: messages[rand],
    timestamp: new Date().toISOString(),
    isRead: false,
    type: types[rand]
  };
  
  notifications.unshift(newNote);
  return newNote;
};

export const getToDos = async (userId: string): Promise<ToDoItem[]> => {
  return new Promise(resolve => setTimeout(() => {
    const userToDos = toDos.filter(t => t.userId === userId);
    resolve(userToDos.sort((a, b) => {
        if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
        const pMap = { HIGH: 3, MEDIUM: 2, LOW: 1 };
        if (pMap[a.priority as keyof typeof pMap] !== pMap[b.priority as keyof typeof pMap]) {
            return pMap[b.priority as keyof typeof pMap] - pMap[a.priority as keyof typeof pMap];
        }
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    }));
  }, 400));
};

export const createToDo = async (item: ToDoItem): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    toDos.unshift(item);
    resolve();
  }, 300));
};

export const updateToDo = async (id: string, updates: Partial<ToDoItem>): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    const index = toDos.findIndex(t => t.id === id);
    if (index !== -1) {
      toDos[index] = { ...toDos[index], ...updates };
    }
    resolve();
  }, 300));
};

export const deleteToDo = async (id: string): Promise<void> => {
  return new Promise(resolve => setTimeout(() => {
    toDos = toDos.filter(t => t.id !== id);
    resolve();
  }, 300));
};

export const bulkCreateToDos = async (items: ToDoItem[]): Promise<void> => {
    return new Promise(resolve => setTimeout(() => {
        toDos = [...items, ...toDos];
        resolve();
    }, 500));
};

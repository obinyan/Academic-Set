// The data collections and the database table each one is stored in.
// Shared by the server (lib/server/*) and the migration generator.
export const COLLECTIONS = {
  institutions: "institutions",
  users: "users",
  years: "year_groups",
  subjects: "subjects",
  assignments: "assignments",
  assessments: "assessments",
  attempts: "attempts",
  incidents: "incidents",
  attendance: "attendance",
  lessons: "lessons",
  tasks: "tasks",
  submissions: "submissions",
  feeItems: "fee_items",
  payments: "payments",
  messages: "space_messages",
  dms: "direct_messages",
  resources: "resources",
  notes: "study_notes",
  groups: "study_groups",
  groupPosts: "group_posts",
  classLeads: "class_leads",
  events: "school_events",
  recordRequests: "record_requests",
  guardianLinks: "guardian_links",
  notices: "notices",
  licenceKeys: "licence_keys",
} as const;
export type CollectionName = keyof typeof COLLECTIONS;
export const COLLECTION_NAMES = Object.keys(COLLECTIONS) as CollectionName[];

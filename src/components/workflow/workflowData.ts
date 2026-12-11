export interface WalkthroughBeat {
  id: string;
  label: string;
  userAction: string;
  systemResponse: string;
  outcome: string;
  durationMs: number;
}

export interface WalkthroughStep {
  index: number;
  number: string;
  title: string;
  shortTitle: string;
  description: string;
  caption: string;
  workspaceViewTitle: string;
  beats: WalkthroughBeat[];
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    index: 0,
    number: '01',
    title: 'Add Your Contracts',
    shortTitle: 'Add Contracts',
    description:
      'Bring all your agreements into one organized workspace. Upload a PDF or record key details in seconds so every contract starts with structured, searchable data.',
    caption: 'All your contracts, organized in one place.',
    workspaceViewTitle: 'Contracts Repository',
    beats: [
      {
        id: 'open-add',
        label: 'Open upload form',
        userAction: 'Opens the Contract Guard dashboard and selects Add Contract.',
        systemResponse: 'Launches the structured contract intake workspace.',
        outcome: 'Ready to capture a new agreement without spreadsheets.',
        durationMs: 2500,
      },
      {
        id: 'upload-pdf',
        label: 'Upload agreement PDF',
        userAction: 'Moves ABC_Services_Agreement.pdf from computer into the upload dropzone.',
        systemResponse: 'Validates the PDF and attaches it securely to the draft record.',
        outcome: 'Original document is preserved alongside structured metadata.',
        durationMs: 2800,
      },
      {
        id: 'fill-fields',
        label: 'Complete key details',
        userAction: 'Confirms contract name, parties, department, start date, expiry date, and notice period.',
        systemResponse: 'Verifies required fields and links the agreement to IT & Infrastructure.',
        outcome: 'Every critical term is indexed and searchable.',
        durationMs: 3200,
      },
      {
        id: 'save-dashboard',
        label: 'Save to dashboard',
        userAction: 'Clicks Save Contract to finalize the entry.',
        systemResponse: 'Confirms upload and adds the record to the live portfolio table.',
        outcome: 'ABC Services Agreement appears immediately in the dashboard.',
        durationMs: 3200,
      },
    ],
  },
  {
    index: 1,
    number: '02',
    title: 'Track Important Dates',
    shortTitle: 'Track Dates',
    description:
      'Never lose track of important contract deadlines. Contract Guard reads start dates, expiration dates, and notice windows, then plots every milestone onto a unified calendar.',
    caption: 'Stay informed about every important deadline.',
    workspaceViewTitle: 'Deadline & Calendar Tracker',
    beats: [
      {
        id: 'scan-document',
        label: 'Scan agreement clauses',
        userAction: 'Opens the uploaded agreement for automated date inspection.',
        systemResponse: 'Scans the document text to locate term and renewal clauses.',
        outcome: 'Key milestone clauses are detected automatically.',
        durationMs: 2500,
      },
      {
        id: 'highlight-dates',
        label: 'Extract critical dates',
        userAction: 'Reviews highlighted start, expiration, and 60-day notice dates.',
        systemResponse: 'Extracts 01 Jan 2026 start, 31 Dec 2026 expiry, and 01 Nov 2026 notice cutoff.',
        outcome: 'Exact deadlines are structured with zero manual calculation.',
        durationMs: 2900,
      },
      {
        id: 'calendar-countdown',
        label: 'Map to calendar & countdown',
        userAction: 'Views the expiration date placed on the renewal calendar.',
        systemResponse: 'Links the milestone to a live countdown stepping from 90 to 60 to 30 days.',
        outcome: 'Remaining time before expiry is visible at a glance.',
        durationMs: 3400,
      },
      {
        id: 'categorize-status',
        label: 'Categorize expiry status',
        userAction: 'Checks the upcoming expirations summary across the portfolio.',
        systemResponse: 'Groups contracts into Safe, Attention, and Urgent renewal tiers.',
        outcome: 'Teams prioritize the highest-urgency agreements first.',
        durationMs: 3100,
      },
    ],
  },
  {
    index: 2,
    number: '03',
    title: 'Get Timely Reminders',
    shortTitle: 'Timely Reminders',
    description:
      'Receive alerts before important deadlines so you have enough time to take action. Multi-stage reminders fire automatically well ahead of every notice cutoff.',
    caption: 'The right reminder, at the right time.',
    workspaceViewTitle: 'Renewal Alerts & Escalations',
    beats: [
      {
        id: 'monitor-deadlines',
        label: 'Monitor saved schedules',
        userAction: 'Relies on automated background monitoring across all active agreements.',
        systemResponse: 'Tracks the 90, 60, 30, 15, 7, and 1 day reminder schedule as expiry nears.',
        outcome: 'No approaching deadline goes unnoticed.',
        durationMs: 2600,
      },
      {
        id: 'trigger-alerts',
        label: 'Deliver staged alerts',
        userAction: 'Sees scheduled alerts arrive in sequence before the notice window closes.',
        systemResponse: 'Rings the notification center and dispatches tiered reminders.',
        outcome: 'Stakeholders receive clear advance warning.',
        durationMs: 2900,
      },
      {
        id: 'highlight-reminder',
        label: 'Surface 30-day alert',
        userAction: 'Reads the 30-day expiration notice for ABC Services Agreement.',
        systemResponse: 'Presents the exact deadline context with a direct Review Contract action.',
        outcome: 'Actionable context is one click away.',
        durationMs: 3100,
      },
      {
        id: 'open-review',
        label: 'Open contract review',
        userAction: 'Clicks Review Contract directly from the reminder card.',
        systemResponse: 'Opens the agreement action summary with owner and next steps ready.',
        outcome: 'Renewal review begins well before automatic lock-in.',
        durationMs: 3100,
      },
    ],
  },
  {
    index: 3,
    number: '04',
    title: 'Renew With Confidence',
    shortTitle: 'Renew Confidently',
    description:
      'Make informed renewal decisions with a structured review and approval process. Guide every agreement from evaluation to sign-off while preserving a complete audit history.',
    caption: 'Make better decisions and maintain a complete contract history.',
    workspaceViewTitle: 'Renewal & Approval Pipeline',
    beats: [
      {
        id: 'stage-review',
        label: 'Review terms & clauses',
        userAction: 'Opens the expiring ABC Services Agreement and inspects pricing and SLA terms.',
        systemResponse: 'Moves the contract into Stage 1 (Review) and highlights renewal clauses.',
        outcome: 'Decision makers evaluate performance before committing.',
        durationMs: 2700,
      },
      {
        id: 'stage-negotiation',
        label: 'Negotiate updated terms',
        userAction: 'Initiates renewal discussion and logs revised pricing and term length.',
        systemResponse: 'Advances pipeline to Stage 2 (Negotiation) and tracks proposed changes.',
        outcome: 'Commercial improvements ($1,500/yr savings) are documented cleanly.',
        durationMs: 2900,
      },
      {
        id: 'stage-approval',
        label: 'Complete approval sign-off',
        userAction: 'Submits final renewal package to Legal and Finance approvers.',
        systemResponse: 'Advances to Stage 3 (Approval) and records verified executive sign-off.',
        outcome: 'Every renewal follows clear governance and accountability.',
        durationMs: 2900,
      },
      {
        id: 'stage-renewal',
        label: 'Record renewal & history',
        userAction: 'Finalizes renewal for the new 24-month cycle.',
        systemResponse: 'Updates the active dashboard record and appends an immutable timeline entry.',
        outcome: 'Renewed contract goes live with complete historical audit records.',
        durationMs: 3400,
      },
    ],
  },
];

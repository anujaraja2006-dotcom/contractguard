export interface WalkthroughPhase {
  id: string;
  label: string;
  detail: string;
}

export interface WalkthroughStep {
  id: number;
  number: string;
  title: string;
  description: string;
  caption: string;
  userAction: string;
  systemResponse: string;
  finalOutcome: string;
  phases: WalkthroughPhase[];
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 0,
    number: '01',
    title: 'Add Your Contracts',
    description: 'Bring all your agreements into one organized workspace.',
    caption: 'All your contracts, organized in one place.',
    userAction: 'Click "Add Contract", upload a PDF or enter agreement details, and click Save.',
    systemResponse:
      'Validates the file, maps contract fields (parties, department, dates, notice period), and indexes the record.',
    finalOutcome:
      'The contract immediately appears in your centralized Contract Guard dashboard ready for tracking.',
    phases: [
      {
        id: 'open-add',
        label: 'Click Add Contract',
        detail: 'Open the Contract Guard dashboard and select Add Contract.',
      },
      {
        id: 'upload-pdf',
        label: 'Upload PDF Document',
        detail: 'Move the agreement file into the upload area with instant verification.',
      },
      {
        id: 'fill-fields',
        label: 'Complete Contract Details',
        detail: 'Populate name, parties, department, start date, expiration, and notice period.',
      },
      {
        id: 'saved-dashboard',
        label: 'Saved to Dashboard',
        detail: 'Click Save to publish the active agreement inside the dashboard.',
      },
    ],
  },
  {
    id: 1,
    number: '02',
    title: 'Track Important Dates',
    description: 'Never lose track of important contract deadlines.',
    caption: 'Stay informed about every important deadline.',
    userAction: 'Open any saved contract to inspect automatically extracted dates and deadlines.',
    systemResponse:
      'Scans the contract, identifies start, expiration, and notice dates, and places them onto the calendar.',
    finalOutcome:
      'Live day countdowns and expiration categories keep every upcoming milestone visible at a glance.',
    phases: [
      {
        id: 'scan-doc',
        label: 'Scan Contract Document',
        detail: 'Contract Guard reads the agreement structure and key date clauses.',
      },
      {
        id: 'highlight-dates',
        label: 'Highlight Key Deadlines',
        detail: 'Identifies start date, expiration date, and mandatory notice period.',
      },
      {
        id: 'plot-calendar',
        label: 'Sync to Visual Calendar',
        detail: 'Plots expiration and notice cutoff dates directly on the renewal calendar.',
      },
      {
        id: 'live-countdown',
        label: 'Monitor Live Countdown',
        detail: 'Tracks remaining days (90d → 60d → 30d) and categorizes urgency.',
      },
    ],
  },
  {
    id: 2,
    number: '03',
    title: 'Get Timely Reminders',
    description:
      'Receive alerts before important deadlines so you have enough time to take action.',
    caption: 'The right reminder, at the right time.',
    userAction: 'Receive an automated alert and click "Review Contract" to inspect required actions.',
    systemResponse:
      'Monitors approaching expiration dates and triggers multi-stage reminders at 90, 60, 30, 15, 7, and 1 day prior.',
    finalOutcome:
      'Stakeholders act well ahead of notice cutoffs, eliminating surprise auto-renewals.',
    phases: [
      {
        id: 'monitor-horizon',
        label: 'Monitor Deadline Horizon',
        detail: 'Tracks calendar progress across 90, 60, 30, 15, 7, and 1-day intervals.',
      },
      {
        id: 'trigger-alerts',
        label: 'Generate Staged Alerts',
        detail: 'Notification bell signals incoming deadline reminders in priority order.',
      },
      {
        id: 'deliver-reminder',
        label: 'Deliver Actionable Notice',
        detail: 'Displays clear alert: "ABC Services Agreement expires in 30 days."',
      },
      {
        id: 'review-action',
        label: 'Open Review Checklist',
        detail: 'Click "Review Contract" to immediately inspect obligations and next steps.',
      },
    ],
  },
  {
    id: 3,
    number: '04',
    title: 'Renew With Confidence',
    description:
      'Make informed renewal decisions with a structured review and approval process.',
    caption: 'Make better decisions and maintain a complete contract history.',
    userAction:
      'Review clauses, negotiate updated terms, submit for approval, and finalize renewal.',
    systemResponse:
      'Guides the contract through Review → Negotiation → Approval → Renewal and records every sign-off.',
    finalOutcome:
      'The renewed contract updates in the dashboard with a complete, auditable historical timeline.',
    phases: [
      {
        id: 'stage-review',
        label: 'Stage 1: Review',
        detail: 'Inspect expiring agreement terms, SLA performance, and notice window.',
      },
      {
        id: 'stage-negotiation',
        label: 'Stage 2: Negotiation',
        detail: 'Log vendor renewal proposals, pricing revisions, and updated clauses.',
      },
      {
        id: 'stage-approval',
        label: 'Stage 3: Approval',
        detail: 'Route to finance and legal owners for formal renewal confirmation.',
      },
      {
        id: 'stage-renewal',
        label: 'Stage 4: Renewal & History',
        detail: 'Publish renewed agreement and append a permanent audit record to the timeline.',
      },
    ],
  },
];

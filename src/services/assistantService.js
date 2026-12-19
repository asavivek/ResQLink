import {
  can,
  canAccessRoute,
  getHomeRouteForUser,
  isSafeInternalPath,
} from '../utils/permissions';

// Live Groq API calls are intentionally disabled in the browser so API keys
// are never exposed via VITE_* variables or client-side bundles. Configure a
// server-side backend proxy before re-enabling remote LLM or Whisper calls.
export function getActiveGroqKey() {
  return '';
}

export function isGroqConfigured() {
  return false;
}

export function getAssistantRoleProfile({ isAuthenticated, user, currentPath = '/' } = {}) {
  if (!isAuthenticated || !user) {
    if (String(currentPath).startsWith('/how-it-works')) {
      return {
        roleKey: 'PUBLIC',
        badgeTitle: 'Public Guide',
        welcomeText:
          'Viewing How ResQLink works. Ask about the 6 response stages, how to sign in, or how to request help.',
        quickReplies: [
          { label: 'How do I log in?', value: 'How do I log in?' },
          { label: 'Report emergency', value: 'Report an emergency' },
          { label: 'For volunteers', value: 'Tell me about volunteering' },
          { label: 'Contact desk', value: 'Open about page' },
        ],
      };
    }

    if (String(currentPath).startsWith('/disasters')) {
      return {
        roleKey: 'PUBLIC',
        badgeTitle: 'Public Guide',
        welcomeText:
          'Viewing Disaster response guidance. Need to report an active flood, fire, cyclone, or landslide?',
        quickReplies: [
          { label: 'Report emergency', value: 'Report an emergency' },
          { label: 'Call 112 helpline', value: 'Call 112' },
          { label: 'How do I log in?', value: 'How do I log in?' },
          { label: 'Media policy', value: 'Open media credits' },
        ],
      };
    }

    return {
      roleKey: 'PUBLIC',
      badgeTitle: 'Voice + Text',
      welcomeText:
        'Ask anything by typing or using the mic. I can explain workflows or open the page you need.',
      quickReplies: [
        { label: 'How do I log in?', value: 'How do I log in?' },
        { label: 'How website works', value: 'How does this website work?' },
        { label: 'Report emergency', value: 'Report an emergency' },
        { label: 'Volunteer guide', value: 'Tell me about volunteering' },
      ],
    };
  }

  if (can(user, 'emergency:create')) {
    return {
      roleKey: 'CITIZEN',
      badgeTitle: `Citizen Guide | ${user.fullName}`,
      welcomeText: `Signed in as ${user.fullName} (Citizen). Need to file an urgent request, track status, or contact support?`,
      quickReplies: [
        { label: 'Report emergency', value: 'Open report emergency form' },
        { label: 'Track my request', value: 'Open my tracking list' },
        { label: 'Request history', value: 'Open my request history' },
        { label: 'Helplines & support', value: 'Open citizen support' },
      ],
    };
  }

  if (can(user, 'assignment:respond')) {
    return {
      roleKey: 'VOLUNTEER',
      badgeTitle: `Volunteer Guide | ${user.fullName}`,
      welcomeText: `Signed in as ${user.fullName} (Volunteer). Manage your active assignments, availability, skills, or history.`,
      quickReplies: [
        { label: 'My assignments', value: 'Open volunteer assignments' },
        { label: 'Availability', value: 'Open volunteer availability' },
        { label: 'Skills & profile', value: 'Open volunteer profile' },
        { label: 'Task history', value: 'Open volunteer task history' },
      ],
    };
  }

  if (can(user, 'emergency:read_all')) {
    return {
      roleKey: 'COORDINATOR',
      badgeTitle: `Desk Guide | ${user.fullName}`,
      welcomeText: `Signed in as ${user.fullName} (Coordinator). Inspect intake queues, live map zones, responders, resources, or escalations.`,
      quickReplies: [
        { label: 'Incident queue', value: 'Open incident queue' },
        { label: 'Operations map', value: 'Open coordinator map' },
        { label: 'Volunteers list', value: 'Open available volunteers' },
        { label: 'Escalations', value: 'Open escalated alerts' },
      ],
    };
  }

  if (can(user, 'user:manage')) {
    return {
      roleKey: 'ADMIN',
      badgeTitle: `Admin Guide | ${user.fullName}`,
      welcomeText: `Signed in as ${user.fullName} (Admin). Manage accounts, volunteer approvals, platform settings, or audit logs.`,
      quickReplies: [
        { label: 'Manage users', value: 'Open admin users console' },
        { label: 'Volunteer approvals', value: 'Open volunteer approvals' },
        { label: 'Platform settings', value: 'Open platform configuration' },
        { label: 'Audit log', value: 'Open platform audit log' },
      ],
    };
  }

  return {
    roleKey: 'SIGNED_IN',
    badgeTitle: user.fullName || 'Account Guide',
    welcomeText: `Signed in as ${user.fullName || 'Member'}. Ask to navigate your portal or adjust theme and language.`,
    quickReplies: [
      { label: 'Go to dashboard', value: 'Open my dashboard' },
      { label: 'Switch dark mode', value: 'Switch to dark mode' },
    ],
  };
}

export async function transcribeAudioWithGroq(audioBlob, language = 'en') {
  void audioBlob;
  void language;
  // Disabled client-side: voice transcription requires a server-side proxy
  // so no third-party API credentials are ever shipped to the browser.
  return null;
}

const SYSTEM_PROMPT = `You are the ResQLink AI Help Assistant inside the ResQLink disaster relief coordination website.
Rules:
- Respect the user's current role and authentication state STRICTLY. If they are already signed in, NEVER suggest login/sign-up links unless they ask to sign out, and ONLY offer navigation inside their allowed portal:
  - CITIZEN: "/citizen/dashboard", "/citizen/report", "/citizen/track", "/citizen/history", "/citizen/support"
  - VOLUNTEER: "/volunteer/dashboard", "/volunteer/availability", "/volunteer/profile", "/volunteer/history"
  - COORDINATOR: "/coordinator/dashboard", "/coordinator/map", "/coordinator/volunteers", "/coordinator/resources", "/coordinator/escalations"
  - ADMIN: "/admin/dashboard", "/admin/approvals", "/admin/platform", "/admin/audit"
  - PUBLIC (anonymous): "/", "/disasters", "/disasters/flood", "/disasters/landslide", "/disasters/fire", "/disasters/cyclone", "/disasters/rescue", "/how-it-works", "/citizens", "/volunteers", "/organisations", "/about", "/credits", "/login", "/register", "/staff/login", "/forgot-password"
- Keep answers brief (2 to 3 sentences), calm, and practical. No emojis, no hype adjectives.
- Never claim ResQLink is an official government service. Remind 112 first for life-threatening danger.
- For anonymous users asking how/where to log in: set navigateTo="/login", pendingTopic="auth_has_account", autoClose=false, and ask whether they already signed up.
- When a request is fulfilled without needing login clarification, ask if they want anything else (pendingTopic="anything_else", autoClose=true) with quickReplies for their role or "Yes, ask more" / "No, thanks".

Return ONLY valid JSON:
{
  "reply": "string",
  "navigateTo": "internal route path or null",
  "navigateLabel": "short destination label or null",
  "pendingTopic": "auth_has_account | anything_else | closing_wait | null",
  "autoClose": true | false,
  "action": { "type": "theme", "value": "light | dark | system" } | { "type": "language", "value": "en | ta | hi" } | { "type": "textSize", "value": "large | normal" } | { "type": "call", "value": "112 | 108 | 101" } | null,
  "quickReplies": [{ "label": "short label", "value": "message to send" }]
}`;

function sanitizeNavigatePath(rawPath, user) {
  if (!rawPath || typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!isSafeInternalPath(trimmed)) return null;
  const basePath = trimmed.split('?')[0];
  if (
    basePath.startsWith('/citizen') ||
    basePath.startsWith('/volunteer') ||
    basePath.startsWith('/coordinator') ||
    basePath.startsWith('/admin')
  ) {
    // Allow citizen/report redirect for anonymous users (ProtectedRoute handles ?next), otherwise verify role
    if (!user && basePath.startsWith('/citizen/report')) return trimmed;
    if (!canAccessRoute(user, basePath)) return null;
  }
  return trimmed;
}

function withAnythingElsePrompt(result, roleProfile) {
  if (
    !result ||
    result.pendingTopic === 'auth_has_account' ||
    result.pendingTopic === 'closing_wait'
  ) {
    return result;
  }

  if (result.autoClose) {
    const baseReply = result.reply.trim();
    const asksAlready = /anything else|ask something else/i.test(baseReply);
    return {
      ...result,
      reply: asksAlready ? baseReply : `${baseReply} Would you like to ask anything else?`,
      pendingTopic: 'anything_else',
      autoClose: true,
      quickReplies:
        result.quickReplies?.length > 0
          ? result.quickReplies
          : [
              { label: 'Yes, ask more', value: 'Yes I want to ask something else' },
              { label: 'No, thanks', value: 'No nothing else' },
            ],
    };
  }

  return {
    ...result,
    quickReplies:
      result.quickReplies?.length > 0
        ? result.quickReplies
        : roleProfile.quickReplies.slice(0, 3),
  };
}

function roleRestrictedReply(requiredLabel, roleProfile, user) {
  const home = getHomeRouteForUser(user);
  return {
    reply: `Your current signed-in account does not have access to ${requiredLabel}. I can help you navigate within your own portal instead.`,
    navigateTo: null,
    navigateLabel: null,
    pendingTopic: null,
    autoClose: false,
    action: null,
    quickReplies: [
      ...roleProfile.quickReplies.slice(0, 2),
      { label: 'My dashboard', value: `Open ${home}` },
    ],
  };
}

function buildFallbackResponse(rawMessage, context = {}) {
  const msg = String(rawMessage || '').trim();
  const lower = msg.toLowerCase();
  const { isAuthenticated, user, pendingTopic, currentPath } = context;
  const roleProfile = getAssistantRoleProfile({ isAuthenticated, user, currentPath });

  // 0. Follow-up: "Would you like to ask anything else?"
  if (pendingTopic === 'anything_else') {
    if (
      /^(no|nope|nothing|nothing else|no thanks|thank you|thanks|done|all good|i am good|im good|thats all|that's all|close|bye)[.! ]*$/i.test(
        lower
      ) ||
      /\b(no more|nothing else|no thanks|do not need|don't need)\b/i.test(lower)
    ) {
      return {
        reply:
          'Glad to help. Waiting 10 seconds and closing now. Click the AI icon anytime if you need assistance.',
        navigateTo: null,
        navigateLabel: null,
        pendingTopic: 'closing_wait',
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    if (
      /^(yes|yeah|yep|sure|one more|yes please|ask more|another question)[.! ]*$/i.test(
        lower
      ) ||
      /\b(ask something else|another question|ask more)\b/i.test(lower)
    ) {
      return {
        reply: 'Sure. Type or use the mic to ask your next question.',
        navigateTo: null,
        navigateLabel: null,
        pendingTopic: null,
        autoClose: false,
        action: null,
        quickReplies: roleProfile.quickReplies.slice(0, 4),
      };
    }
  }

  // 1. Follow-up: Anonymous sign-up check for login
  if (pendingTopic === 'auth_has_account') {
    if (
      /\b(no|not yet|nope|haven't|havent|never|new|sign up|signup|register|create)\b/.test(
        lower
      )
    ) {
      return {
        reply:
          'No problem. Taking you to Create account now: select Citizen or Volunteer, enter your details, and verify with the 6-digit code.',
        navigateTo: '/register',
        navigateLabel: 'Create account (/register)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    if (/\b(staff|coordinator|admin|ngo|dispatch)\b/.test(lower)) {
      return {
        reply:
          'Opening Staff sign-in for Coordinators and Administrators. Staff accounts are invited by admins rather than self-registered.',
        navigateTo: '/staff/login',
        navigateLabel: 'Staff sign-in (/staff/login)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    if (/\b(yes|yeah|yep|already|have|signed up|existing|account)\b/.test(lower)) {
      return {
        reply:
          'You are all set on Sign in. Enter your registered email and password, use the eye toggle to check typing, and press Sign in.',
        navigateTo: '/login',
        navigateLabel: 'Sign in (/login)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
  }

  // 2. Polite done/thanks
  if (/^(thanks|thank you|ok|okay|got it|done|close|bye|goodbye|cool|great|nice)[.! ]*$/i.test(lower)) {
    return {
      reply: 'Glad to help. Waiting 10 seconds and closing now. Click the icon anytime if you need guidance.',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: 'closing_wait',
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }

  // 3. Greetings & role-aware capability summary
  if (/^(hi|hello|hey|namaste|vanakkam|good morning|good evening)\b/i.test(lower)) {
    return {
      reply: roleProfile.welcomeText,
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: false,
      action: null,
      quickReplies: roleProfile.quickReplies.slice(0, 4),
    };
  }
  if (
    /\b(who are you|what can you do|your name|help me)\b/.test(lower) &&
    msg.split(/\s+/).length <= 6
  ) {
    return {
      reply: roleProfile.welcomeText,
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: false,
      action: null,
      quickReplies: roleProfile.quickReplies.slice(0, 4),
    };
  }

  // 4. Explicit UI controls: Theme, Text size, Language
  if (/\b(dark mode|dark theme|night mode|turn on dark|go dark)\b/.test(lower)) {
    return {
      reply: 'Switched to Dark mode.',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: { type: 'theme', value: 'dark' },
      quickReplies: [],
    };
  }
  if (/\b(light mode|light theme|day mode|white theme|go light)\b/.test(lower)) {
    return {
      reply: 'Switched to Light mode with the warm paper background.',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: { type: 'theme', value: 'light' },
      quickReplies: [],
    };
  }
  if (/\b(system mode|auto mode|auto theme|system theme)\b/.test(lower)) {
    return {
      reply: 'Theme set to follow your system appearance.',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: { type: 'theme', value: 'system' },
      quickReplies: [],
    };
  }
  if (/\b(big text|large text|larger text|bigger font|increase text|text size)\b/.test(lower)) {
    return {
      reply: 'Increased text scaling across the site for easier reading.',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: { type: 'textSize', value: 'large' },
      quickReplies: [],
    };
  }
  if (/\b(tamil|தமிழ்)\b/.test(lower)) {
    return {
      reply: 'Display language switched to Tamil (தமிழ்).',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: { type: 'language', value: 'ta' },
      quickReplies: [],
    };
  }
  if (/\b(hindi|हिन्दी|हिंदी)\b/.test(lower)) {
    return {
      reply: 'Display language switched to Hindi.',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: { type: 'language', value: 'hi' },
      quickReplies: [],
    };
  }
  if (/\b(english)\b/.test(lower) && /\b(language|switch|change|use|translate)\b/.test(lower)) {
    return {
      reply: 'Display language switched to English.',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: { type: 'language', value: 'en' },
      quickReplies: [],
    };
  }

  // 5. Role-specific portal intents when authenticated!
  if (isAuthenticated && user) {
    // Direct ticket lookup for Citizen
    const ticketMatch = msg.match(/\b(RSQ\d{3,6})\b/i);
    if (ticketMatch) {
      if (!can(user, 'emergency:read_own')) {
        return roleRestrictedReply('citizen tracking by reference ID', roleProfile, user);
      }
      const id = ticketMatch[1].toUpperCase();
      return {
        reply: `Opening live tracking for your request ${id}.`,
        navigateTo: `/citizen/track/${id}`,
        navigateLabel: `Track ${id}`,
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    // Citizen routes
    if (/\b(track|status|progress|my active request|tracking list)\b/.test(lower)) {
      if (!can(user, 'emergency:read_own')) {
        return roleRestrictedReply('the Citizen request tracker', roleProfile, user);
      }
      return {
        reply: 'Opening your Request Tracking list where you can monitor live 9-stage status updates.',
        navigateTo: '/citizen/track',
        navigateLabel: 'Track request (/citizen/track)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    if (/\b(history|past request|completed request|task history)\b/.test(lower)) {
      if (can(user, 'history:read_own')) {
        return {
          reply: 'Opening your Citizen request history.',
          navigateTo: '/citizen/history',
          navigateLabel: 'History (/citizen/history)',
          pendingTopic: null,
          autoClose: true,
          action: null,
          quickReplies: [],
        };
      }
      if (can(user, 'volunteer:history_read')) {
        return {
          reply: 'Opening your completed Volunteer task history.',
          navigateTo: '/volunteer/history',
          navigateLabel: 'History (/volunteer/history)',
          pendingTopic: null,
          autoClose: true,
          action: null,
          quickReplies: [],
        };
      }
      return roleRestrictedReply('request history', roleProfile, user);
    }

    if (/\b(citizen support|helplines & support|open support|support desk)\b/.test(lower)) {
      if (can(user, 'support:contact')) {
        return {
          reply: 'Opening the Citizen support desk with clickable emergency helplines and contact details.',
          navigateTo: '/citizen/support',
          navigateLabel: 'Support (/citizen/support)',
          pendingTopic: null,
          autoClose: true,
          action: null,
          quickReplies: [],
        };
      }
    }

    // Volunteer routes
    if (/\b(assignment|volunteer assignments|accept task|assigned task)\b/.test(lower)) {
      if (!can(user, 'assignment:respond')) {
        return roleRestrictedReply('the Volunteer assignments desk', roleProfile, user);
      }
      return {
        reply: 'Opening your Volunteer assignments list.',
        navigateTo: '/volunteer/dashboard',
        navigateLabel: 'Assignments (/volunteer/dashboard)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    if (/\b(availability|go online|toggle availability)\b/.test(lower)) {
      if (!can(user, 'volunteer:toggle_availability')) {
        return roleRestrictedReply('Volunteer availability controls', roleProfile, user);
      }
      return {
        reply: 'Opening Volunteer availability so you can toggle active dispatch status.',
        navigateTo: '/volunteer/availability',
        navigateLabel: 'Availability (/volunteer/availability)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    if (/\b(profile|skills|radius|onboarding)\b/.test(lower)) {
      if (!can(user, 'volunteer:profile_edit')) {
        return roleRestrictedReply('Volunteer profile & skills', roleProfile, user);
      }
      return {
        reply: 'Opening your Volunteer skills and zone profile.',
        navigateTo: '/volunteer/profile',
        navigateLabel: 'Profile (/volunteer/profile)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    // Coordinator routes
    if (/\b(queue|incident queue|triage)\b/.test(lower)) {
      if (!can(user, 'emergency:read_all')) {
        return roleRestrictedReply('the Coordinator intake queue', roleProfile, user);
      }
      return {
        reply: 'Opening the Coordinator incident triage queue.',
        navigateTo: '/coordinator/dashboard',
        navigateLabel: 'Queue (/coordinator/dashboard)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    if (/\b(operations map|coordinator map|zone map|live map)\b/.test(lower)) {
      if (!can(user, 'emergency:read_all')) {
        return roleRestrictedReply('the Operations map', roleProfile, user);
      }
      return {
        reply: 'Opening the Coordinator operations map.',
        navigateTo: '/coordinator/map',
        navigateLabel: 'Map (/coordinator/map)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    if (/\b(available volunteers|volunteers list)\b/.test(lower)) {
      if (!can(user, 'volunteer:read_available')) {
        return roleRestrictedReply('the available responders list', roleProfile, user);
      }
      return {
        reply: 'Opening available verified volunteers for dispatch matching.',
        navigateTo: '/coordinator/volunteers',
        navigateLabel: 'Volunteers (/coordinator/volunteers)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    if (/\b(resource|relief kit|allocate|stock)\b/.test(lower)) {
      if (!can(user, 'resource:allocate')) {
        return roleRestrictedReply('resource allocation', roleProfile, user);
      }
      return {
        reply: 'Opening Coordinator relief resource allocation.',
        navigateTo: '/coordinator/resources',
        navigateLabel: 'Resources (/coordinator/resources)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    if (/\b(escalation|escalated)\b/.test(lower)) {
      if (!can(user, 'emergency:escalate')) {
        return roleRestrictedReply('escalated incident management', roleProfile, user);
      }
      return {
        reply: 'Opening Coordinator escalations console for overdue alerts.',
        navigateTo: '/coordinator/escalations',
        navigateLabel: 'Escalations (/coordinator/escalations)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    // Admin routes
    if (/\b(manage users|users console|user list|suspend|create coordinator)\b/.test(lower)) {
      if (!can(user, 'user:manage')) {
        return roleRestrictedReply('the Admin user governance console', roleProfile, user);
      }
      return {
        reply: 'Opening Admin User Management.',
        navigateTo: '/admin/dashboard',
        navigateLabel: 'Users (/admin/dashboard)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    if (/\b(volunteer approvals|approve volunteer|pending approval)\b/.test(lower)) {
      if (!can(user, 'user:manage')) {
        return roleRestrictedReply('Volunteer approvals', roleProfile, user);
      }
      return {
        reply: 'Opening Admin Volunteer Approvals.',
        navigateTo: '/admin/approvals',
        navigateLabel: 'Approvals (/admin/approvals)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    if (/\b(platform configuration|platform settings|config)\b/.test(lower)) {
      if (!can(user, 'platform:config')) {
        return roleRestrictedReply('Platform configuration', roleProfile, user);
      }
      return {
        reply: 'Opening Admin Platform Configuration.',
        navigateTo: '/admin/platform',
        navigateLabel: 'Platform (/admin/platform)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    if (/\b(audit log|audit)\b/.test(lower)) {
      if (!can(user, 'audit:read')) {
        return roleRestrictedReply('the Platform audit log', roleProfile, user);
      }
      return {
        reply: 'Opening Admin Audit Log.',
        navigateTo: '/admin/audit',
        navigateLabel: 'Audit log (/admin/audit)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    if (/\b(dashboard|my portal|home)\b/.test(lower)) {
      const home = getHomeRouteForUser(user);
      return {
        reply: `Opening your portal dashboard (${home}).`,
        navigateTo: home,
        navigateLabel: 'Your dashboard',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
  }

  // 6. Common operational FAQs (privacy, uploads, government/cost, pending account, escalations)
  if (/\b(privacy|phone number|address|who sees|hidden|safe)\b/.test(lower)) {
    return {
      reply:
        'Your exact street address and phone stay hidden from volunteers before acceptance. Only duty coordinators and the volunteer who accepts your request can view full contact details.',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }
  if (/\b(photo|image|upload|picture|file size|format|mb|jpeg|png|webp)\b/.test(lower)) {
    return {
      reply:
        'In Step 4 of Report Emergency you can optionally upload one photo (JPEG, PNG, or WebP up to 5 MB). Images help duty coordinators confirm hazard severity.',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }
  if (/\b(government|official|private|independent|free|cost|money|pay)\b/.test(lower)) {
    return {
      reply:
        'ResQLink is a free, independent volunteer coordination platform and is not an official government service. Always call 112, 108, or 101 first for life-threatening emergencies.',
      navigateTo: isAuthenticated ? null : '/about',
      navigateLabel: isAuthenticated ? null : 'About ResQLink (/about)',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }
  if (/\b(pending|approval|suspended|approve|blocked|verify)\b/.test(lower)) {
    return {
      reply:
        'New volunteer accounts verify their email with a 6-digit code and stay pending until an administrator approves onboarding before accepting field assignments.',
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }
  if (/\b(escalat|overdue|timeout|long|response time|how long|stages|9 status)\b/.test(lower)) {
    return {
      reply:
        'Requests move through 9 stages from Submitted to Resolved. Coordinators review severity immediately, and unassigned overdue requests raise an Escalated alert.',
      navigateTo: isAuthenticated ? null : '/how-it-works',
      navigateLabel: isAuthenticated ? null : 'See 3D workflow (/how-it-works)',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }

  // 7. Helpline calls
  if (/\b(call 112|call 108|call 101|ambulance|fire engine|police|helpline|emergency number)\b/.test(lower)) {
    const num = /\b108\b|ambulance/.test(lower)
      ? '108'
      : /\b101\b|fire/.test(lower)
      ? '101'
      : '112';
    return {
      reply: `Opening direct dial confirmation for helpline ${num}.`,
      navigateTo: null,
      navigateLabel: null,
      pendingTopic: null,
      autoClose: true,
      action: { type: 'call', value: num },
      quickReplies: [],
    };
  }

  // 8. Anonymous Ticket tracking
  const ticketMatch = msg.match(/\b(RSQ\d{3,6})\b/i);
  if (ticketMatch && !isAuthenticated) {
    const id = ticketMatch[1].toUpperCase();
    return {
      reply: `Opening tracking for ${id}. You will sign in as the reporting citizen first, then return straight to that ticket.`,
      navigateTo: `/citizen/track/${id}`,
      navigateLabel: `Track ${id}`,
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }

  // 9. Auth routes (never offer public login/signup if already signed in unless explicitly asking about sign-in page)
  if (/\b(forgot password|reset password|lost password|password)\b/.test(lower)) {
    return {
      reply: 'Opening Password Reset so you can request a 6-digit reset code.',
      navigateTo: '/forgot-password',
      navigateLabel: 'Reset password (/forgot-password)',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }

  if (/\b(log in|login|sign in|signin|my account|account)\b/.test(lower)) {
    if (isAuthenticated && user) {
      const home = getHomeRouteForUser(user);
      return {
        reply: `You are already signed in as ${user.fullName}. Taking you to your portal dashboard.`,
        navigateTo: home,
        navigateLabel: 'Your dashboard',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    return {
      reply:
        'I have opened the Sign in page for Citizens and Volunteers. Have you already signed up, or do you need to create an account first?',
      navigateTo: '/login',
      navigateLabel: 'Sign in (/login)',
      pendingTopic: 'auth_has_account',
      autoClose: false,
      action: null,
      quickReplies: [
        { label: 'Yes, already signed up', value: 'Yes I already signed up' },
        { label: 'No, take me to Sign up', value: 'No I have not signed up yet' },
        { label: 'Staff / Coordinator login', value: 'I am coordinator staff' },
      ],
    };
  }

  if (/\b(sign up|signup|register|create account|new account)\b/.test(lower)) {
    if (isAuthenticated && user) {
      return {
        reply: `You are already signed in as ${user.fullName}. Use Sign out in the top bar if you want to register a different account.`,
        navigateTo: null,
        navigateLabel: null,
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    const isVol = /\bvolunteer\b/.test(lower);
    return {
      reply: isVol
        ? 'Opening Volunteer registration. Complete your details and verify with your 6-digit code.'
        : 'Opening Create account. Choose Citizen or Volunteer, enter your details, and verify.',
      navigateTo: isVol ? '/register?role=VOLUNTEER' : '/register',
      navigateLabel: isVol ? 'Volunteer sign-up' : 'Create account (/register)',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }

  // 10. Report Emergency (strictly check Citizen permission if signed in!)
  if (
    /\b(report|emergency|flood|landslide|fire|cyclone|rescue|medical|shelter|food|water|trapped)\b/.test(
      lower
    )
  ) {
    if (isAuthenticated && user && !can(user, 'emergency:create')) {
      return roleRestrictedReply('emergency report submission (Citizen role only)', roleProfile, user);
    }

    if (/\b(disasters|gallery|photos|images|scenes)\b/.test(lower)) {
      return {
        reply: 'Opening Disasters gallery with verified field scenes.',
        navigateTo: '/disasters',
        navigateLabel: 'Disasters (/disasters)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    const catMap = [
      { re: /\bflood|water|boat\b/, code: 'FLOOD_RESCUE', page: '/disasters/flood' },
      { re: /\bfire|smoke|burn\b/, code: 'FIRE', page: '/disasters/fire' },
      { re: /\bmedical|injured|hospital|medicine|dialysis\b/, code: 'MEDICAL', page: null },
      { re: /\bshelter|cyclone|roof|storm\b/, code: 'SHELTER', page: '/disasters/cyclone' },
      { re: /\bfood|ration|meal\b/, code: 'FOOD', page: null },
      { re: /\blandslide|collapse|debris\b/, code: 'OTHER', page: '/disasters/landslide' },
    ];
    const matched = catMap.find((c) => c.re.test(lower));

    if (!isAuthenticated && matched?.page && /\b(about|photos|view|info|show|learn|page)\b/.test(lower)) {
      return {
        reply: 'Opening that disaster response page with guidance and field photos.',
        navigateTo: matched.page,
        navigateLabel: matched.page,
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }

    const target = matched
      ? `/citizen/report?category=${matched.code}`
      : '/citizen/report';

    return {
      reply: isAuthenticated
        ? 'Call 112 first for immediate danger. Opening the 5-step Report Emergency form now.'
        : 'Call 112 first for immediate danger. Opening Report Emergency (sign in as Citizen first and you will return automatically).',
      navigateTo: target,
      navigateLabel: 'Report emergency',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }

  // 11. Public pages (for anonymous visitors or explicit public info requests)
  if (/\b(staff login|staff sign|coordinator|admin|ngo)\b/.test(lower)) {
    if (isAuthenticated && user) {
      return roleRestrictedReply('another staff console', roleProfile, user);
    }
    if (/\b(login|sign in|portal|desk|access)\b/.test(lower)) {
      return {
        reply: 'Opening Staff sign-in for Coordinators and Administrators.',
        navigateTo: '/staff/login',
        navigateLabel: 'Staff sign-in (/staff/login)',
        pendingTopic: null,
        autoClose: true,
        action: null,
        quickReplies: [],
      };
    }
    return {
      reply: 'Opening Organisations overview for NGOs and response coordinators.',
      navigateTo: '/organisations',
      navigateLabel: 'Organisations (/organisations)',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }
  if (/\b(volunteer|join rescue|offer help)\b/.test(lower)) {
    return {
      reply: 'Opening Volunteers page with responder skills and onboarding overview.',
      navigateTo: '/volunteers',
      navigateLabel: 'Volunteers (/volunteers)',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }
  if (/\b(how it works|how does|3d|workflow|website work|explain|overview|guide)\b/.test(lower)) {
    return {
      reply:
        'ResQLink works in 6 stages: hazard report, 5-step intake, coordinator review, volunteer matching, on-site dispatch, and closure. Opening How it works with the 3D diagram.',
      navigateTo: '/how-it-works',
      navigateLabel: 'How it works (/how-it-works)',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }
  if (/\b(credit|licence|photo policy|source)\b/.test(lower)) {
    return {
      reply: 'Opening Media Credits and photo safety standards.',
      navigateTo: '/credits',
      navigateLabel: 'Media Credits (/credits)',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }
  if (/\b(about|email|write mail|send mail|desk)\b/.test(lower)) {
    return {
      reply: 'Opening About & Contacts where you can compose a ready email to desk@resqlink.in or dial helplines.',
      navigateTo: '/about',
      navigateLabel: 'About (/about)',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }
  if (/\b(home|main page|start page)\b/.test(lower)) {
    return {
      reply: 'Returning to the ResQLink Home page.',
      navigateTo: '/',
      navigateLabel: 'Home (/)',
      pendingTopic: null,
      autoClose: true,
      action: null,
      quickReplies: [],
    };
  }

  // 12. Role-aware Q&A catch-all so EVERY question gets an accurate, role-appropriate reply
  return {
    reply: isAuthenticated
      ? `About "${msg}": I can help you navigate your ${roleProfile.roleKey.toLowerCase()} portal, explain status tracking, or switch theme and language. Pick a quick option below or ask specifically.`
      : `About "${msg}": ResQLink coordinates citizen emergency reports, duty coordinator triage, and vetted volunteer dispatch across 9 live tracking stages. Pick a shortcut below or tell me which page you want to open.`,
    navigateTo: null,
    navigateLabel: null,
    pendingTopic: null,
    autoClose: false,
    action: null,
    quickReplies: roleProfile.quickReplies.slice(0, 4),
  };
}

export async function askWebsiteAssistant({ message, history = [], context = {} }) {
  void history;
  const roleProfile = getAssistantRoleProfile(context);

  // Remote Groq chat calls are disabled in the browser to prevent API key
  // exposure. Use the role-aware local assistant until a backend proxy exists.
  return withAnythingElsePrompt(buildFallbackResponse(message, context), roleProfile);
}

# LiwaPass — Judges' Evaluation Guide

**Project:** LiwaPass  
**Live demo:** https://liwapass.vercel.app  
**GitHub:** https://github.com/bizwithAR/liwapass
**Youtube** https://www.youtube.com/watch?v=54JQEYKzyjA
**Gdrive** https://drive.google.com/file/d/1E0kIpO9UeF6swvcVirF3heD0bwCaGy1L/view?usp=drive_link 
**Team:** ZERO DAY  
**Track:** Community

we built a passport with destination discovery, an interactive map, business listings, QR check-ins, a points and rewards wallet, user profiles and a business portal. Visitors discover places, scan QR codes and collect points; businesses gain visibility and tools to participate.

Real-World Validation: Two businesses confirmed in writing that they would join our free pilot and allowed their listings: Arabiers Holidays UAE, represented by Manager Syed Shifam, and Al Dhafra Honey, represented by Director Abdullah Al Hammdi. Arabiers highlighted maps, QR check-ins and rewards. Al Dhafra Honey saw potential to showcase local products and reach visitors. Their feedback reinforced our focus on connecting discovery with local businesses, so we prioritized business listings and QR-based visitor engagement.


This document maps the project directly to the judging criteria and identifies what is implemented, what is demonstrated using sample data, and what remains part of the roadmap.

---

## 1. Working MVP — 30 Points

### What we built

LiwaPass is a web-based tourism platform with an integrated visitor experience and business-partner portal.

Its core features include:

- **Explore:** Discover destinations, experiences and local businesses.
- **Map:** Browse locations and points of interest across the region.
- **Scan:** Scan QR codes at participating locations to initiate visitor check-ins.
- **My Pass:** View points and rewards associated with a visitor account.
- **Profile:** Manage visitor account information and related activity.
- **Business Portal:** Allow participating businesses to manage their presence and visitor engagement.
- **Liwa AI:** An AI-powered chat interface designed to help visitors explore the region.

### Technical implementation

| Component | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Navigation | React Router |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Server-side operations | Supabase database functions / RPC |
| Deployment | Vercel |
| AI integration | Groq API |
| QR functionality | qrcode and jsQR |

### How the system works

```mermaid
flowchart TD
    A[Visitor] --> B[LiwaPass Web App]
    B --> C[Explore and Map]
    B --> D[Visitor Account]
    B --> E[QR Scanner]
    E --> F[Supabase Check-in Validation]
    F --> G[Check-in Record]
    G --> H[Points Ledger]
    H --> I[My Pass and Rewards]
    J[Business Partner] --> K[Business Portal]
    K --> L[Business Listings and QR Management]
    L --> F
    B --> M[Liwa AI]
    M --> N[Vercel API]
    N --> O[Groq API]
```

### Where judges can verify it

- Live website: https://liwapass.vercel.app
- Explore and Map: destination discovery.
- Scan: QR scanning interface.
- My Pass: visitor points and rewards.
- Business Portal: partner-facing functionality.
- GitHub repository: implementation and supporting database files.

**Important:** Some content in the application is demonstration data. The presence of a working interface does not mean every destination, reward or transaction represents a live real-world activity.

---

## 2. Problem Identification and Fit — 20 Points

### The problem

Al Dhafra has distinctive destinations, cultural experiences and local producers, but visitors may need to use different sources to discover them.

Smaller local businesses and producers can also be less visible than major tourism attractions.

This creates an opportunity to connect tourism discovery with local economic participation through one regional platform.

### Our approach

LiwaPass brings together:

1. Destination discovery.
2. Interactive location browsing.
3. Local business visibility.
4. QR-based visitor engagement.
5. A points and rewards experience.
6. A dedicated portal for participating businesses.

Instead of treating tourism discovery and local business promotion as separate activities, LiwaPass connects them through a shared visitor journey.

### Who benefits?

- **Visitors:** Discover destinations and local experiences in one place.
- **Local businesses:** Gain another channel for visibility and visitor engagement.
- **Local producers:** Showcase regional products and experiences.
- **The wider community:** Benefit from a more connected local tourism ecosystem.

---

## 3. Evidence of Real Users and Validation — 20 Points

### Founding partner confirmations

LiwaPass has received written confirmations from two local businesses expressing their willingness to participate in the free pilot.

**Arabiers Holidays UAE**

- Confirmed willingness to join the free LiwaPass pilot as a founding partner.
- Granted permission for its business to be featured on the platform.
- Expressed support for connecting visitors with Liwa and the wider Al Dhafra region.

**Al Dhafra Honey**

- Confirmed willingness to join the free pilot as a founding partner.
- Granted permission to feature its business and display a QR code for visitor check-ins.
- Expressed interest in showcasing local honey and reaching more visitors.

These confirmations demonstrate initial partner interest and permission to participate. They should not be interpreted as proof of completed visitor transactions, sales or large-scale adoption.

### Validation evidence

The project should be evaluated using evidence that can be independently checked:

- Written partner confirmations.
- Screenshots of actual partner listings.
- A live demonstration of the visitor journey.
- Successful end-to-end QR check-ins, where verified.
- Feedback from visitors or businesses, where collected.

**Evidence folder:** `evidence/partnerships/`

Partner confirmations and actual user-testing evidence should be included separately.

---

## 4. Novelty and Innovation — 15 Points

### What makes LiwaPass different?

LiwaPass is designed around a regional tourism ecosystem rather than a conventional directory of attractions.

Its distinguishing idea is connecting three elements:

**1. Regional discovery**

Visitors can explore destinations, experiences and local businesses through one platform.

**2. Digital visitor passport**

QR-based check-ins connect physical destinations with a digital visitor experience, including points and rewards.

**3. Local business participation**

Businesses are not simply displayed as listings. They are intended to participate through dedicated tools for visibility, QR engagement and visitor interaction.

### Where judges can see the innovation

| Innovation | Location |
|---|---|
| Integrated destination discovery | Explore |
| Regional location browsing | Map |
| Digital passport experience | Scan and My Pass |
| Points and rewards | My Pass |
| Business participation tools | Business Portal |
| AI-assisted visitor discovery | Liwa AI |

The broader innovation is the integration of these capabilities into a single regional platform focused on Al Dhafra.

---

## 5. Feasibility and Potential Impact — 15 Points

### Why it is feasible

LiwaPass is being developed as an online-first platform, avoiding the need to establish physical infrastructure for its initial pilot.

Its existing architecture uses:

- A web application deployed through Vercel.
- Supabase for authentication and data storage.
- Server-side database operations for check-ins and points.
- A separate business portal for partner participation.
- An API-based approach for AI functionality.

This provides a foundation that can be expanded as more destinations and businesses join.

### Development roadmap

**Phase 1 — Liwa pilot**

- Improve the visitor discovery experience.
- Onboard local businesses.
- Validate QR check-ins and points.
- Collect feedback from visitors and partners.

**Phase 2 — Booking and transactions**

- Introduce accommodation and activity bookings.
- Explore transport and tour integrations.
- Support bookings and payments through suitable providers.

**Phase 3 — AI-powered tourism**

- Develop personalized itinerary assistance.
- Help visitors discover experiences based on their interests.
- Explore AI tools for business enquiries, customer support and operational assistance.

**Phase 4 — Regional expansion**

- Expand beyond Liwa across Al Dhafra.
- Explore expansion across Abu Dhabi.
- Assess opportunities for wider UAE adoption.

### Potential impact

LiwaPass aims to make regional destinations easier to discover while giving local businesses another way to reach visitors.

Its long-term impact depends on successful partner onboarding, visitor adoption and the development of useful booking and engagement services.

---

## 6. Partnership Bonus — Up to 10 Points

LiwaPass has obtained written pilot-participation confirmations from:

- Arabiers Holidays UAE.
- Al Dhafra Honey.

Both businesses have confirmed their willingness to participate as founding partners and granted permission for their businesses to be featured on the platform.

### Supporting evidence

The repository should contain:

- Written confirmation from each business.
- Business name and representative details, where permission has been granted.
- Screenshots showing the corresponding platform listings.
- Any relevant QR demonstration evidence.

These documents establish initial local-business participation and support the project's connection to the Al Dhafra community.

---

## 7. Technical Setup and Verification

### Main source-code locations

| Path | Purpose |
|---|---|
| `src/App.tsx` | Application routing and structure |
| `src/config/` | Configuration and default demonstration content |
| `src/lib/supabase.ts` | Supabase client |
| `src/lib/visitorData.ts` | Visitor-related data operations |
| `src/lib/publicBusinesses.ts` | Public business listings |
| `src/pages/Scan.tsx` | QR scanning experience |
| `src/pages/Pass.tsx` | Visitor passport |
| `src/pages/LiwaAI.tsx` | AI chat interface |
| `src/business/` | Business portal |
| `api/chat.js` | AI API endpoint |
| `supabase/` | Database scripts and migrations |

### Run locally

Requirements: Node.js 18+ and npm.

```bash
git clone https://github.com/bizwithAR/liwapass.git
cd liwapass
npm install
```

Create `.env.local` using the project's `.env.example` as a reference.

Relevant environment variables:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
```

Start the frontend:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

For local testing of the Vercel serverless AI endpoint, use the Vercel development environment:

```bash
vercel dev
```

Never expose the Groq API key or Supabase service-role key in frontend code.

**Database note:** The existing Supabase project may already contain the visitor and partner schemas. Do not blindly reapply legacy SQL scripts. AI conversation persistence also depends on the relevant database migration being applied.

---

## 8. What Is Implemented vs. Planned

Transparency is important when evaluating the MVP.

| Capability | Status |
|---|---|
| Tourism discovery interface | Implemented |
| Map and destination browsing | Implemented |
| Visitor authentication and profile | Implemented |
| QR scanning interface | Implemented |
| Server-side check-in logic | Implemented in code; verify deployed flow |
| Points and rewards infrastructure | Implemented in code; verify live configuration |
| Business portal | Implemented in code; verify live configuration |
| Founding partner confirmations | Obtained |
| Liwa AI interface and Groq integration | Implemented in code; requires correct deployment configuration |
| Booking and payment integrations | Planned |
| Automated AI agents for businesses | Planned |
| Regional expansion | Planned |

Some default content is provided through `src/config/defaults.ts` and may be fictional demonstration content. Live partner information depends on the configured database and published business listings.

---

## Closing Statement

LiwaPass aims to connect visitors, destinations and local businesses through one digital tourism passport.

Starting with Liwa, the project seeks to turn regional discovery into a more connected experience while creating additional opportunities for local businesses to participate in tourism.

**Discover more. Experience Al Dhafra.**
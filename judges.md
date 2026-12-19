# LiwaPass
### Discover more. Experience Al Dhafra.

<p align="center">

**A digital tourism passport connecting visitors, destinations and local businesses across Al Dhafra, starting with Liwa.**

</p>

<p align="center">

[Live Platform](https://liwapass.vercel.app) · [GitHub Repository](https://github.com/bizwithAR/liwapass) · [Project Demonstration](https://www.youtube.com/watch?v=54JQEYKzyjA) · [Supporting Evidence](https://drive.google.com/file/d/1E0kIpO9UeF6swvcVirF3heD0bwCaGy1L/view?usp=drive_link)

</p>

| Project information | Details |
|---|---|
| Project | LiwaPass |
| Team | ZERO DAY |
| Competition track | Community |
| Initial focus | Liwa and Al Dhafra, Abu Dhabi |
| Platform | Web application |
| Deployment | Vercel |
| Backend | Supabase |
| AI integration | Groq |

---

# 1. Project Overview

## What is LiwaPass?

LiwaPass is a digital tourism passport designed to connect visitors with the destinations, experiences, stories and local businesses of Al Dhafra.

It brings destination discovery, an interactive map, local business listings, QR-based visitor check-ins, a points and rewards wallet, visitor profiles and a dedicated business portal into one platform.

The idea is simple: instead of visitors discovering individual destinations and businesses through disconnected sources, LiwaPass provides a connected regional experience.

Visitors can discover places, explore local businesses, scan participating QR codes and engage with the region through a digital passport.

At the same time, local businesses gain a dedicated way to appear on the platform and participate in visitor engagement.

**LiwaPass is not intended to be another generic travel directory. It is designed as a regional tourism participation platform that connects discovery with local economic opportunity.**

## The vision

The initial pilot focuses on Liwa and Al Dhafra.

The longer-term vision is to develop a connected tourism ecosystem that can expand across Al Dhafra, Abu Dhabi and potentially the wider UAE.

The platform is being built with an online-first approach, allowing destinations and businesses to participate without requiring visitors to download a separate mobile application.

---

# 2. Judging Criteria at a Glance

This submission is structured around the competition's scoring criteria.

| Judging criterion | Weight | Where to find the evidence |
|---|:---:|---|
| Working MVP | **30 points** | Sections 3 and 4 |
| Problem and fit | **20 points** | Section 5 |
| Evidence of real users | **20 points** | Section 6 |
| Novelty and innovation | **15 points** | Section 7 |
| Feasibility and impact | **15 points** | Section 8 |
| Local partnership bonus | **Up to 10 points** | Section 9 |

The following sections explain what has been developed, how the system works, where judges can verify the implementation and which capabilities are still planned.

---

# 3. Working MVP — 30 Points

## 3.1 What is included in the MVP?

LiwaPass includes two connected experiences: a visitor-facing platform and a business-partner portal.

### A. Visitor platform

**Explore**

The discovery experience introduces visitors to the region through destinations, producers, categories and local experiences.

It provides a central starting point for discovering what Al Dhafra has to offer.

**Producers and local businesses**

The platform includes a dedicated discovery experience for local producers and businesses.

Visitors can explore listings and discover products and businesses that they might otherwise overlook.

**Experiences**

Visitors can browse experiences and activities presented through the platform.

**Map**

The map provides a geographical discovery experience, allowing visitors to understand where locations and destinations are situated.

**Scan**

The QR scanning experience allows visitors to scan participating location QR codes and initiate a check-in.

A check-in is validated through the backend rather than awarding points directly from the browser.

**My Pass**

The digital passport displays the visitor's points and available rewards.

The points system is based on recorded transactions rather than a freely editable client-side balance.

**Profile**

Visitors can access their account and profile information.

**Liwa AI**

Liwa AI provides an AI-powered conversational interface designed to help visitors explore LiwaPass information and published regional listings.

It uses a server-side API integration with Groq.

### B. Business portal

The business portal is an important part of the MVP because LiwaPass is designed to involve local businesses, not simply display them.

The portal includes the following areas:

| Portal route | Purpose |
|---|---|
| `/business/login` | Business login and invitation-code entry |
| `/business/register` | Business account registration |
| `/business/onboarding` | Business onboarding |
| `/business/dashboard` | Business dashboard |
| `/business/checkins` | Visitor check-in information |
| `/business/rewards` | Business reward management |
| `/business/redemptions` | Redemption management |
| `/business/profile` | Business profile management |

The partner onboarding process is designed around invitation codes created through the platform's administration interface.

A participating business can register using its invitation and proceed through onboarding.

This gives the platform a structured way to manage partner participation.

## 3.2 Technical architecture

LiwaPass uses a modern web application architecture.

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React 19 | User interface |
| Language | TypeScript | Application logic and type safety |
| Build system | Vite | Development and production builds |
| Routing | React Router | Application navigation |
| Backend services | Supabase | Authentication and database |
| Database | PostgreSQL | Application data |
| Access control | Supabase RLS | Database-level access restrictions |
| Server-side functions | PostgreSQL RPC | Check-in and reward operations |
| Hosting | Vercel | Web deployment and serverless API |
| AI | Groq API | Liwa AI responses |
| QR generation | qrcode | QR code generation |
| QR scanning | jsQR | QR code recognition |

## 3.3 System architecture diagram

The following diagram illustrates the main application components and their relationships.

```mermaid
flowchart TD
    V[Visitor] --> APP[LiwaPass Web Application]

    APP --> EXP[Explore and Discovery]
    APP --> MAP[Map]
    APP --> SCAN[QR Scanner]
    APP --> PASS[My Pass]
    APP --> PROFILE[Visitor Profile]
    APP --> AI[Liwa AI]

    SCAN --> AUTH[Supabase Authentication]
    AUTH --> RPC[Secure Database RPC]
    RPC --> CI[Check-in Record]
    CI --> PT[Points Transactions]
    PT --> PASS

    B[Business Partner] --> PORTAL[Business Portal]
    PORTAL --> BA[Business Authentication]
    BA --> DB[Supabase Database]

    DB --> LIST[Published Business Listings]
    LIST --> EXP

    PORTAL --> QR[Business QR Management]
    QR --> SCAN

    AI --> API[Vercel Serverless API]
    API --> GROQ[Groq API]
    API --> LIST
```

## 3.4 How the visitor data is structured

The database is designed to separate public platform information from private visitor activity.

| Data component | Purpose |
|---|---|
| `site_config` | Published platform configuration and content |
| `profiles` | Visitor profile information |
| `check_ins` | Recorded visitor check-ins |
| `points_transactions` | Point awards and deductions |
| `reward_redemptions` | Visitor reward redemption requests |
| Business tables | Partner accounts, business records and related portal information |
| `liwa_ai_conversations` | AI conversation ownership and metadata |
| `liwa_ai_messages` | Individual AI conversation messages |

The AI conversation tables are created through the separate `supabase/liwa-ai.sql` migration.

The business portal uses the existing partner database structures and the application's business-related database functions.

## 3.5 QR check-in flow

The QR experience is a key part of LiwaPass.

The intended visitor flow is:

1. A visitor opens the Scan section.
2. The visitor scans a participating QR code.
3. The application identifies the relevant location.
4. The visitor confirms the check-in.
5. The backend validates the request.
6. A check-in record is created.
7. The corresponding points transaction is recorded.
8. The visitor can view the updated points information in My Pass.

The current core visitor check-in implementation uses the database function:

`record_check_in(p_location_id text)`

This function:

- Requires an authenticated visitor.
- Checks the published platform configuration.
- Checks whether the location is eligible for check-in.
- Reads the configured points award and eligibility window.
- Prevents repeat awards within the configured duplicate window.
- Creates the check-in record.
- Creates the corresponding points transaction.

The database function performs the award operation, rather than trusting a points value submitted by the frontend.

**Security limitation:** A static QR code identifies a location but does not independently establish that a visitor is physically present. The duplicate window prevents repeated awards within the configured period, but it is not a complete anti-fraud or physical-presence verification system.

## 3.6 Points and reward redemption

LiwaPass uses a transaction-based points model.

Points are recorded in `points_transactions`.

The balance is calculated from the recorded transactions rather than being treated as an unrestricted value that the visitor can change.

Two important operations are:

- `record_check_in`: records eligible check-ins and awards points.
- `redeem_reward`: validates a reward request and records the corresponding points deduction.

Reward redemption creates a pending request. Real-world fulfilment must be confirmed through the appropriate business process; a pending database record is not proof that a product or service has been handed over.

This separation is important because the platform distinguishes between recording a digital request and completing a real-world transaction.

## 3.7 How to verify the MVP

Judges can verify the application through the following routes:

| Feature | Route |
|---|---|
| Main discovery experience | `/` |
| Producers | `/producers` |
| Experiences | `/experiences` |
| Map | `/map` |
| QR scanning | `/scan` |
| Digital passport | `/pass` |
| Visitor profile | `/profile` |
| AI assistant | `/liwa-ai` |
| Business portal | `/business` |

Some routes require an authenticated account or an appropriately configured database.

**Live demonstration:** [Watch the LiwaPass demonstration](https://www.youtube.com/watch?v=54JQEYKzyjA)

---

# 4. Technical Implementation and How to Run

## 4.1 Repository structure

The following are the main implementation areas.

```text
liwapass/
│
├── api/
│   └── chat.js
│
├── public/
│
├── src/
│   ├── config/
│   │
│   ├── lib/
│   │
│   ├── pages/
│   │   ├── admin/
│   │   └── ...
│   │
│   ├── business/
│   │
│   └── ...
│
├── supabase/
│   ├── schema.sql
│   ├── business-portal.sql
│   ├── business-portal-compatibility.sql
│   └── liwa-ai.sql
│
├── .env.example
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vercel.json
└── README.md
```

*Note: The repository also contains supporting files and components not expanded in this overview.*

### Important source areas

| File or directory | Function |
|---|---|
| `src/App.tsx` | Main application structure and routing |
| `src/config/` | Configuration types, defaults and configuration store |
| `src/config/defaults.ts` | Default demonstration configuration |
| `src/lib/` | Shared application and Supabase logic |
| `src/pages/` | Visitor-facing pages |
| `src/pages/admin/` | Administration interface |
| `src/business/` | Business-partner portal |
| `api/chat.js` | Server-side Liwa AI endpoint |
| `supabase/schema.sql` | Core database schema and secure database functions |
| `supabase/liwa-ai.sql` | AI conversation persistence schema |

## 4.2 Local installation

### Requirements

- Node.js 18 or later.
- npm.
- A configured Supabase project for authenticated application functionality.
- A Groq API key if testing Liwa AI.

### Clone the repository

```bash
git clone https://github.com/bizwithAR/liwapass.git
cd liwapass
npm install
```

### Environment configuration

Create `.env.local` using `.env.example` as the reference.

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key

GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
```

The Supabase URL and publishable key are used by the frontend.

The Groq API key must remain server-side and must never be exposed through a `VITE_` environment variable.

### Run the application

```bash
npm run dev
```

### Build the application

```bash
npm run build
```

### Local AI testing

The AI endpoint is a Vercel serverless function.

For local testing of the complete application, including `/api/chat`, use:

```bash
vercel dev
```

Running Vite alone does not serve the Vercel serverless API endpoint.

## 4.3 Database setup and deployment notes

The current repository documentation identifies an existing Supabase project with visitor and partner schemas.

**Do not blindly reapply the legacy bootstrap SQL files to the existing project.**

In particular:

- `supabase/schema.sql` is the core schema setup.
- The legacy `business-portal.sql` is not intended to be reapplied to the existing configured project.
- `business-portal-compatibility.sql` is an additive proposal for review and has not been applied according to the repository documentation.
- `liwa-ai.sql` is required for AI conversation persistence if that migration has not already been applied.

Before applying any database changes, verify the actual state of the target Supabase project.

Vercel environment variables must be configured in the deployment settings. Frontend environment variables are embedded during the build, so changing them requires a new deployment build.

---

# 5. Problem and Fit — 20 Points

## 5.1 The problem

Al Dhafra has destinations, heritage, local producers and experiences that can contribute to a distinctive visitor experience.

However, discovering these opportunities can involve multiple disconnected sources.

Visitors may find information about major destinations but have greater difficulty discovering smaller producers, local businesses and experiences.

For local businesses, visibility can be a challenge when they do not have the same reach as larger tourism operators.

The result is a gap between regional tourism discovery and participation by smaller local businesses.

## 5.2 Why this matters

Tourism is not only about visiting a destination.

It also involves discovering the people, businesses, products and experiences that give a region its identity.

When visitors can discover local businesses more easily, there is an opportunity to create additional engagement between tourism and the local community.

LiwaPass addresses this opportunity by bringing these elements together.

## 5.3 Our solution

LiwaPass creates a connected visitor journey:

**Discover → Explore → Visit → Scan → Collect → Engage**

- Visitors discover destinations and local businesses.
- They explore locations and experiences through the platform.
- Participating destinations and businesses provide QR check-in opportunities.
- Visitors can collect points through eligible check-ins.
- The digital passport provides a place to view points and rewards.
- Businesses gain another channel for visibility and participation.

This connects tourism discovery with local business engagement.

## 5.4 Target users

| User group | Problem or need | LiwaPass contribution |
|---|---|---|
| Tourists and visitors | Need a convenient way to discover regional places | Centralized discovery and map |
| Local producers | Need more visibility among visitors | Producer listings and discovery |
| Local businesses | Need opportunities to participate in tourism | Business portal and QR engagement |
| Experience providers | Want visitors to discover their offerings | Experience listings |
| Regional tourism ecosystem | Benefits from connected visitor engagement | Shared digital platform |

## 5.5 Why Al Dhafra?

LiwaPass begins with Al Dhafra because the project is designed around regional discovery and the participation of local businesses.

Rather than launching as a generic UAE-wide travel platform, it starts with a defined geographical focus and a model that can be developed with local partners.

The initial scope makes it possible to test the visitor journey and partner experience before considering broader expansion.

---

# 6. Evidence of Real Users and Validation — 20 Points

## 6.1 Founding partner confirmations

LiwaPass has obtained written confirmations from two businesses expressing their willingness to participate in the free pilot.

These confirmations provide evidence of initial real-world partner interest.

### Arabiers Holidays UAE

**Representative:** Manager Syed Shifam

Arabiers Holidays UAE confirmed its willingness to join the free LiwaPass pilot as a founding partner and granted permission for its business to be featured on the platform.

Its feedback highlighted the potential of connecting visitors with Liwa and the wider Al Dhafra region through discovery, QR check-ins and rewards.

### Al Dhafra Honey

**Representative:** Director Abdullah Al Hammdi

Al Dhafra Honey confirmed its willingness to join the free LiwaPass pilot as a founding partner and granted permission for its business to be featured on the platform and display a QR code for visitor check-ins.

The business expressed interest in showcasing local honey and reaching more visitors through the initiative.

## 6.2 What this evidence demonstrates

The confirmations demonstrate:

- Initial interest from real businesses.
- Willingness to participate in a free pilot.
- Permission to feature the businesses on the platform.
- Interest in using the platform to connect with visitors.
- Initial support for the local-business participation model.

This is meaningful early validation because the platform's business model depends on local businesses being willing to participate.

## 6.3 What this evidence does not demonstrate

To maintain transparency:

- Partner confirmation is not the same as a completed commercial partnership agreement.
- It does not prove that visitors have completed transactions.
- It does not establish revenue generated through LiwaPass.
- It does not establish large-scale visitor adoption.
- It does not prove that all planned business services are already operational.

Actual visitor usage, completed check-ins, reward fulfilment and business outcomes should be reported only when independently verified.

## 6.4 Supporting evidence

**Project demonstration:**  
https://www.youtube.com/watch?v=54JQEYKzyjA

**Supporting documentation:**  
https://drive.google.com/file/d/1E0kIpO9UeF6swvcVirF3heD0bwCaGy1L/view?usp=drive_link

Judges can use the supporting material to review the project demonstration and partner evidence.

---

# 7. Novelty and Innovation — 15 Points

## 7.1 Beyond a conventional tourism directory

A conventional directory primarily provides information about places.

LiwaPass aims to connect information with participation.

It combines regional discovery, a digital visitor passport, QR engagement, points and rewards, and a dedicated business-partner experience.

The novelty lies in the way these components are connected around one regional tourism journey.

## 7.2 Three connected ideas

### Innovation 1 — Regional digital passport

The visitor passport connects digital activity with participation at physical destinations.

Visitors can use eligible QR check-ins to create a record of engagement and receive points through the platform's configured rules.

### Innovation 2 — Local business participation

Local businesses are not treated only as entries in a directory.

The platform includes a dedicated partner portal, onboarding, business profiles, QR-related engagement and reward-management functionality.

This gives businesses a defined role within the visitor experience.

### Innovation 3 — Discovery and engagement in one platform

The platform combines:

- Destination discovery.
- Local producer listings.
- Experience browsing.
- Map-based exploration.
- QR check-ins.
- Points and rewards.
- Business participation.
- AI-assisted discovery.

These capabilities are designed to work together rather than as separate applications.

## 7.3 Where judges can see the innovation

| Innovation | Where to inspect |
|---|---|
| Regional discovery | Explore |
| Local producer visibility | Producers |
| Experience discovery | Experiences |
| Geographical discovery | Map |
| Digital visitor passport | Scan and My Pass |
| Points and rewards | My Pass |
| Partner participation | Business Portal |
| AI-assisted discovery | Liwa AI |

## 7.4 AI integration

Liwa AI is an additional layer of the platform.

The application sends visitor messages to a server-side Vercel endpoint, which communicates with Groq.

The backend is designed to provide answers using published LiwaPass listing information where available.

The AI is instructed not to invent business listings, prices, opening hours, bookings or availability.

It is a discovery assistant, not a live booking engine or a replacement for direct business confirmation.

Its current role is to support visitor exploration, with more advanced personalized itinerary capabilities remaining part of the roadmap.

---

# 8. Feasibility and Potential Impact — 15 Points

## 8.1 Technical feasibility

LiwaPass is built as an online-first application.

It uses established web technologies and hosted backend services, allowing the platform to operate without requiring a dedicated physical facility or custom hardware infrastructure for the initial pilot.

The architecture separates:

- Visitor-facing application features.
- Business-partner functionality.
- Database and authentication services.
- Server-side operations.
- AI API integration.

This separation allows individual areas to be improved without rebuilding the entire application.

## 8.2 Operational feasibility

The platform's initial pilot can be developed through collaboration with participating businesses.

Businesses can be onboarded through the partner portal, while visitors access the platform through the web application.

This makes it possible to begin with a limited number of participating locations and expand as the operating model is validated.

## 8.3 Potential community impact

**For visitors**

- Easier discovery of local destinations.
- Greater visibility of regional experiences.
- A more connected way to explore the region.
- A digital record of eligible engagement.

**For local businesses**

- Additional online visibility.
- Opportunities to be discovered by visitors.
- Participation in a shared tourism platform.
- A dedicated business-facing interface.

**For the region**

- More connected tourism discovery.
- Greater exposure for smaller producers.
- Opportunities to link regional experiences with local businesses.
- A foundation for future digital tourism services.

These are intended benefits. Their actual scale will depend on adoption, partner participation and real-world usage.

## 8.4 Future development roadmap

The following features are planned directions, not claims about the current MVP.

### Phase 1 — Liwa pilot

- Improve the existing visitor experience.
- Onboard additional local businesses.
- Validate the check-in and points experience.
- Collect visitor and business feedback.
- Improve partner operations.

### Phase 2 — Tourism services

Explore integrations for:

- Accommodation bookings.
- Tours and activities.
- Transport services.
- Events and experiences.
- Booking and payment providers.

These would require appropriate provider agreements and operational arrangements.

### Phase 3 — More advanced AI

Potential developments include:

- Personalized visitor itineraries.
- Recommendations based on interests.
- AI-assisted business enquiries.
- Customer-support automation.
- Business analytics and marketing assistance.

### Phase 4 — Regional expansion

The intended expansion path is:

**Liwa → Al Dhafra → Abu Dhabi → Wider UAE**

Expansion would depend on successful validation of the initial model and participation from additional local partners.

## 8.5 Sustainability

LiwaPass is being developed with an online-first operating model.

Potential future sustainability options include:

- Institutional or tourism-sector sponsorship.
- Partner subscriptions for enhanced services.
- Commissions from completed bookings or transactions.
- Paid business tools.
- Commercial integrations with tourism providers.

These are potential business-model directions. They are not current revenue streams or confirmed financial arrangements.

---

# 9. Local Partnership Bonus — Up to 10 Points

Local participation is central to the LiwaPass concept.

The project has received written pilot-participation confirmations from two businesses:

| Business | Representative | Confirmation |
|---|---|---|
| Arabiers Holidays UAE | Manager Syed Shifam | Willingness to join the free pilot and permission to feature the business |
| Al Dhafra Honey | Director Abdullah Al Hammdi | Willingness to join the free pilot and permission to feature the business and display a check-in QR code |

These confirmations provide evidence that the project has engaged with real local businesses rather than relying entirely on hypothetical partner interest.

The supporting documentation is linked in Section 6.

The confirmations should be interpreted as pilot-participation commitments and permissions, not as evidence of completed sales or a paid commercial partnership.

---

# 10. What Is Real, What Is Demonstration Content, and What Is Planned?

Transparency is important when assessing a developing MVP.

This section distinguishes the software implementation from the real-world deployment and adoption of the platform.

## 10.1 Implemented in the codebase

| Capability | Implementation |
|---|---|
| Visitor-facing web application | Implemented |
| Destination and producer discovery | Implemented |
| Experience browsing | Implemented |
| Map interface | Implemented |
| Visitor authentication integration | Implemented |
| Visitor profile functionality | Implemented |
| QR scanning interface | Implemented |
| Database check-in function | Implemented |
| Points transaction model | Implemented |
| Reward redemption request function | Implemented |
| Business portal | Implemented |
| Business onboarding flow | Implemented |
| Business QR-related functionality | Implemented |
| Liwa AI interface | Implemented |
| Groq API integration | Implemented in server-side code |

The existence of an implementation in the repository does not automatically establish that every feature is fully configured and operational in the deployed environment.

## 10.2 Real-world evidence obtained

- Written pilot-participation confirmation from Arabiers Holidays UAE.
- Written pilot-participation confirmation from Al Dhafra Honey.
- Permission from both businesses to feature them on the platform.
- Permission from Al Dhafra Honey to display a QR code for visitor check-ins.

## 10.3 Demonstration content

The project includes default content in:

`src/config/defaults.ts`

This provides starter content and fallback configuration for the application.

The default configuration explicitly identifies its sample content as fictional demonstration content.

It includes examples of:

- Producers.
- Products.
- Categories.
- Experiences.
- Seasonal editorial content.
- Rewards and other platform configuration.

The presence of a listing in default configuration should not be interpreted as proof that the business is a real participating partner.

Published partner information depends on the configured database and published platform configuration.

## 10.4 Database-dependent functionality

The following require correct Supabase configuration and database state:

- Visitor authentication.
- Visitor profile storage.
- Check-in recording.
- Points transactions.
- Reward redemption requests.
- Business onboarding and portal operations.
- Published business listings.
- AI conversation persistence.

The AI conversation history additionally depends on the `supabase/liwa-ai.sql` migration.

## 10.5 Planned capabilities

The following are future development directions:

- Integrated accommodation bookings.
- Integrated payment processing.
- Live inventory and availability.
- Automated booking workflows.
- Advanced AI itinerary agents.
- Automated business marketing agents.
- Automated business customer-support agents.
- Wider regional expansion.

These are not represented as completed MVP features.

---

# 11. Security and Data Integrity

LiwaPass uses Supabase authentication and PostgreSQL row-level security to protect visitor information.

Important security principles in the implementation include:

### Visitor data protection

Private visitor records are scoped to authenticated users.

The database applies row-level security policies to relevant visitor data.

### Server-side points operations

Points are not intended to be awarded by simply changing a frontend value.

The database functions perform the relevant check-in and redemption operations.

### Duplicate check-in prevention

The check-in function checks whether the visitor has already checked in at the location within the configured eligibility window.

### Reward validation

The reward redemption function checks the available points and records the deduction through a database transaction.

### Administration

Administrative publishing relies on a trusted `app_metadata.is_admin` claim.

This is intended to prevent users from granting themselves administrative privileges through ordinary editable profile metadata.

### API key protection

The Groq API key is used by the server-side API function and must not be exposed in frontend code.

The Supabase service-role key must never be included in the public application.

### QR security limitation

The current static QR design identifies a location but does not independently prove physical presence.

Additional rotating or server-verifiable QR mechanisms would be required before using check-ins to support higher-value benefits.

---

# 12. Live Demonstration Guide for Judges

To make the evaluation easier, the following sequence demonstrates the main product journey.

## Recommended demonstration order

**1. Homepage and discovery**

Start at the main website and introduce LiwaPass as a regional tourism passport.

Show how visitors can discover destinations, producers and experiences.

**2. Producers and local businesses**

Open the producer discovery experience.

Explain how the platform gives local businesses and producers a place within the regional visitor journey.

**3. Map**

Show the map and explain the geographical discovery component.

**4. QR scanning**

Open Scan and demonstrate the QR experience.

If using a live configured check-in, demonstrate the complete process, including backend acceptance and the resulting points record.

Do not present a scan screen alone as proof of a successful check-in.

**5. My Pass**

Show the visitor's points and reward experience.

Explain that points are based on recorded transactions.

**6. Business Portal**

Show the partner-facing portal and explain how businesses participate in the ecosystem.

**7. Liwa AI**

Demonstrate the conversational interface if the deployment credentials and database configuration are working.

Explain that it is an AI discovery assistant rather than a live booking service.

## Important demonstration note

The demonstration should clearly distinguish:

- Published real partner information.
- Fictional starter content.
- Sample visitor data.
- Actual successful database operations.

This ensures that the demonstration accurately represents the maturity of the MVP.

---

# 13. Known Limitations and Next Improvements

LiwaPass is an MVP, and some capabilities require further validation before wider deployment.

| Area | Current limitation | Next improvement |
|---|---|---|
| QR verification | Static QR does not independently prove physical presence | Rotating or server-verifiable tokens |
| Visitor adoption | Partner interest does not establish broad visitor adoption | Structured visitor testing |
| Reward fulfilment | Database request is not proof of hand-over | Partner fulfilment workflow |
| Booking | No integrated booking inventory | Provider integrations |
| Payments | No integrated payment processing | Secure payment-provider integration |
| AI | Discovery assistance, not a full itinerary or booking agent | Personalized planning |
| Partner network | Initial pilot confirmations | Additional business onboarding |
| Demonstration content | Some default content is fictional | Expand verified published listings |

The development priority is to validate the existing visitor and business journey before adding more complex services.

---

# 14. Conclusion

LiwaPass is an attempt to connect tourism discovery with local community participation.

It brings together visitors, destinations, local producers and businesses through one digital platform.

The MVP establishes the foundation: a visitor discovery experience, a digital passport, QR-based engagement, a points and rewards system, a business-partner portal and an AI-powered discovery interface.

The initial written confirmations from Arabiers Holidays UAE and Al Dhafra Honey provide early evidence of local business interest.

The next step is to validate the complete visitor journey, expand the partner network and develop the platform based on actual usage and feedback.

The long-term ambition is to make LiwaPass a connected digital tourism ecosystem that helps visitors discover more of Al Dhafra while creating more opportunities for local businesses to participate.

---

<p align="center">

# LiwaPass

**Discover more. Experience Al Dhafra.**

[Open the Live Platform](https://liwapass.vercel.app)

[View the Source Code](https://github.com/bizwithAR/liwapass)

</p>
// Quality prompt templates surfaced on /create.
//
// Design rule, hardened: a template is the REAL CONTENT the user would
// write. It's the lesson the teacher would teach their student, the
// LinkedIn post the creator would post, the homepage explainer the
// founder would draft, the description of the system the engineer
// would scribble in a notebook.
//
// FOR TEACHING/MATH/SCIENCE CONTENT: include the real equations,
// the formula in symbols (θ_new = θ − η · ∇L), and concrete numerical
// examples (P = 100, r = 0.07, t = 45 → A ≈ $262k). Skip metaphors;
// the agent renders the actual curve, the actual equation. We have
// equation + plot block kinds in Manim now.
//
// NEVER include in any template: scene counts, timing, tone notes
// ("slow, premium"), format words ("square card", "vertical clip"),
// animation directives, "show / animate / display / picture this /
// imagine" language, or any other words that tell the agent how the
// video should LOOK. The agent decides every visual choice. The user
// only brings the content.

import type { AspectRatio, Persona } from "./api";

export interface PromptTemplate {
  id: string;
  title: string;
  description: string;
  aspect_ratio: AspectRatio;
  story: string;
}

const TEACHER: PromptTemplate[] = [
  {
    id: "teacher-gradient-descent",
    title: "Gradient descent",
    description: "How neural networks actually learn.",
    aspect_ratio: "16:9",
    story: `Gradient descent is the optimization algorithm that trains neural networks. The goal is to find parameters θ that minimize a loss function L(θ). The update rule is θ_new = θ − η · ∇L(θ), where ∇L is the gradient (the direction L increases fastest) and η is the learning rate. We step in the opposite direction of the gradient, repeat, and converge to a minimum. Concrete example with L(θ) = (θ − 5)². The derivative is L'(θ) = 2(θ − 5). Start from θ = 0, η = 0.2. Step 1: θ = 0 − 0.2 · (−10) = 2. Step 2: θ = 2 − 0.2 · (−6) = 3.2. Step 3: θ = 3.2 − 0.2 · (−3.6) = 3.92. Step 4: θ = 3.92 − 0.2 · (−2.16) = 4.352. After about 20 steps, θ converges to 5 — the minimum of the loss curve. The same update rule scales to neural networks with millions of parameters in high-dimensional, non-convex loss surfaces. Choosing η matters: too large overshoots, too small crawls. Typical values are between 1e-4 and 1e-2.`,
  },
  {
    id: "teacher-projectile-motion",
    title: "Projectile motion",
    description: "Why 45° gives the maximum range.",
    aspect_ratio: "16:9",
    story: `Projectile motion follows from constant horizontal velocity and constant downward gravitational acceleration g = 9.8 m/s². For a ball launched with initial speed v at angle θ above the horizontal: x(t) = v · cos(θ) · t and y(t) = v · sin(θ) · t − ½ · g · t². The trajectory is a parabola. The total range when it lands back at y = 0 is R(θ) = v² · sin(2θ) / g. For v = 20 m/s: R(45°) = 400 · sin(90°) / 9.8 = 40.8 m. R(30°) = 400 · sin(60°) / 9.8 = 35.3 m. R(60°) = 400 · sin(120°) / 9.8 = 35.3 m — identical, because sin(60°) = sin(120°). R is maximized at θ = 45° in vacuum, because sin(2θ) peaks at 2θ = 90°. Real air adds drag, which lowers the optimal angle to around 40° for a thrown baseball and roughly 30° for a shot put (mass-dependent).`,
  },
  {
    id: "teacher-binary-search",
    title: "Binary search",
    description: "Why sorted data unlocks O(log n) lookups.",
    aspect_ratio: "16:9",
    story: `Binary search finds a target in a sorted array of n elements in O(log n) time. The algorithm: low = 0, high = n − 1. While low ≤ high: mid = (low + high) / 2. If arr[mid] equals the target, return mid. If arr[mid] < target, set low = mid + 1. Otherwise set high = mid − 1. Each iteration eliminates half the remaining search space. For n = 1000, the sequence of remaining sizes is 1000 → 500 → 250 → 125 → 63 → 32 → 16 → 8 → 4 → 2 → 1 — at most ⌈log₂(1000)⌉ = 10 comparisons. For n = 1,000,000 the worst case is 20 comparisons. Compare to linear search at O(n): 1,000,000 comparisons worst case. The catch is binary search requires sorted input. Sorting costs O(n log n), so binary search wins whenever many lookups happen against the same sorted data — phone books, dictionary lookups, database B-tree indexes.`,
  },
  {
    id: "teacher-cellular-respiration",
    title: "Cellular respiration",
    description: "How one glucose becomes ~32 ATP.",
    aspect_ratio: "16:9",
    story: `Cellular respiration converts glucose to ATP, the cell's energy currency. The net reaction: C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O + ~32 ATP. The process happens in three stages. Glycolysis (cytoplasm): one glucose splits into two pyruvate molecules, yielding a net 2 ATP and 2 NADH. The Krebs cycle (mitochondrial matrix): each pyruvate is oxidized through eight reactions, releasing CO₂ and producing 6 NADH, 2 FADH₂, and 2 ATP per glucose. Oxidative phosphorylation (inner mitochondrial membrane): NADH and FADH₂ donate electrons to the electron transport chain. Electrons cascade through complexes I–IV, pumping H⁺ across the membrane. The proton gradient drives ATP synthase, producing about 28 ATP. Totals: 2 (glycolysis) + 2 (Krebs) + 28 (oxidative phosphorylation) ≈ 32 ATP per glucose. This recovers about 40% of glucose's chemical energy.`,
  },
  {
    id: "teacher-compound-interest",
    title: "Compound interest",
    description: "Why starting at 20 vs 35 leads to a $140k gap.",
    aspect_ratio: "16:9",
    story: `Compound interest follows A = P · (1 + r)^t for a lump sum, where P is principal, r is annual rate, t is years. For continuous compounding, A = P · e^(r·t). For periodic contributions, future value FV = c · ((1 + r)^t − 1) / r. Concrete example: Alex contributes c = $100/month from age 20 to 65 at r = 7%. Sam contributes c = $100/month from age 35 to 65 at the same 7%. Alex's total contributions over 45 years = $54,000. Sam's total contributions over 30 years = $36,000. Final balances: Alex ≈ $262,000. Sam ≈ $122,000. Alex put in $18,000 more, but ended with $140,000 more — the extra $122,000 came purely from time. The balance curve grows exponentially: slow for the first 20 years, steep in the last 10. Doubling time approximation: 72 / r. At 7%, money doubles roughly every 10 years. Time is the multiplier; the monthly dollar amount is secondary.`,
  },
  {
    id: "teacher-titration",
    title: "Acid–base titration",
    description: "The pH curve and the equivalence point.",
    aspect_ratio: "16:9",
    story: `Acid–base titration determines an unknown acid concentration by reacting it with a base of known concentration. Setup: 25.0 mL of unknown HCl in a flask with phenolphthalein indicator (colorless below pH 8.3, pink above). A burette delivers 0.10 M NaOH dropwise. Reaction: HCl + NaOH → NaCl + H₂O. As base is added, pH climbs slowly from ~1 through the buffer region. Near the equivalence point, the pH curve jumps sharply from about 6 to about 10 over a single drop. The indicator flashes pink at this jump. If V_NaOH = 22.0 mL at the color change: moles NaOH = 0.022 L × 0.10 mol/L = 0.0022 mol. Stoichiometry is 1:1, so moles HCl = 0.0022 mol. Concentration of HCl = 0.0022 mol / 0.025 L = 0.088 M. The sigmoid shape of the titration curve — slow rise, sharp jump at equivalence, slow rise again — is what makes the endpoint detectable.`,
  },
];

const SOCIAL_CREATOR: PromptTemplate[] = [
  {
    id: "social-3-tips",
    title: "3 tips listicle",
    description: "Three tricks to stop procrastinating that actually work.",
    aspect_ratio: "9:16",
    story: `I procrastinated for years before anything changed. Here's what actually worked, in case any of it helps you. First, make the first step embarrassingly small. Not "write the report." Just "open the doc." That's it. Tiny first moves bypass the part of your brain that resists. Second, the 5-minute rule. Set a timer, work for 5 minutes, and let yourself stop at the bell. You won't stop — but knowing you can is what gets you to start. Starting is the entire battle. Third, reward yourself after the work, not before. The little dopamine hit has to come at the end, or it just removes the urgency that pushes you forward. Save this. Try one of these tomorrow. Tell me which one cracked it for you.`,
  },
  {
    id: "social-underrated-hook",
    title: "Underrated skill",
    description: "Why writing a clear brief beats almost any other skill.",
    aspect_ratio: "9:16",
    story: `The most underrated skill in 2026 isn't coding. It isn't even AI. It's writing a brief that says what you actually need. Last week a teammate sent me a three-line message: the problem, the constraint, and the deadline. That was it. I knew exactly what to build. No meetings. No back-and-forth. We saved two full days. Compare that to the usual: a wall of context with the actual ask buried in paragraph six, or worse, the meeting that gets scheduled because nobody could agree on what was even being asked. Ten minutes spent writing the brief saves ten hours of confusion downstream. That's the trade. The hard part is admitting how often the unclear part isn't the receiver — it's the sender.`,
  },
  {
    id: "social-from-x-to-y",
    title: "From zero to $10k MRR",
    description: "Honest 9-month founder journey, no hype.",
    aspect_ratio: "9:16",
    story: `It took me nine months to go from zero to ten grand in monthly revenue, and the honest story is not a straight line. The first three months I built three different products. All three flopped. I wasn't talking to anyone — I was just shipping things that sounded clever in my head. Month four, I forced myself to stop building and started talking to users instead. I sat through twelve calls with people from my old contact list. The same feature kept coming up. Same words, almost. From month five to month nine, I rebuilt around that one thing and ignored everything else people asked for. It's a boring product. It does one specific job for one specific kind of person. Ten thousand a month, paid by people who needed exactly that, every month. The lesson isn't motivational. Building is the easy part. Knowing what to build is the whole game, and the only way to know is to listen.`,
  },
  {
    id: "social-quote-spotlight",
    title: "Featured quote",
    description: "The work you avoid is usually the work that matters.",
    aspect_ratio: "1:1",
    story: `The work you avoid is usually the work that matters. We avoid the things that are ambiguous, scary, or invisible to other people. The conversation you've been postponing for two weeks. The message you owe a friend. The writing project you keep promising yourself you'll start tomorrow. Meanwhile, we run toward the work that feels productive but mostly isn't — the inbox, the small fixes, the meetings you didn't need to take. Tomorrow morning, before you open Slack or check email, open a blank page and write down the one thing you've been avoiding. Then do it. Everything else will still be there afterwards — and you'll already feel different.`,
  },
  {
    id: "social-myth-vs-truth",
    title: "Myth vs. truth",
    description: "The 5 a.m. productivity myth, busted honestly.",
    aspect_ratio: "9:16",
    story: `There's a popular productivity myth that you have to wake up at 5 a.m. to be successful. It's wrong. The trait those 5 a.m. people share isn't the time on the clock — it's consistency. A reliable 7:30 a.m. routine beats an erratic 5 a.m. one every single time. The cost of waking up at 5 when your body wants to sleep until 7 is paid in afternoon energy crashes, missed workouts, snapped tempers, and weekend zombie days. Find your actual window — the time of day when you naturally have the most energy and the fewest interruptions — and protect it. For me it's 9 to 11 a.m., not dawn. Whenever yours is, show up at the same time every day. That's the whole secret. The clock is decoration.`,
  },
  {
    id: "social-before-after",
    title: "Before / after habit",
    description: "Swap scrolling for ten pages a day — the geography hack.",
    aspect_ratio: "9:16",
    story: `For six months I tried to fix my doom-scrolling. Apps, reminders, screen-time settings — nothing stuck for more than a week. Then I tried one geographical change and the whole thing dissolved. Before: an hour of scrolling each night before bed. Zero pages read in any given week. Sleep latency around 45 minutes, mornings that felt foggy until coffee three. After: I started leaving the book on my pillow and the phone in the kitchen, plugged in to charge. Now I read about 10 pages a night. That's roughly 12 books a year. Sleep latency dropped to about 10 minutes. Mornings are calm. I didn't add discipline. I just changed the geography. If the phone is across the apartment and a book is six inches from your face, you read the book. Try it for a week.`,
  },
];

const FOUNDER: PromptTemplate[] = [
  {
    id: "founder-how-it-works",
    title: "Product 'how it works'",
    description: "Honest homepage explainer of an AI ticket-routing tool.",
    aspect_ratio: "16:9",
    story: `Our AI customer-support tool plugs into Gmail, Intercom, or Zendesk in about two minutes. From there, as tickets arrive, our agent reads each one and tags it by intent, urgency, and customer tier. Routine questions — refund requests, password resets, billing FAQs — get auto-resolved with answers drawn from your help docs. Everything else gets routed to the right human, with a draft reply and the relevant context already attached so they don't start from scratch. Teams using us cut their median response time by 60% in the first month, and the support engineers stop drowning in tier-one volume. They get to spend their time on the messages that actually need a human, which is what they wanted to do in the first place.`,
  },
  {
    id: "founder-problem-solution",
    title: "Problem → solution",
    description: "Contractor onboarding goes from 4 days to 4 minutes.",
    aspect_ratio: "16:9",
    story: `Onboarding a new contractor used to take our customers four full days. There were six different systems involved — HR docs, NDAs, payroll, Slack, GitHub, AWS — and someone in IT had to walk each one through, manually, in sequence. The contractor sat idle waiting for access. The IT person dropped their actual work for an entire afternoon. Multiply that by every new hire and the cost was real. Our product collapses all six systems into one form. The contractor fills it in. Our orchestrator provisions everything in parallel: HR doc sent and signed, NDA tracked, payroll record created, Slack invite issued, GitHub team membership granted, AWS IAM role attached. Four days becomes four minutes. The IT team stops being the bottleneck, and the contractor is shipping code on day one instead of day five.`,
  },
  {
    id: "founder-customer-outcome",
    title: "Customer outcome",
    description: "Maya runs her first 5K in twelve weeks.",
    aspect_ratio: "16:9",
    story: `Maya is a 34-year-old product designer who'd never run more than three minutes consecutively in her life. She signed up for our adaptive coaching app one Sunday evening and told it she wanted to be ready for a local 5K in twelve weeks. Week one, the plan asked her to walk for five minutes and run for one, three times. She finished it. Week six, she was doing a steady 20-minute jog with her heart rate well below max. Week twelve, she finished her neighborhood park run in 31 minutes and 42 seconds. Her words to us afterward: "I didn't think my body could do this. Each week was just slightly harder than the week before." That's the entire premise of the product. A plan that adapts to where you actually are, not where a generic 5K plan thinks you should be by week three. We don't sell motivation. We sell a plan that keeps showing up at the right level.`,
  },
  {
    id: "founder-feature-spotlight",
    title: "Feature launch",
    description: "Smart Suggestions in the editor.",
    aspect_ratio: "1:1",
    story: `We just shipped Smart Suggestions in the editor. As you type "Subject:" at the top of an email, a suggestion for the rest of the line appears in soft gray next to your cursor. Hit Tab and it fills in. Keep typing and two more suggestions arrive — the next paragraph, the call to action, the sign-off. It works on emails, sales messages, support replies, and even spec docs. The underlying model is fine-tuned on your team's voice, so the suggestions sound like the people who normally write at your company — not like a generic AI. It's rolling out today to every paid plan at no extra cost. Open any editor and start typing. You'll see your first suggestion within the first sentence.`,
  },
  {
    id: "founder-pricing-clarity",
    title: "Pricing clarity",
    description: "Three tiers, no tricks.",
    aspect_ratio: "16:9",
    story: `Our pricing fits on one page. Free is zero dollars, forever. You get unlimited generations, 1080p output, and a small watermark in the corner. Most people stay on the free plan, and that's intentional — every shared clip is how new people find us. Pro is fifteen dollars a month. The watermark goes away, you get 4K output, brand kits, and renders that finish about twice as fast. Team is forty-nine dollars per seat per month. You get shared brand kits, team workspaces, role-based access, and SSO. That's it. No annual contract that locks you in. No hidden seats. No setup fees, no enterprise sales call to upgrade. You can cancel from your account page whenever you want, and if you cancel mid-cycle, we don't charge the next month. Honest pricing is a feature, and we won't change that.`,
  },
  {
    id: "founder-migration",
    title: "Honest comparison",
    description: "We're not trying to replace Notion. Here's where we win.",
    aspect_ratio: "16:9",
    story: `People keep asking how our product Stack compares to Notion. Honest answer: Notion is a great product, and we're not trying to replace it. If your team uses Notion for daily docs, meeting notes, and wikis, keep doing that — there's no upside to switching. The narrow place where Stack wins is product specs. Stack's spec pages have typed front-matter — owner, status, target ship date, linked tickets — that you can actually query across the whole workspace. Every change is tracked, so you know who edited what and when. Every spec has an explicit owner who gets notified when comments come in. If your team's specs keep slipping through cracks, or someone always ends up asking "where's the latest version of this," that's the specific problem we built for. Import your existing spec docs in about 30 seconds and try it for one sprint. If it doesn't change how your team coordinates, no hard feelings — Notion is still right there.`,
  },
];

const MARKETER: PromptTemplate[] = [
  {
    id: "marketer-launch-teaser",
    title: "Launch teaser",
    description: "Save the date for the April 12 product launch.",
    aspect_ratio: "9:16",
    story: `We've spent the last six months on a single idea: helping you ship work twice as fast without working twice as hard. We can't share the whole story yet — that's coming on April 12. What we can tell you is that the first hundred people who sign up for early access get a full year of Pro free, no questions asked, no card required. The link is in our bio. Save the date and we'll see you on launch day.`,
  },
  {
    id: "marketer-feature-launch",
    title: "Feature launch",
    description: "Team Comments inside our analytics tool.",
    aspect_ratio: "1:1",
    story: `Team Comments are live inside our analytics tool starting today. You can now leave a comment directly on any chart — a revenue dashboard, a funnel breakdown, a cohort table — and tag teammates right where the data lives. Replies thread underneath the chart instead of vanishing into Slack the moment someone scrolls past them. The next time you spot a weird drop in conversions on a Tuesday, the conversation stays with the data, attached forever, queryable later. It's available on every paid plan at no extra cost. Open the comments tab on any chart to start using it. We'd love to hear what you think.`,
  },
  {
    id: "marketer-black-friday",
    title: "Black Friday promo",
    description: "40% off Pro, locked in forever, until Friday midnight.",
    aspect_ratio: "9:16",
    story: `Black Friday only: 40% off our Pro plan, locked in forever. That's fifteen dollars a month becoming nine dollars a month, for as long as you stay on the plan. You'll get unlimited renders with no watermark, brand kits, 4K exports, and faster render queues. The code is BLACK40 and it expires Friday at midnight Eastern. After that, the regular price is back and we won't offer this again until next year. If you've been on the free plan and wondered whether Pro was worth it, this is the window. If not, no worries — we'll be here at the regular price.`,
  },
  {
    id: "marketer-webinar-promo",
    title: "Webinar promo",
    description: "Free workshop on pricing pages that convert.",
    aspect_ratio: "1:1",
    story: `We're hosting a free 30-minute workshop on April 20 at 2 p.m. Eastern. The topic is "Designing Pricing Pages That Convert" — the real research, the patterns we see across hundreds of B2B sites, and the eight design choices that drive most of the difference. Riya Mehta, our designer in residence, is teaching it live. She'll do live page reviews at the end for anyone who submits their URL in advance. Seats are limited because we want to keep the Q&A intimate. The registration link is in the bio. Bring your team — it's the kind of thing worth watching together.`,
  },
  {
    id: "marketer-newsletter-recap",
    title: "Newsletter recap",
    description: "Build Better, Issue 14 — three pieces this week.",
    aspect_ratio: "1:1",
    story: `Build Better, Issue 14 just went out. This week we covered three things. One: why your product roadmap is actually a wishlist, and the small rewrite that makes it a real roadmap again — the difference is one column. Two: the four-line spec template our team adopted six months ago, which we've now used on every single feature we've shipped since. We share the template and the reasoning behind each line. Three: a reader story about shipping twice as fast with a team that got smaller, not bigger. The full issue is in our newsletter archive — link in the bio. Subscribe and the next one lands in your inbox Tuesday morning.`,
  },
  {
    id: "marketer-campaign-launch",
    title: "Campaign teaser",
    description: "Ship less, ship better.",
    aspect_ratio: "16:9",
    story: `Most teams ship too much. Most teams also ship too small. The path between those two failure modes is narrower than people think — most of the products that lasted the decade were built by teams that held that line. We've been quietly working on a campaign about that: the products that mattered, the founders who held the line, the moments where shipping less and shipping better paid off ten years later. It's called Ship Less, Ship Better. The first piece drops next Monday. Subscribe to be notified — link in the bio.`,
  },
];

const DIAGRAM_ONLY: PromptTemplate[] = [
  {
    id: "diagram-system-architecture",
    title: "System architecture",
    description: "Webhook fanout to three worker types.",
    aspect_ratio: "16:9",
    story: `We have an Ingress service that receives webhooks from a third-party provider. The Ingress validates each webhook's signature, then drops the job onto a Redis Streams queue. From there, three different worker types each handle one kind of work. The Email worker reads jobs tagged "send_email" and dispatches messages through Amazon SES. The Slack worker reads jobs tagged "notify_slack" and posts to the Slack API. The Audit worker reads every job and writes an audit row to Postgres. Each worker only consumes its own job type from the stream. Diagram this so the data flow is labeled on each arrow.`,
  },
  {
    id: "diagram-user-journey",
    title: "User journey",
    description: "Activation funnel for a SaaS signup.",
    aspect_ratio: "16:9",
    story: `This is the activation funnel for a SaaS signup. A new user lands on the marketing site and clicks "Try free." They enter an email and password, get a verification email, and click the link inside it. That brings them to a three-question onboarding flow asking what they're building, who they're building for, and what their goal is. After that they hit the editor and create their first project. From there, they take their first real action — generating a render or exporting a file — and that's the activation moment. Some users skip onboarding entirely; their activation rates are noticeably lower. Show the typical drop-off percentages at each step (visit → signup: 8%, signup → verified: 70%, verified → onboarded: 65%, onboarded → first project: 55%, first project → activated: 60%). Title it "Activation funnel."`,
  },
  {
    id: "diagram-sequence-auth",
    title: "Sequence: OAuth + PKCE",
    description: "Full OAuth 2.0 authorization-code flow.",
    aspect_ratio: "16:9",
    story: `This is the OAuth 2.0 authorization-code flow with PKCE — the variant we use for our public API. Four actors are involved: the user's Browser, our backend App, the Authorization Server, and the Resource Server. The Browser hits our App's login endpoint. The App generates a random code_verifier, hashes it into a code_challenge, and responds with a redirect to the Authorization Server that includes the code_challenge. The user authorizes on the Authorization Server's page. The Authorization Server redirects back to our callback URL with a one-time authorization code. Our App exchanges the code plus the original code_verifier for an access token and refresh token. Now the App can call the Resource Server's API with the access token as a bearer credential. Draw this as a sequence diagram.`,
  },
  {
    id: "diagram-state-machine-order",
    title: "State machine: order",
    description: "Every state an e-commerce order can move through.",
    aspect_ratio: "16:9",
    story: `This is the state machine for an order in our e-commerce backend. The happy path is: cart → pending_payment → paid → packed → shipped → delivered. From cart or pending_payment, the order can also transition to cancelled if the customer abandons checkout or explicitly cancels. From paid or shipped, the order can transition to refunded after a dispute. From delivered, the order can transition to returned if the customer initiates a return within the 30-day window. Each transition is triggered by a specific event: "added_to_cart," "payment_confirmed," "warehouse_packed," "carrier_picked_up," "tracking_marked_delivered," "customer_cancelled," "refund_issued," "return_initiated." Label each transition with its event name. Title it "Order lifecycle."`,
  },
  {
    id: "diagram-er",
    title: "ER diagram: blog",
    description: "Users, posts, comments, tags.",
    aspect_ratio: "16:9",
    story: `This is the data model for a small multi-author blogging platform. We have four main entities: Users, Posts, Comments, and Tags. A User writes many Posts and many Comments. A Post has many Comments and many Tags. Tags are reusable across Posts, so we model the many-to-many relationship through a join table called PostTags. Each User has an id, an email, and a display_name. Each Post has an id, a foreign key to the author User, a title, a slug, a body, and a published_at timestamp. Each Comment has an id, foreign keys to its Post and its User author, and a body. Each Tag has an id and a name. Title it "Blog schema (v1)."`,
  },
  {
    id: "diagram-mindmap",
    title: "Mindmap: side project",
    description: "A 12-week mental model for shipping a side project.",
    aspect_ratio: "16:9",
    story: `This is my mental model for shipping a side project in twelve weeks. The root node is "Side project." Six main branches come off the root. Pick: validate three rough ideas with five real conversations each, choose one, walk away from the other two without regret. Build: define an MVP scope that fits in two weekends, only write code on weekends so the day job stays uncompromised, deploy to production on day one with no fancy infra. Launch: open a waitlist on a one-page site, soft-launch to fifty friends for honest feedback, then go public on a single channel. Distribute: pick one channel and go deep instead of spreading thin, write about the build process publicly, talk to actual users every single week. Money: charge from day one even if it feels awkward, set a price you can defend with a straight face, refund anyone unhappy without making them ask twice. Iterate: track exactly one metric, hold one weekly review with yourself, kill the project if the metric hasn't moved after a month. Title it "Side project, 12 weeks."`,
  },
];

const OTHER: PromptTemplate[] = [
  {
    id: "other-explain-anything",
    title: "Explain anything",
    description: "Generic explainer template — fill in your concept.",
    aspect_ratio: "16:9",
    story: `[Topic name here] is [one-sentence definition that gets to the core]. The simplest way to see it: [an everyday analogy or example that makes it click]. The actual mechanism works like this. [Three to five sentences describing how it really operates, step by step, in plain language]. The reason it matters is [the practical takeaway — what changes once you understand it, what you can now do or notice or decide]. Replace each bracket with your specifics. Write it the way you'd explain it to a curious friend over coffee — not the textbook version.`,
  },
  {
    id: "other-process-walkthrough",
    title: "Process walkthrough",
    description: "Walk a viewer through how to do a thing.",
    aspect_ratio: "16:9",
    story: `To [do the thing you're describing], here's the process. First, you need [the prerequisite — what has to be in place before you can start]. Then the core move is [the main step, described in enough detail that someone could actually follow it]. The most common mistake people make here is [the trap, and how to avoid it]. After that, [the next step that follows naturally]. You'll know you're done when [the specific result you can point at]. Replace the brackets with your own specifics — the more concrete you make each step, the better it lands.`,
  },
  {
    id: "other-story-arc",
    title: "Story arc",
    description: "Personal story — belief, moment, insight.",
    aspect_ratio: "9:16",
    story: `Most people believe [the common assumption about your topic]. I did too. Then [the specific moment or experience that made me question it — name when, where, what happened]. What I learned was [the insight, stated plainly without dressing it up]. It changed how I [the concrete behavior or decision that's different now]. If you take one thing from this, it's [the takeaway you want them to remember after they close the app]. Replace the brackets with your own story. The specifics are what makes it land — generic stories don't.`,
  },
  {
    id: "other-comparison",
    title: "X vs Y comparison",
    description: "Honest side-by-side comparison.",
    aspect_ratio: "16:9",
    story: `People keep asking whether to use [option A] or [option B] for [the use case]. Honest answer: it depends on what you're optimizing for. Option A wins on [specific dimension where A is genuinely better, with one concrete example]. It also wins on [second dimension, with example]. Option B wins on [specific dimension where B is genuinely better, with example]. It also wins on [second dimension, with example]. If your main constraint is [criterion that favors A], pick A. If your main constraint is [criterion that favors B], pick B. Replace each bracket with the real comparison you want to make.`,
  },
  {
    id: "other-timeline",
    title: "Timeline / history",
    description: "How a thing evolved across key milestones.",
    aspect_ratio: "16:9",
    story: `Here's how [your topic] evolved. In [year 1], [the founding event — what happened, who did it, why it mattered]. Then in [year 2], [the next milestone — the breakthrough, the response, or the shift]. By [year 3], [the bigger shift that changed how everyone thinks about this]. And today, [where we are now, and what's already starting to come next]. Replace the brackets with your actual timeline. The dates and the cause-and-effect between them are the whole story — that's why the specifics matter.`,
  },
  {
    id: "other-quick-demo",
    title: "Quick concept demo",
    description: "Before vs after — one idea, fast.",
    aspect_ratio: "1:1",
    story: `[Before — the old way most people do this, described in one or two concrete sentences with specifics]. [After — the new way you want to introduce, described with the same level of specifics]. The difference matters because [the practical payoff: faster, cheaper, simpler, kinder, more durable — whatever it actually is, named honestly]. Try it once. Replace the brackets with the contrast you want to demo.`,
  },
];

const TEMPLATES_BY_PERSONA: Record<Persona | string, PromptTemplate[]> = {
  teacher: TEACHER,
  social_creator: SOCIAL_CREATOR,
  founder: FOUNDER,
  marketer: MARKETER,
  diagram_only: DIAGRAM_ONLY,
  other: OTHER,
};

export function templatesForPersona(persona: string): PromptTemplate[] {
  return TEMPLATES_BY_PERSONA[persona] ?? OTHER;
}

# Samadhan · Light interface audit

**Keep the blue gradient. Make the next action obvious.** The most expensive problems come from the order and width of components. On a small phone the citizen can see categories before they can write. On a work screen the senior officer can start a task long before they can find the decision they came to make.

## Fix first

| Priority | Reproduction and evidence | Recommended change | Acceptance check |
|---|---|---|---|
| 1 · Senior decision | Open the order dispute in **Decide now**. At 390 × 844, two filled **Start work** buttons begin at y=419 and 513. The outlined **Decide order** starts at y=2812. At 1280 × 720 it starts at y=2383 in a 508 px scrolling pane. | Carry the reason for escalation into the case header. Put a short conflict summary, the affected departments and **Decide order** immediately below the deadline. Keep routine actions secondary. Reuse the existing decision dialog and permission checks. | A senior officer sees the reason and can open the decision before scrolling on either screen. Other roles keep their existing permissions. |
| 2 · Citizen intake | On English Home at 360 × 640 the text field starts at y=640. At 1280 × 720 the content ends at y=684 while the field extends to y=708. At 960 × 768 the field starts at y=816. | Move the composer above topics. Remove the second logo and duplicate assistant heading. Keep a single question, a short hint and a visible manual form option. Show a few examples and an **All topics** button. Move the explainer below when space is tight. | A first-time visitor can see the field, attach, speak and send controls without scrolling. Repeat with the phone keyboard open and in all three languages. |
| 3 · Staff status clipping | At 960 × 768 on All cases, a 213 px list with hidden overflow contains a 264 px row. **With the department** cuts off mid-word. | Use one pane until the actual content area supports two. Start by testing a 320 px list minimum and a 440 px detail minimum plus gutters. Stack status below title in narrow rows. | At 950, 960, 1024 and 1280 px, no status is cut off. Selecting a case and returning preserves filters and list position. |
| 4 · Supervisor workload | At 1280 × 720, Your team has 338 px for a 374 px table. **Overdue** appears as “Over” and its count is beyond the visible edge. **Finished in 30 days** is separately hidden by the compact layout. | Allow names to wrap. Put open and overdue counts together below the officer name in compact views. Offer the 30-day metric in a labeled expansion. | Long department names leave the entire overdue label and value visible without sideways scrolling. |
| 5 · Reduced motion | Source review found a global 100 ms duration override. The skeleton uses an infinite 2 s pulse. Shortening it to 100 ms can produce ten pulses per second. The rise keyframes also still move. | Make skeletons static under reduced motion. Disable repeating motion, stagger and translation there. Keep a text loading status for assistive technology. | With reduced motion enabled, hold a loading screen for five seconds. Verify no repeated pulses, spinning or vertical movement. Confirm the loading state is announced. |

## Screen-by-screen findings

### Citizen

| Surface | Friction | Change |
|---|---|---|
| Home | The strongest blue button says **New complaint** while already on the new complaint screen. The signed-out sidebar takes a full column to say the user must sign in. | Replace the redundant action with focus on the composer. Collapse the signed-out rail into a smaller **Track a complaint** link. |
| Home at tablet widths | The 320 px explainer competes with the center column. At 960 px the topic chips wrap into a long stack. At 744 px the signed-out header is 773 px wide and cuts into Sign in. | Switch layouts using available space. Keep the compact header longer, move the explainer below and let the composer span the usable width. |
| Chat | On mobile the manual route is behind **Details → Fill in the form**. The microphone and waveform can appear together with just one visible label. | Offer **Use a form** next to the first chat prompt. Label speech input **Dictate** and the conversation **Voice chat**. Explain whether speaking produces editable text or starts a live exchange. |
| Manual form | At 390 × 844 the form is 762 px tall in a 616 px pane. Save and Cancel are below the visible area with no scrollbar. **Save** gives little indication of what happens next. | Name the result of saving, distinguish it from final submission and ensure keyboard focus reveals all actions above navigation. |
| Complaints | At 360 px the filter strip cuts through **Closed** and **Drafts** is offscreen. The first All result was closed while open work followed. | Wrap or collapse filters with a visible count. Surface items requiring confirmation and resumable drafts first. Keep All accessible. |
| Case status | The list said Water Supply was working. The detail showed its work finished and two other departments active. These statements make responsibility hard to interpret. | Use the same summary on both screens. Distinguish the lead department from the teams currently working. Keep the tracker and due date. |
| Updates | The same topic and reference appear in a card heading and again in the body. Two similar reports are hard to distinguish. | Lead with what changed, include the locality and show the reference once. Keep earlier updates collapsed. |
| Authentication | The phone error is clear and near the field. Staff sign-in offers no visible password reveal control. | Keep the inline phone error. Offer an accessible Show password toggle and preserve the recovery link. |

### Staff and administration

| Surface | Friction | Change |
|---|---|---|
| My work | Role appears in the greeting, subtitle and account area. The first task was waiting even though one task was ready. A long task title can differ from the case heading beside it. | Use **My work** and a compact department label. Make actionable work easy to select. Put the parent case and selected task together in the detail heading. |
| Queue rows | Several lines of similar weight compete for attention. Priority, channel, date sent, owner and case number compete with deadline and blocker. | Show task, status, locality, due date and blocker first. Put source and audit metadata in details. Give the selected row a strong leading edge and visible selection marker. |
| Long cases | The officer detail measured 4,006 px inside a 508 px pane. The senior view reached 4,476 px. Scrollbars are hidden across the application. | Keep a compact summary visible. Link to Tasks, Evidence, Suggestions and History. Collapse long past-case lists. Restore scroll indicators for independent panes and test keyboard navigation. |
| Patterns | A large empty **No open matches** panel pushes recurring problems down. | Use a short empty row when another group has work. Put pending counts in the group headings. |
| Map | On mobile, three stacked filters and status chips occupy much of the first view. A blank white panel appeared before tiles loaded. | Default to an applied-filter summary and a Filters button. Show map loading feedback and keep the district list accessible if tiles fail. |
| Reports | Two empty dates give no visible reporting period. On a 360 px phone both controls read “Choose a da…”. Seven summary cells occupy nearly the entire first view. **Raised** lacks context. | State the effective period. Use a range picker or stacked fields. Show open, overdue and on-time counts first. Use the term **Escalated** if that is the metric. Preserve counts for small samples. |
| Admin navigation | Policy and Activity are top-level destinations on desktop but only appear under the person icon on mobile. | Add a labeled More destination or management menu that exposes both. Indicate the active destination there. |
| Overview | One disconnected channel is repeated in the system rail, warning card and setup panel. The demo clock shares the same hierarchy as operational settings. | Give the failure one explanation and recovery action. Keep system status compact and separate demo tools from operational actions. |
| Policy | The large version number dominates. A broken-policy test sits beside active category controls. | Show the current version, effective date and change impact together. Isolate test fixtures in a clearly labeled demo area. |
| People and Activity | Role filters look like action buttons. Long references split awkwardly across lines on mobile. | Group filters under a clear label, distinguish Add person from selection, and keep the case number together on its own line when needed. |

## Color, type and motion

Keep the existing pale gradient and white cards. Use a white surface where it clarifies an input, a selected object or a decision. Avoid putting a new box around the whole workspace.

| Light color pair | Contrast | Interpretation |
|---|---:|---|
| Main text #1D2433 on #C5D5EF | 10.45:1 | Strong even at the deeper gradient endpoint. |
| Secondary text #434D63 on #C5D5EF | 5.70:1 | Keep it for supporting details. Remove repeated information before reducing text size. |
| White on primary #2C5FC0 | 5.99:1 | Keep filled primary actions. |
| Primary #2C5FC0 on #C5D5EF | 4.03:1 | Normal-size links can fall below 4.5:1. Use #234E9F for links over the gradient, giving 5.31:1 at that endpoint. |
| Error #B42318 on #C5D5EF | 4.43:1 | Put errors on white or darken the text where it appears directly on deeper blue. |
| Border #8390A8 against white / deeper blue | 3.22:1 / 2.17:1 | Check the actual adjacent colors wherever the outline is necessary to identify an input. |
| Selected fill #DFE9FB against middle blue #D5E0F4 | 1.09:1 | The selected row can visually merge into the page. Add a non-color marker and retain aria-current. |

These are calculated token comparisons. A gradient varies by position. The values identify risks, not a page-wide accessibility verdict. Check rendered backgrounds, focus rings, disabled states and text sizes individually.

**Typography.** Keep Urbanist and the Devanagari fallback. At 390 × 844, English, Hindi and Marathi home fields began at y=640, 604 and 552 respectively. Allow for changing line lengths. Use stronger weight for task titles and dates, a quieter second line for metadata, and tabular numbers for counts. Avoid increasing all text uniformly.

**Motion.** Topic links have a 200 ms color transition. Their list items rise 12 px over 400 ms with up to 160 ms delay. This also appears in frequently visited lists. Remove the stagger on repeat visits and filtering. Keep hover feedback brief and reserve noticeable animation for meaningful changes such as a saved draft. The generic three-block loading screen gives little indication of the split layout about to appear. Match placeholders to the actual queue and report layouts. Treat local development compilation time separately from production performance.

## Implementation and verification

1. Start with [case actions](../frontend/src/features/casework/components/case-desk.tsx), [order decision](../frontend/src/features/casework/components/loop-decision.tsx), [citizen entry](../frontend/src/features/report/components/new-report.tsx) and [message bar](../frontend/src/features/report/components/message-bar.tsx).
2. Check [header](../frontend/src/components/layout/site-header.tsx), [split view](../frontend/src/components/layout/split-view.tsx), [selected row](../frontend/src/components/case-row-link.tsx) and [workload table](../frontend/src/components/workload-table.tsx) together. Keep link behavior in sync with the breakpoint that shows the detail pane.
3. Correct [global motion and colors](../frontend/src/app/globals.css) and [loading placeholders](../frontend/src/components/layout/page-skeleton.tsx). Test reduced motion separately from default motion.
4. Retest at 360 × 640, 390 × 844, 744 × 800, 768 × 800, 960 × 768, 1024 × 768 and 1280 × 720. Add 320 px reflow, 200% zoom, keyboard-only use, a real phone keyboard and a screen reader. Check English, Hindi and Marathi with long department names.

## Scope and design references

This is an expert walkthrough of a local development build. It covered public and signed-in citizen screens, Public Works officer and supervisor, senior officer and admin. Light mode was the focus. Phone and tablet sizes were browser viewport tests. Language comparisons covered the public homepage. No complaints, task decisions, messages, policy changes or personnel edits were submitted. Live voice, uploads, offline recovery, every departmental account, production speed and full assistive-technology behavior remain unverified. Findings describe observed friction and implementation risks, not measured user failure rates.

The review used Jakob Nielsen’s principles for status visibility, recognition and error recovery. [Nielsen Norman Group](https://www.nngroup.com/articles/ten-usability-heuristics/)

Citizen flow recommendations draw on guidance for simple public services and focused questions. [GOV.UK Service Standard](https://www.gov.uk/service-manual/service-standard/point-4-make-the-service-simple-to-use) and [GOV.UK Design System](https://design-system.service.gov.uk/patterns/question-pages/)

The motion review distinguishes everyday interactions from occasional expressive feedback. [IBM Carbon](https://carbondesignsystem.com/elements/motion/overview/)

The contrast and reflow checks use accessibility criteria for text, controls, focus and responsive content. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

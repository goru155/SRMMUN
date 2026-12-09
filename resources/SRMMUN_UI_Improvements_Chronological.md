# SRMMUN Website --- UI Improvements in Chat Order

This document consolidates the UI improvements requested for the
existing SRMMUN website, preserving the order in which they were
discussed. It is intended as an implementation checklist for the coding
agent working in the existing repository:

**Repository:** https://github.com/goru155/SRMMUN

## 1. Overall Website Visual Transformation

**Scope:** Website-wide visual experience and homepage presentation.

-   Improve the existing website so its elements feel intentional,
    significant, and immersive rather than like disconnected sections.
-   Establish a distinctive visual identity and stronger visual
    hierarchy.
-   The initial transformation discussion explored a more expressive,
    high-motion direction. The later selected direction refined this to
    an **editorial visual style**, a **photography-led hero**, and
    **balanced animation intensity**.
-   Keep the existing website structure and working functionality intact
    while improving the presentation.
-   Use the official SRMMUN event logo as the source of truth for the
    website palette. Preserve the logo and derive the interface colors
    from it.
-   Maintain a polished, cohesive experience across the homepage and
    connected pages.

## 2. Globe Placement and Scroll-Driven Visual Treatment

**Scope:** The globe visual in the navy-blue homepage section.

-   Keep the globe exclusively within the navy-blue section; it must not
    spill into or appear behind unrelated sections.
-   Position it centrally toward the end of that section.
-   Make it substantially larger so it feels like an intentional,
    immersive background element.
-   Blend it naturally into the navy section rather than presenting it
    as a detached graphic.
-   Ensure the globe's placement and scale work with the section's
    content and scrolling behavior.
-   Preserve the established page layout and avoid accidental overlap
    with adjacent sections.

## 3. Homepage Typography Update

**Scope:** Homepage typography and text hierarchy.

Use the selected font pairing consistently in the relevant homepage
sections:

-   **Headings:** Cormorant Garamond.
-   **Body text and navigation:** Inter.

Implementation requirements:

-   Apply a clear hierarchy between headings, subheadings, body copy,
    labels, and navigation.
-   Keep typography responsive across desktop, tablet, and mobile.
-   Preserve readability and the editorial character of the selected
    visual direction.
-   Avoid introducing unrelated font families without a clear
    implementation need.

## 4. Participant Dashboard --- Holographic ID Card

**Scope:** Existing participant dashboard ID-card area.

-   Integrate a React Bits **HoloCard**-style interactive holographic
    treatment into the participant dashboard.
-   Use the existing event ID-card artwork as the actual card content;
    do not replace it with a newly invented card design.
-   Preserve all existing participant information, identifiers, QR
    code/credentials, and data bindings.
-   Add a restrained holographic finish that responds smoothly to
    pointer movement and feels premium.
-   Keep the card readable and ensure the effect does not obscure any
    important information or QR code.
-   Make the interaction work appropriately on touch devices, with a
    sensible non-hover fallback.
-   Keep the dashboard's existing functionality, layout, and data flow
    intact.

## 5. Homepage --- Council Cards with Flip Interaction

**Scope:** The third box/section on the homepage containing the councils
or committees.

Replace the current presentation of these boxes with interactive flip
cards:

**Front of each card** - Display the relevant council/committee image. -
Display the council/committee name clearly. - Keep the front visually
engaging and consistent across all cards.

**Back of each card** - Display a short description of that
council/committee. - Keep the description readable and concise. -
Maintain consistent spacing and card dimensions.

**Interaction** - Use a React Bits **FlipCard**-style interaction. -
Support click/tap to flip, not hover alone, so the interaction works on
touchscreens. - Use smooth, restrained transitions. - Preserve the
existing council data and content; do not invent committees or
descriptions. - Ensure keyboard accessibility and provide a clear
interaction affordance.

## 6. OTP Verification --- Reusable CodeSlots Input

**Scope:** Every OTP verification flow that already exists in the
application.

Integrate the React Bits **CodeSlots** component as a reusable OTP-entry
interface wherever the application currently requires OTP verification.

First inspect the repository and identify the actual OTP flows. Apply
the component to the existing flows only; do not invent new OTP
requirements or assume that unimplemented flows exist.

Potential locations to check include: - Registration or email
verification. - Authentication or login, if OTP is used there. -
Password recovery or account recovery, if supported. - Any other
existing email or phone OTP verification step.

**Input and interaction** - Use the backend-required OTP length; use six
digits only where that matches the existing backend. - Support direct
digit entry, paste, backspace/delete, arrow-key navigation, and mobile
numeric keyboards. - Use appropriate autocomplete and accessible
labels. - Provide a visible caret/focus state and responsive slot
sizing. - Preserve the component's smooth slot-fill and state
transitions.

**Verification states** - Idle: ready for OTP entry. - Verifying: show
that the existing verification request is in progress and prevent
duplicate submissions. - Success: show success only after the backend
confirms the OTP; then continue the existing flow. - Error: communicate
an invalid OTP and use the component's error treatment. - Expired:
communicate expiry and connect to the existing resend behavior.

**Backend and security constraints** - Keep the existing OTP generation,
delivery, verification endpoint/API, expiry rules, attempt limits,
resend cooldown, and navigation logic. - The component is an input and
presentation layer; it must not replace server-side verification. - Do
not treat a fully populated OTP field as successful verification. - Do
not log or persist OTP values unnecessarily. - Preserve the existing
resend flow and cooldown behavior. - Clear sensitive input when
appropriate, including when leaving or unmounting the verification step.

**Visual integration** - Adapt colors and sizing to the SRMMUN design
system. - Respect reduced-motion preferences. - Keep the OTP experience
consistent wherever the reusable component is used.

## 7. Replace the Navbar --- Central Logo with Radial Navigation

**Scope:** Complete replacement of the existing navbar.

Create a distinctive navigation composition using the React Bits
**OptionWheel** as the interaction foundation, adapting its layout into
a radial arrangement.

**Central logo** - Place the existing SRMMUN logo at the exact visual
center of the composition. - Keep it stationary and visually
prominent. - Reuse the real project logo asset. - Do not allow
navigation options to overlap or obscure it.

**Navigation options** - Arrange all existing navbar options around the
central logo in a balanced circular/radial layout. - Preserve every
existing navigation label, route, destination, and relevant active-link
behavior. - Do not invent new links or remove existing destinations. -
Clicking an option must navigate to its existing page or section. -
Clearly distinguish the active route from inactive options.

**OptionWheel adaptation** - Do not render the supplied OptionWheel
unchanged as a vertical curved list beside the logo. - Adapt its
geometry and styling to create the required radial composition. -
Preserve useful interaction behavior such as smooth selection, pointer
interaction, and keyboard support where appropriate. - Disable tick
audio by default; navigation should not introduce unnecessary sound.

**Responsive behavior** - Desktop: retain the full radial composition
with balanced spacing. - Tablet: scale the composition and typography
while preserving readability. - Mobile: use a compact, usable
arrangement that retains the central-logo concept wherever practical; do
not force an unusable desktop-sized circle into a narrow viewport. -
Prevent clipping, overlap, and horizontal overflow.

**Accessibility and motion** - Support pointer, touch, and keyboard
interaction. - Provide visible focus and active states. - Respect
reduced-motion preferences. - Keep transitions smooth and restrained.

## Global Implementation Rules

Apply these rules to all improvements above:

1.  **Inspect before editing.** Review the existing repository,
    component structure, routes, design tokens, assets, and current
    behavior before changing anything.
2.  **Preserve working functionality.** Do not break existing
    registration, participant dashboard, authentication, OTP, routing,
    or other established flows.
3.  **Reuse real project content.** Use the existing SRMMUN logo,
    ID-card artwork, council data, navigation labels, and backend data.
    Do not fabricate replacements.
4.  **Follow the project stack.** Use the framework, language, styling
    conventions, and dependencies already established in the repository.
    Convert supplied JavaScript components to TypeScript if the project
    requires it.
5.  **Avoid unrelated changes.** Do not redesign unrelated sections or
    modify backend/database behavior unless a change is strictly
    necessary and explicitly justified.
6.  **Make every interaction functional.** Do not deliver decorative
    controls that appear interactive but do not work.
7.  **Test responsive layouts.** Check desktop, tablet, and mobile,
    including touch behavior.
8.  **Check accessibility.** Include keyboard support, visible focus,
    appropriate semantics, readable contrast, and reduced-motion
    handling.
9.  **Validate the result.** Run the available lint, type-check, and
    production build commands. Resolve errors introduced by the
    implementation.

## Consolidated Implementation Order

Follow this order to match the sequence of improvements discussed:

1.  Overall website visual transformation and visual direction.
2.  Globe placement and scroll-driven visual treatment.
3.  Homepage typography update.
4.  Participant dashboard holographic ID card.
5.  Homepage council flip cards.
6.  Reusable CodeSlots OTP verification interface.
7.  Complete navbar replacement with central logo and radial navigation.

**Important:** This is a chronological consolidation of requested UI
improvements, not permission to implement all changes in one large,
risky rewrite. Make each change in a focused, reviewable step and verify
it before moving to the next.


## 8. Homepage — ScrollStack Card Experience

**Scope:** Existing homepage card collections, especially the council/committee cards.

Integrate the React Bits **ScrollStack** and **ScrollStackItem** components to create a scroll-driven card-stacking experience.

### Identify suitable card sections

- Inspect the homepage and identify existing card collections.
- Prioritize the council/committee cards in the third homepage section, which already have a requested flip-card interaction.
- Apply ScrollStack only to card collections where the effect improves the experience.
- Do not wrap every card or unrelated dashboard component indiscriminately.

### Stacking behavior

- Cards should enter the viewport progressively as the user scrolls.
- Earlier cards should remain pinned as subsequent cards approach.
- New cards should settle naturally above the previous cards.
- Earlier cards should scale down subtly to create depth.
- Keep the completed stack pinned briefly before allowing the page to continue.
- Make the transitions smooth, controlled, and intentional.

### Preserve existing card designs and interactions

For the council/committee cards, preserve the previously requested design:

**Front**
- Existing council/committee image.
- Council/committee name.

**Back**
- Short description of the respective council/committee.

**Flip interaction**
- Preserve the existing FlipCard interaction.
- Support click/tap, including on touch devices.
- Ensure flipping works independently of the ScrollStack animation.
- Prevent card interactions from accidentally triggering unwanted scrolling or navigation.
- Do not replace existing card content with generic ScrollStack example cards.

### Suggested starting configuration

| Property | Suggested value |
|---|---:|
| itemDistance | 110 |
| itemStackDistance | 28 |
| stackPosition | 15% |
| itemScale | 0.045 |
| baseScale | 0.82 |
| dimAmount | 0.18 |
| blurAmount | 0 |
| tiltAmount | 0 |
| rotationAmount | 0 |
| holdDistance | 180 |
| smoothScroll | true |
| snap | false |
| useWindowScroll | true |

Treat these values as starting points. Adjust them to the actual card dimensions and page layout. Prioritize visibility, readability, subtle depth, and natural scrolling over dramatic effects.

### Visual consistency

- Reuse existing SRMMUN card colors, typography, images, borders, and design tokens.
- Preserve the editorial visual direction.
- Keep card content as the primary visual focus.
- Avoid excessive shrinking, darkening, rotation, blur, gradients, or decorative effects.

### Scroll and section integration

- Prefer normal page scrolling with `useWindowScroll` where appropriate.
- Ensure parent containers do not introduce conflicting overflow settings that prevent sticky positioning.
- Preserve natural transitions into the next homepage section and footer.
- Use the hold distance to create a deliberate pause after the final card stacks.
- Do not trap users in a nested scroll container.
- Preserve mouse wheel, touch, keyboard, and scrollbar scrolling.

### Responsive behavior

**Desktop**
- Use the full stacked-card experience with sufficient spacing and readable content.

**Tablet**
- Adjust card dimensions and stack spacing to prevent excessive overlap.

**Mobile**
- Adapt card dimensions and stacking intensity to the viewport.
- Preserve touch scrolling and card interactions.
- Keep card content readable; simplify the effect if necessary rather than compromising usability.

### Technical integration

Before implementation:

1. Inspect the homepage component structure and identify the relevant card collections.
2. Inspect the existing FlipCard implementation and event handling.
3. Check page scrolling, sticky positioning, and parent overflow behavior.
4. Follow the project's existing React and TypeScript conventions.

Then:

- Add ScrollStack and ScrollStackItem in the appropriate component directory.
- Convert the supplied JavaScript source to TypeScript if required.
- Preserve animation cleanup, resize handling, and reduced-motion behavior.
- Avoid duplicate scroll listeners and conflicting animation systems.
- Keep the implementation reusable where appropriate.

### Constraints and validation

- Do not redesign the homepage or replace existing card content.
- Do not remove the council-card flip interaction.
- Do not break navigation or other card interactions.
- Do not modify unrelated sections or backend functionality.
- Test stacking order, final-card release, and normal page scrolling.
- Test flipping while the stack is active.
- Check desktop, tablet, and mobile layouts.
- Check sticky-positioning conflicts, clipping, and overlapping content.
- Verify reduced-motion behavior.
- Run the available lint, type-check, and production build commands.

**Expected outcome:** Existing homepage card sections gain a restrained, immersive scroll-driven stacking effect while retaining their original content, design, and interactions.

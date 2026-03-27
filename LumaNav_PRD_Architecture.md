# LumaNav – Intelligent Gaming UI Navigation System
## Complete Product Documentation

---

## TABLE OF CONTENTS

1. [Product Requirements Document (PRD)](#1-product-requirements-document)
2. [UI/UX Design System](#2-uiux-design-system)
3. [App Flow Diagram](#3-app-flow-diagram)
4. [System Architecture](#4-system-architecture)
5. [Backend Documentation](#5-backend-documentation)
6. [Implementation Plan](#6-implementation-plan)
7. [Performance Strategy](#7-performance-strategy)
8. [Future Enhancements](#8-future-enhancements)

---

# 1. PRODUCT REQUIREMENTS DOCUMENT

## 1.1 Problem Statement

Modern gaming and interactive web applications suffer from passive, static navigation paradigms. Users — particularly from gaming-native generations (Gen Z, Gen Alpha) — expect environments that respond to their presence, anticipate their intent, and reward interaction with sensory feedback. Existing navigation systems are:

- **Static**: No response to user movement or behavior patterns
- **Impersonal**: No adaptation to age, preference, or usage history
- **Sensory-flat**: No audio or kinesthetic engagement
- **Memory-less**: Each session starts from zero with no learning
- **Accessibility-blind**: Motion and sound cannot be disabled

**LumaNav** solves this by creating a living navigation layer — one where every cursor movement paints the interface, menus magnetically attract the user's pointer, sounds respond to interaction context, and the entire UI morphs intelligently based on who is using it.

---

## 1.2 Product Goals

| Priority | Goal | Success Metric |
|----------|------|----------------|
| P0 | Deliver a fluid, 60fps glow-trail cursor experience | Lighthouse performance ≥ 85, no jank below 60fps |
| P0 | Implement age-based personalization pipeline | 100% of UI parameters adapt on age/gen input |
| P1 | Build magnetic navigation with hover attraction | Cursor attraction within 80px radius of nav elements |
| P1 | Integrate spatial audio via Web Audio API | 5 distinct sound events, <10ms latency |
| P1 | Implement heatmap memory with localStorage + backend sync | Heatmap visible within 3 sessions |
| P2 | Add 3D depth parallax via Three.js | Measurable perceived depth on trail layer |
| P2 | Full accessibility compliance (WCAG 2.1 AA) | Reduce-motion and mute-sound toggles functional |
| P3 | Backend analytics and preference persistence | Data round-trip <200ms on p95 |

---

## 1.3 User Personas

### Persona 1 — "Kiran" (Gen Alpha, Age 13)
- **Context**: Plays Fortnite, watches YouTube Shorts, uses TikTok
- **Behavior**: Fast swipe gestures, short attention spans, expects instant visual reward
- **Needs**: High animation intensity, bold color shifts, punchy sound effects
- **Pain Points**: Boring, adult-designed UIs feel "dead"
- **LumaNav Adaptation**: Bright mint/electric trails, high particle count, energetic click sounds

### Persona 2 — "Zara" (Gen Z, Age 22)
- **Context**: Indie gamer, UI/UX student, uses Figma daily
- **Behavior**: Aesthetic-conscious, shares screenshots, values polish
- **Needs**: Clean but expressive design, subtle motion, cinematic transitions
- **Pain Points**: Cheap-looking neon gimmicks, overdesigned UIs
- **LumaNav Adaptation**: Refined violet/navy trails, medium intensity, soft whoosh sounds

### Persona 3 — "Dev" (Millennial, Age 34)
- **Context**: Product manager, casual gamer on weekends, uses productivity tools
- **Behavior**: Efficiency-driven, appreciates intelligence in tools, dislikes noise
- **Needs**: Functional clarity, subtle delight, zero cognitive overhead
- **Pain Points**: Gimmicky UIs that slow workflow, loud sound effects
- **LumaNav Adaptation**: Warm white/soft blue trails, low intensity, minimal ambient tones

### Persona 4 — "Maya" (Accessibility User, Age 28)
- **Context**: Photosensitive epilepsy, uses screen reader occasionally
- **Behavior**: Immediately disables motion in any app that allows it
- **Needs**: Full motion disable, full sound disable, high contrast option
- **Pain Points**: Sites that ignore prefers-reduced-motion, autoplay sounds
- **LumaNav Adaptation**: Static cursor, no trails, no sound, high-contrast mode

---

## 1.4 Use Cases

### UC-01: First Visit Onboarding
**Actor**: New user (any persona)
**Trigger**: Opens LumaNav for the first time
**Steps**:
1. Landing screen displays LumaNav logo with a gentle pulse
2. Age input modal appears with textbox and generation selector
3. User enters age and selects generation
4. System calculates adaptation profile and stores in localStorage
5. Backend receives preference payload via POST /api/preferences
6. UI transitions to personalized state with adapted colors, speed, sound
7. Brief onboarding tooltip sequence introduces trail, magnetic nav, and sound

### UC-02: Navigation with Trail
**Actor**: Any logged-in user
**Trigger**: Mouse movement across screen
**Steps**:
1. ParticleEngine initializes on mount, binds mousemove listener
2. Each mousemove event spawns N particles at cursor position (N = intensity × generationMultiplier)
3. Particles receive velocity vector from cursor delta, apply easing
4. Predictive vector extends trail slightly ahead of cursor
5. Particles fade (opacity 1 → 0) over lifetime (200–800ms depending on profile)
6. Canvas re-renders on every requestAnimationFrame tick
7. Heatmap tracker records position in 20×20 grid buckets every 500ms

### UC-03: Magnetic Menu Interaction
**Actor**: Any user
**Trigger**: Cursor enters 80px radius of a menu item
**Steps**:
1. MagnetEngine detects proximity via distance calculation each RAF frame
2. Attraction force applied: F = (80 - distance) / 80 × magnetStrength
3. Cursor visually shifts toward element (CSS translate on cursor overlay)
4. Sound engine plays hover tone (frequency adapted per generation)
5. Menu item glows with item-specific halo effect
6. On click: click sound plays, trail bursts into radial splash, navigation fires

### UC-04: Heatmap Memory
**Actor**: Returning user
**Trigger**: Session start with existing localStorage data
**Steps**:
1. On mount, system reads `lumanav_heatmap` from localStorage
2. Heatmap grid overlaid on canvas at 5% opacity as ambient glow
3. High-frequency zones (>50 visits) render with +30% glow intensity
4. Background sync: every 2 minutes, POST /api/analytics with delta since last sync
5. On next load, GET /api/preferences/{userId} merges backend + local data

### UC-05: Accessibility Override
**Actor**: Maya (accessibility persona)
**Trigger**: User toggles "Reduce Motion" in settings panel
**Steps**:
1. Settings panel opened via gear icon (keyboard: Shift+S)
2. User clicks "Reduce Motion" toggle
3. System sets `motionReduced: true` in preference store
4. ParticleEngine immediately stops rendering, clears canvas
5. Cursor returns to default OS cursor (no overlay)
6. All CSS transitions set to 0ms via `data-reduced-motion` attribute on root
7. Preference saved to localStorage and backend sync

---

## 1.5 Functional Requirements

### FR-01: Particle Engine
- Minimum 60fps on mid-range hardware (MacBook Air M1, Chrome)
- Maximum 500 simultaneous particles without frame drop
- Particles must support: color, size, opacity, velocity, lifetime, blur radius
- Trail must respond to cursor speed: fast = longer, fainter trail; slow = shorter, brighter trail

### FR-02: Physics Engine
- Velocity decay using exponential falloff: `v(t) = v₀ × e^(-λt)` where λ = dampingCoefficient
- Position interpolation using lerp: `pos = lerp(prev, curr, 0.65)`
- Easing curve: cubic-bezier approximation for natural motion feel
- Predictive position: `predicted = curr + (curr - prev) × lookahead`

### FR-03: Sound System
- Events: hover, click, navigation_open, navigation_close, ambient_loop
- All sounds generated procedurally via Web Audio API (no audio files required)
- Volume envelope: attack 10ms, decay 50ms, sustain 0.6, release 200ms
- Generation-specific tuning: Gen Alpha (higher freq, punchy), Gen Z (mid, warm), Millennial (low, minimal)

### FR-04: Age-Based Personalization
- Age input: integer, 8–80 range
- Generation auto-detection: <14 Alpha, 14–27 Gen Z, 28–43 Millennial, 44+ Boomer
- Manual override via toggle always takes priority
- Adaptation parameters: color hue shift (0–360°), particle count multiplier (0.5×–2×), animation speed multiplier (0.5×–2×), sound pitch modifier (0.7×–1.3×), spacing scale (0.8–1.2)

### FR-05: Heatmap Memory
- Grid resolution: 40×40 cells over viewport
- Cell heat: integer 0–255, incremented on cursor dwell (500ms in cell)
- Decay: heat × 0.99 per session (gradual cooling)
- Rendering: radial gradient per cell, opacity = heat/255 × 0.4
- Persistence: localStorage key `lumanav_heatmap_v2`, synced to backend

### FR-06: Magnetic Navigation
- Detection radius: 80px default, configurable
- Force calculation: inverse-square falloff
- Maximum cursor displacement: 12px
- Smooth interpolation: 60fps lerp toward attracted position
- Override: user can drag against magnetic force

### FR-07: 3D Depth Trails
- Three.js scene with orthographic camera
- Particle z-position varies ±50 units based on cursor speed
- Parallax on camera: slight tilt (max ±3°) following cursor position
- Depth of field: blur increases with z-distance from focal plane (0)

---

# 2. UI/UX DESIGN SYSTEM

## 2.1 Color Palette

### Base Palette (Refined, non-cyberpunk)

```
Primary Background:   #070D1A   (Deep Midnight Navy)
Surface Level 1:      #0D1829   (Elevated Surface)
Surface Level 2:      #132036   (Card Background)
Surface Level 3:      #1A2940   (Hover State Surface)
Border Subtle:        #1E3050   (Hairline Border)
Border Active:        #2A4570   (Active/Focus Border)
```

### Accent Palette

```
Electric Blue:        #3D9EFF   (Primary Action)
Electric Blue Glow:   #3D9EFF44 (Glow Layer)
Mint Green:           #4DFFD2   (Success / Active)
Mint Glow:            #4DFFD244 (Mint Glow Layer)
Soft Violet:          #9B8FFF   (Secondary / Hover)
Violet Glow:          #9B8FFF33 (Violet Glow Layer)
Warm White:           #E8F0FF   (Text Primary)
Cool Gray:            #8A9BB5   (Text Secondary)
Muted Blue:           #3A5070   (Text Disabled)
```

### Trail Color Maps by Generation

```
Gen Alpha:
  primary:  #4DFFD2   (Bright Mint)
  secondary: #3D9EFF  (Electric Blue)
  glow:     #4DFFD2BB

Gen Z:
  primary:  #9B8FFF   (Soft Violet)
  secondary: #3D9EFF  (Electric Blue)
  glow:     #9B8FFFAA

Millennial:
  primary:  #E8F0FF   (Warm White)
  secondary: #3D9EFF  (Subtle Blue)
  glow:     #E8F0FF66

Boomer:
  primary:  #3D9EFF   (Clean Blue)
  secondary: #8A9BB5  (Gray)
  glow:     #3D9EFF55
```

### Semantic Colors

```
Error:    #FF5C6A
Warning:  #FFB547
Success:  #4DFFD2
Info:     #3D9EFF
```

---

## 2.2 Typography

### Font Stack

```css
--font-display: 'Syne', sans-serif;        /* Headings, Logo, Nav */
--font-body: 'DM Sans', sans-serif;        /* Body, Labels, UI text */
--font-mono: 'JetBrains Mono', monospace;  /* Code, Data, Debug overlay */
```

### Type Scale (based on 16px base, 1.25 Major Third)

```
Display XL:   48px / 1.1 / -0.04em  / Syne 700
Display L:    38px / 1.15 / -0.03em / Syne 700
Heading 1:    30px / 1.2 / -0.02em  / Syne 600
Heading 2:    24px / 1.3 / -0.015em / Syne 600
Heading 3:    19px / 1.4 / -0.01em  / DM Sans 600
Body L:       18px / 1.6 / 0        / DM Sans 400
Body M:       16px / 1.6 / 0        / DM Sans 400
Body S:       14px / 1.55 / 0.01em  / DM Sans 400
Label:        12px / 1.4 / 0.08em   / DM Sans 500 (uppercase)
Mono:         13px / 1.5 / 0        / JetBrains Mono 400
```

### Text Glow Effects

```css
/* Navigation items */
text-shadow: 0 0 20px rgba(61, 158, 255, 0.6),
             0 0 40px rgba(61, 158, 255, 0.3);

/* Active menu items */
text-shadow: 0 0 12px rgba(77, 255, 210, 0.8),
             0 0 30px rgba(77, 255, 210, 0.4);
```

---

## 2.3 Component Design

### Navigation Bar

```
Height: 64px
Background: rgba(13, 24, 41, 0.85)
Backdrop filter: blur(20px) saturate(180%)
Border-bottom: 1px solid rgba(30, 48, 80, 0.8)
Box-shadow: 0 1px 0 rgba(61, 158, 255, 0.08),
            0 8px 32px rgba(7, 13, 26, 0.4)

Logo: Left-aligned, 140px wide, Syne 700, Warm White
     Underline animation on hover: electric blue, 2px, slide from left

Nav Items:
  - Default: DM Sans 500, Cool Gray, 15px
  - Hover: Warm White + soft blue glow text shadow
  - Active: Electric Blue + mint underline
  - Spacing: 36px between items
  - Padding: 8px 16px
  - Border-radius: 6px
  - Hover background: rgba(61, 158, 255, 0.08)
  - Transition: all 200ms cubic-bezier(0.25, 0.46, 0.45, 0.94)

Magnetic zone radius: 80px
```

### Cursor Overlay

```
Default size: 16px × 16px
Shape: Outer ring (2px border, Electric Blue, 50% border-radius)
       Inner dot (4px, Mint Green, filled)
Blend mode: screen (for glow blending with background)
Transition: scale on hover 1.8×, color shift on click
Z-index: 9999 (always on top)
Pointer-events: none (never intercepts clicks)
```

### Age Input Modal (Onboarding)

```
Backdrop: rgba(7, 13, 26, 0.9) + blur(8px)
Card:
  Width: 480px
  Padding: 48px
  Background: Surface Level 2 (#132036)
  Border: 1px solid rgba(61, 158, 255, 0.2)
  Border-radius: 16px
  Box-shadow: 0 32px 64px rgba(7, 13, 26, 0.8),
              0 0 0 1px rgba(61, 158, 255, 0.1),
              inset 0 1px 0 rgba(255,255,255,0.05)

Title: "Who's navigating?" — Display L, Warm White
Subtitle: Body M, Cool Gray

Age Input:
  Type: number
  Height: 52px
  Background: rgba(255,255,255,0.03)
  Border: 1px solid Border Subtle
  Focus border: Electric Blue + glow shadow
  Font: DM Sans 500, 18px, Warm White
  Border-radius: 10px

Generation Chips (4):
  Layout: 2×2 grid
  Each chip: 180px × 52px, border-radius 10px
  Default: Surface Level 2, Border Subtle
  Selected: Electric Blue border + 10% blue fill + glow
  Font: DM Sans 500, 14px
  Icons: Small emoji per gen (α, Z, M, B)

CTA Button:
  "Begin Navigation"
  Width: 100%
  Height: 52px
  Background: linear-gradient(135deg, #3D9EFF, #2A7FE8)
  Hover: +8% brightness, subtle scale 1.01
  Active: scale 0.99
  Border-radius: 10px
  Font: DM Sans 600, 16px, White
  Box-shadow: 0 8px 24px rgba(61, 158, 255, 0.35)
```

### Navigation Menu (Side Panel / Drawer)

```
Width: 280px
Background: Surface Level 1
Border-right: 1px solid Border Subtle + glow on active
Animation: slide-in from left, 320ms cubic-bezier(0.32, 0, 0.17, 1)
Backdrop: blur behind content

Menu Items:
  Height: 48px
  Padding: 0 20px
  Icon: 20px, left-aligned, Electric Blue
  Label: DM Sans 500, 15px, Warm White
  Active state: left border 3px Electric Blue,
                background rgba(61,158,255,0.08),
                text + icon shift to Mint
  Hover: background rgba(255,255,255,0.03), slight translateX(2px)
  Transition: 150ms ease

Section dividers: 1px rgba(30,48,80,0.8), 8px margin

Footer: User badge (age group + gen label), settings gear
```

### Settings Panel

```
Position: Fixed bottom-right, 320px wide
Slide-up animation from bottom
Sections:
  1. Motion Controls
     - Reduce Motion toggle (switch, 44px × 24px)
     - Trail Intensity slider (0-100, custom styled)
     - Speed Multiplier (0.5× to 2×)
  2. Sound Controls
     - Mute All toggle
     - Volume slider
     - Sound Profile select (Minimal / Moderate / Full)
  3. Visual Profile
     - Color Theme override (Adaptive / Electric Blue / Mint / Violet)
     - Particle Count (Low / Medium / High / Ultra)
  4. Accessibility
     - High Contrast mode
     - Cursor Size (S / M / L)
     - Keyboard Navigation mode
```

### Heatmap Overlay

```
Canvas layer: position absolute, top 0 left 0, full viewport
Z-index: 1 (behind UI, above background)
Opacity: 0.15 default, 0.3 in heatmap-view mode
Blend mode: screen
Cell rendering: radial gradient per hot cell
  center: rgba(61, 158, 255, cellHeat/255 × 0.7)
  edge: transparent
Radius: cell size × 1.5 (slight overflow for smooth merge)
```

---

## 2.4 Spacing & Layout System

```
Base unit: 4px

Spacing scale:
  xs:  4px
  sm:  8px
  md:  16px
  lg:  24px
  xl:  32px
  2xl: 48px
  3xl: 64px
  4xl: 96px

Breakpoints:
  mobile:  < 640px
  tablet:  640px – 1024px
  desktop: 1025px – 1440px
  wide:    > 1440px

Grid: 12-column, 24px gutters, 80px max-width side margins (desktop)
```

---

## 2.5 Interaction Design

### Trail Interaction States

```
Resting cursor:
  - Outer ring: 16px, Electric Blue, 30% opacity
  - Inner dot: 4px, Mint, 100%
  - Idle pulse animation: scale 1.0→1.2→1.0, 2s, ease-in-out

Moving cursor (slow, < 3px/frame):
  - Particles: 4–6 per frame
  - Lifetime: 600ms
  - Size: 3–5px
  - Opacity gradient: 0.8→0

Moving cursor (fast, > 15px/frame):
  - Particles: 12–18 per frame
  - Lifetime: 300ms
  - Size: 2–3px (thinner, sharper)
  - Opacity gradient: 0.5→0 (more transparent = speed effect)

On nav hover:
  - Particles: burst of 20 particles radially
  - Color: shifts to item's accent color
  - Size: 4–8px, random
  - Spread: 40px radius

On click:
  - Radial explosion: 30 particles, spread 80px
  - Ripple ring: 0px → 60px, opacity 1→0, 400ms
  - Sound: click tone
```

### Animation Timing Library

```
Quick:      150ms  cubic-bezier(0.25, 0.46, 0.45, 0.94)
Standard:   250ms  cubic-bezier(0.32, 0, 0.17, 1)
Smooth:     350ms  cubic-bezier(0.4, 0, 0.2, 1)
Dramatic:   500ms  cubic-bezier(0.16, 1, 0.3, 1)
Spring:     400ms  cubic-bezier(0.34, 1.56, 0.64, 1)
```

---

# 3. APP FLOW DIAGRAM

## 3.1 User Journey

```
[New User]
    │
    ▼
┌──────────────────────────────┐
│  LANDING PAGE                │
│  - Logo animation (1.2s)     │
│  - "Start Exploring" CTA     │
│  - Background trail demo     │
└──────────────┬───────────────┘
               │ Click CTA
               ▼
┌──────────────────────────────┐
│  ONBOARDING MODAL            │
│  - Age input                 │
│  - Generation chip selector  │
│  - "Begin Navigation" button │
└──────────────┬───────────────┘
               │ Submit
               ▼
    ┌──────────────────────┐
    │ PREFERENCE ENGINE    │
    │ - Build profile      │
    │ - Apply theme        │
    │ - Init audio ctx     │
    │ - Save to LS + API   │
    └──────────┬───────────┘
               │
               ▼
┌──────────────────────────────────────────┐
│  MAIN DASHBOARD                          │
│  ┌──────────────────────────────────┐    │
│  │  Navigation Bar (magnetic)       │    │
│  │  [Home] [Explore] [Demo] [About] │    │
│  └──────────────────────────────────┘    │
│                                          │
│  ┌─────────────┐  ┌───────────────────┐  │
│  │  Side Menu  │  │  Content Area     │  │
│  │  (drawer)   │  │  (active section) │  │
│  └─────────────┘  └───────────────────┘  │
│                                          │
│  [Settings] [Heatmap] [Accessibility]    │
└──────────────────────────────────────────┘
               │
    ┌──────────┴──────────┐
    ▼                     ▼
[Returning User]    [Accessibility User]
    │                     │
    │ Load from LS+API     │ prefers-reduced-motion
    ▼                     ▼
[Restore Profile]   [Static Mode, no trails]
```

## 3.2 Navigation Flow

```
MAIN NAVIGATION GRAPH:

Home ──────────────────────────────────┐
  │                                    │
  ├──► Explore ────► Feature Cards     │
  │       │                            │
  │       └──► Individual Feature      │
  │                                    │
  ├──► Demo ──────► Trail Sandbox      │
  │       │                            │
  │       └──► Sound Lab              │
  │                                    │
  ├──► About ─────► Team              │
  │                                    │
  └──► Settings ──► Preferences ───────┘
            │
            └──► Accessibility
```

## 3.3 System Interaction Flow

```
Browser Input Layer
        │
        │ mousemove / click / keydown
        ▼
┌─────────────────────────────────────┐
│          EVENT BUS                  │
│  EventEmitter singleton             │
│  Events: cursor:move, cursor:click, │
│  nav:hover, nav:click, settings:*   │
└────────────┬────────────────────────┘
             │
    ┌────────┼─────────────┐
    ▼        ▼             ▼
┌────────┐ ┌──────────┐ ┌───────────┐
│Particle│ │ Magnet   │ │  Audio    │
│Engine  │ │ Engine   │ │  Engine   │
└────┬───┘ └────┬─────┘ └─────┬─────┘
     │          │              │
     ▼          ▼              ▼
┌─────────────────────────────────────┐
│           CANVAS + DOM LAYER        │
│  - 2D Canvas (particles/heatmap)    │
│  - Three.js (3D depth layer)        │
│  - CSS cursor overlay               │
│  - UI components                    │
└─────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│        STATE MANAGER                │
│  - userProfile (age, gen, prefs)    │
│  - heatmapGrid (40×40)              │
│  - sessionMetrics                   │
└─────────────────────────────────────┘
             │
    ┌────────┴─────────┐
    ▼                  ▼
┌────────────┐   ┌──────────────┐
│localStorage│   │ Backend API  │
│(immediate) │   │(async sync)  │
└────────────┘   └──────────────┘
```

---

# 4. SYSTEM ARCHITECTURE

## 4.1 Frontend Module Architecture

```
src/
├── core/
│   ├── ParticleEngine.js       # Main particle simulation
│   ├── PhysicsEngine.js        # Velocity, decay, lerp math
│   ├── MagnetEngine.js         # Cursor attraction logic
│   ├── HeatmapTracker.js       # Grid tracking & rendering
│   ├── AudioEngine.js          # Web Audio API wrapper
│   ├── ThreeDepthLayer.js      # Three.js 3D trails
│   └── EventBus.js             # Global event emitter
│
├── personalization/
│   ├── ProfileManager.js       # Build and apply user profiles
│   ├── GenerationThemes.js     # Theme configs per generation
│   └── AdaptiveAnimator.js     # Adjust animation params live
│
├── state/
│   ├── store.js                # Central state object
│   ├── persistence.js          # localStorage read/write
│   └── apiSync.js              # Backend sync logic
│
├── ui/
│   ├── components/
│   │   ├── NavBar.js
│   │   ├── SideMenu.js
│   │   ├── OnboardingModal.js
│   │   ├── SettingsPanel.js
│   │   ├── CursorOverlay.js
│   │   └── HeatmapToggle.js
│   ├── pages/
│   │   ├── Home.js
│   │   ├── Explore.js
│   │   ├── Demo.js
│   │   └── About.js
│   └── styles/
│       ├── tokens.css          # CSS custom properties
│       ├── components.css
│       └── animations.css
│
├── utils/
│   ├── math.js                 # lerp, clamp, distance, vectors
│   ├── color.js                # HSL manipulation, blending
│   └── performance.js          # RAF management, FPS counter
│
└── main.js                     # App entry point
```

## 4.2 Backend Structure

```
server/
├── src/
│   ├── index.js                # Express app entry
│   ├── config/
│   │   ├── database.js         # MongoDB connection
│   │   └── environment.js      # env vars with defaults
│   │
│   ├── models/
│   │   ├── User.js             # User schema
│   │   ├── Preferences.js      # Preference schema
│   │   └── Analytics.js        # Analytics schema
│   │
│   ├── routes/
│   │   ├── preferences.js      # /api/preferences routes
│   │   ├── analytics.js        # /api/analytics routes
│   │   └── health.js           # /api/health
│   │
│   ├── controllers/
│   │   ├── preferencesController.js
│   │   └── analyticsController.js
│   │
│   ├── middleware/
│   │   ├── auth.js             # JWT verification
│   │   ├── rateLimit.js        # express-rate-limit config
│   │   ├── validate.js         # Joi request validation
│   │   └── errorHandler.js     # Central error handling
│   │
│   └── services/
│       ├── preferencesService.js
│       └── analyticsService.js
│
├── .env.example
├── package.json
└── Dockerfile
```

## 4.3 Data Flow Diagram

```
Client Browser
     │
     │ 1. App Init
     ▼
[Read localStorage]
     │
     │ 2. If userId exists
     ▼
[GET /api/preferences/:userId] ──► [MongoDB: users + preferences]
     │                                        │
     │ 3. Merge local + remote                │
     ◄────────────────────────────────────────┘
     │
     │ 4. Apply personalization
     ▼
[UI renders with adapted theme]
     │
     │ 5. User interacts (mouse, nav)
     ▼
[ParticleEngine + MagnetEngine + AudioEngine]
     │
     │ 6. Heatmap updates (every 500ms)
     ▼
[localStorage write: heatmap grid]
     │
     │ 7. Background sync (every 2 min)
     ▼
[POST /api/analytics] ──► [MongoDB: analytics collection]
     │
     │ 8. Preference changes (settings panel)
     ▼
[PUT /api/preferences/:userId] ──► [MongoDB update]
     │
     │ 9. Session end
     ▼
[Flush heatmap delta to backend]
```

---

# 5. BACKEND DOCUMENTATION

## 5.1 API Endpoints

### Base URL: `https://api.lumanav.app/api/v1`

---

### Preferences API

#### `POST /preferences`
Create or upsert user preferences.

**Request Body:**
```json
{
  "userId": "string (UUID, generated client-side)",
  "age": 22,
  "generation": "gen_z",
  "preferences": {
    "colorTheme": "adaptive",
    "particleCount": "medium",
    "animationSpeed": 1.0,
    "soundEnabled": true,
    "soundVolume": 0.7,
    "soundProfile": "moderate",
    "motionReduced": false,
    "highContrast": false,
    "cursorSize": "medium",
    "magnetStrength": 1.0,
    "trailIntensity": 0.8
  }
}
```

**Response 201:**
```json
{
  "success": true,
  "data": {
    "userId": "abc-123",
    "createdAt": "2025-01-15T10:00:00Z",
    "preferences": { "...same as input..." }
  }
}
```

---

#### `GET /preferences/:userId`
Fetch preferences for a user.

**Response 200:**
```json
{
  "success": true,
  "data": {
    "userId": "abc-123",
    "age": 22,
    "generation": "gen_z",
    "preferences": { "..." },
    "updatedAt": "2025-01-15T10:05:00Z"
  }
}
```

**Response 404:**
```json
{
  "success": false,
  "error": "USER_NOT_FOUND",
  "message": "No preferences found for this userId"
}
```

---

#### `PUT /preferences/:userId`
Update specific preference fields.

**Request Body (partial update supported):**
```json
{
  "preferences": {
    "motionReduced": true,
    "soundEnabled": false
  }
}
```

**Response 200:**
```json
{
  "success": true,
  "data": { "...updated full preferences..." }
}
```

---

### Analytics API

#### `POST /analytics/session`
Record a session's interaction data.

**Request Body:**
```json
{
  "userId": "abc-123",
  "sessionId": "sess-456",
  "sessionDuration": 342,
  "heatmapDelta": {
    "version": 2,
    "grid": "base64-encoded-40x40-uint8-array"
  },
  "interactions": {
    "totalCursorMoves": 2847,
    "navHovers": 12,
    "navClicks": 4,
    "settingsOpened": 1,
    "featuresUsed": ["trail", "magnetic", "sound"],
    "mostVisitedSection": "explore"
  },
  "performance": {
    "averageFps": 58.4,
    "droppedFrames": 3,
    "peakParticleCount": 312
  }
}
```

**Response 201:**
```json
{
  "success": true,
  "data": {
    "analyticsId": "an-789",
    "processed": true
  }
}
```

---

#### `GET /analytics/heatmap/:userId`
Fetch aggregated heatmap for user.

**Response 200:**
```json
{
  "success": true,
  "data": {
    "userId": "abc-123",
    "heatmapGrid": "base64-encoded-40x40-uint8-array",
    "totalSessions": 18,
    "lastUpdated": "2025-01-15T10:00:00Z"
  }
}
```

---

#### `GET /analytics/summary/:userId`
Fetch user analytics summary.

**Response 200:**
```json
{
  "success": true,
  "data": {
    "userId": "abc-123",
    "totalSessions": 18,
    "totalInteractionTime": 6120,
    "topFeatures": ["trail", "magnetic"],
    "generationComparison": {
      "userAvgFps": 58.4,
      "cohortAvgFps": 57.1
    }
  }
}
```

---

### Health API

#### `GET /health`
**Response 200:**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "database": "connected",
  "uptime": 86400
}
```

---

## 5.2 Database Schema (MongoDB)

### Collection: `users`
```javascript
{
  _id: ObjectId,
  userId: String,           // UUID from client
  age: Number,              // 8-80
  generation: String,       // 'gen_alpha' | 'gen_z' | 'millennial' | 'boomer'
  createdAt: Date,
  lastSeenAt: Date,
  sessionCount: Number,
  ipHash: String            // SHA-256 hash of IP (privacy-safe)
}

Indexes:
  - userId: unique
  - createdAt: -1
  - generation: 1
```

### Collection: `preferences`
```javascript
{
  _id: ObjectId,
  userId: String,           // FK → users.userId
  colorTheme: String,       // 'adaptive' | 'electric_blue' | 'mint' | 'violet'
  particleCount: String,    // 'low' | 'medium' | 'high' | 'ultra'
  animationSpeed: Number,   // 0.5 - 2.0
  soundEnabled: Boolean,
  soundVolume: Number,      // 0.0 - 1.0
  soundProfile: String,     // 'minimal' | 'moderate' | 'full'
  motionReduced: Boolean,
  highContrast: Boolean,
  cursorSize: String,       // 'small' | 'medium' | 'large'
  magnetStrength: Number,   // 0.0 - 2.0
  trailIntensity: Number,   // 0.0 - 1.0
  updatedAt: Date,
  version: Number           // for conflict resolution
}

Indexes:
  - userId: unique
  - updatedAt: -1
```

### Collection: `analytics`
```javascript
{
  _id: ObjectId,
  userId: String,
  sessionId: String,
  sessionDuration: Number,  // seconds
  heatmapDelta: {
    version: Number,
    grid: Buffer             // 40×40 = 1600 bytes
  },
  interactions: {
    totalCursorMoves: Number,
    navHovers: Number,
    navClicks: Number,
    settingsOpened: Number,
    featuresUsed: [String],
    mostVisitedSection: String
  },
  performance: {
    averageFps: Number,
    droppedFrames: Number,
    peakParticleCount: Number
  },
  recordedAt: Date
}

Indexes:
  - userId: 1, recordedAt: -1 (compound)
  - recordedAt: -1
  - sessionId: unique
```

---

## 5.3 Authentication (Basic JWT)

```
Flow:
1. Client generates UUID (v4) on first visit → stored in localStorage as 'lumanav_uid'
2. On POST /preferences, server creates user record + issues JWT
3. JWT payload: { userId, generation, iat, exp: 30 days }
4. Token stored in localStorage as 'lumanav_token'
5. All subsequent API calls include: Authorization: Bearer <token>
6. Middleware verifies JWT signature, rejects expired tokens
7. On 401 response: client re-authenticates via POST /auth/refresh
   with userId claim

Note: No password required — pseudonymous userId model.
This is appropriate for analytics/preference data with no PII.

Rate Limits:
  - POST /analytics: 10 req/min per userId
  - GET/PUT /preferences: 60 req/min per userId
  - Global: 200 req/min per IP
```

---

# 6. IMPLEMENTATION PLAN

## 6.1 Development Phases

### Phase 1: Foundation (Week 1–2)
**Goal**: Working cursor + particle system

1. Set up Vite + Vanilla JS project structure
2. Create `EventBus.js` singleton
3. Implement `ParticleEngine.js`:
   - Canvas setup, resize handler
   - Particle class (pos, vel, opacity, color, size, lifetime)
   - RAF loop with delta time
   - mousemove binding
4. Implement `PhysicsEngine.js`:
   - lerp, easing functions
   - velocity decay (exponential)
   - predictive position
5. Implement `CursorOverlay.js`:
   - Custom cursor div (outer ring + inner dot)
   - Smooth position interpolation
   - Hide default OS cursor via CSS
6. Basic HTML shell with canvas, navbar placeholder
7. Test: 60fps verified on Chrome, Firefox, Safari

### Phase 2: Navigation & UI (Week 3–4)
**Goal**: Full navigation system with magnetic behavior

1. Build `NavBar.js` component
2. Build `SideMenu.js` with animation
3. Implement `MagnetEngine.js`:
   - Register magnetic elements
   - Distance calculation per frame
   - Cursor displacement interpolation
4. Build `OnboardingModal.js`
5. Build `SettingsPanel.js`
6. Routing (hash-based, no dependencies)
7. Pages: Home, Explore, Demo, About
8. Test: Magnetic behavior smooth across all nav elements

### Phase 3: Personalization (Week 5)
**Goal**: Age-based theme adaptation

1. Build `GenerationThemes.js` — 4 theme configs
2. Build `ProfileManager.js`:
   - Age → generation mapping
   - Theme application (CSS vars update, particle params)
3. Build `AdaptiveAnimator.js`:
   - Live param updates without page reload
4. Wire OnboardingModal to ProfileManager
5. Settings panel preference updates → live reflection
6. Test: All 4 generation profiles render correctly

### Phase 4: Audio (Week 6)
**Goal**: Spatial Web Audio system

1. Build `AudioEngine.js`:
   - AudioContext singleton (user-gesture initialized)
   - Procedural tone generation (OscillatorNode + GainNode)
   - Sound event queue (prevents overlap)
   - Generation-specific pitch modifiers
2. Events: hover, click, nav_open, nav_close, ambient
3. Volume envelope (ADSR)
4. Connect to EventBus
5. Test: All sounds fire correctly, no AudioContext issues

### Phase 5: Memory & Heatmap (Week 7)
**Goal**: Persistent heatmap with backend sync

1. Build `HeatmapTracker.js`:
   - 40×40 grid initialization
   - Cell increment on dwell
   - Heat decay per session
   - Canvas rendering
2. Build `persistence.js`:
   - Read/write localStorage
   - Serialization (Uint8Array → base64)
3. Build `apiSync.js`:
   - Throttled sync (2 min intervals)
   - Delta calculation (only changed cells)
   - Retry logic (3 attempts, exponential backoff)
4. Test: Heatmap survives page reload, visible on second session

### Phase 6: 3D Depth (Week 8)
**Goal**: Three.js parallax trail layer

1. Build `ThreeDepthLayer.js`:
   - Scene, orthographic camera, renderer
   - Particle objects in 3D space
   - Camera tilt based on cursor position
   - Sync with 2D particle system (shared data)
2. Compositor: blend Three.js canvas with 2D canvas
3. Test: Depth effect visible, no performance regression

### Phase 7: Backend (Week 9–10)
**Goal**: Node.js + MongoDB backend

1. Express app setup, middleware stack
2. MongoDB connection via Mongoose
3. Models: User, Preferences, Analytics
4. Controllers + Services for preferences
5. Controllers + Services for analytics
6. JWT auth middleware
7. Rate limiting
8. Unit tests (Jest): 80% coverage
9. Deploy to staging (Railway / Fly.io)
10. Test: Full API integration from frontend

### Phase 8: Accessibility & Polish (Week 11)
**Goal**: WCAG 2.1 AA compliance, final polish

1. `prefers-reduced-motion` media query → auto reduce motion
2. Reduce Motion toggle in settings
3. Keyboard navigation (Tab order, focus rings)
4. Screen reader aria-labels on all interactive elements
5. High contrast mode
6. WCAG audit with axe-core
7. Performance audit (Lighthouse)
8. Cross-browser testing

### Phase 9: Launch Prep (Week 12)
1. Production build optimization
2. CDN setup (Cloudflare)
3. Error monitoring (Sentry)
4. Analytics dashboard (internal)
5. Documentation finalization
6. Soft launch + monitoring

---

## 6.2 Folder Structure (Complete)

```
lumanav/
├── client/
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── src/
│       ├── main.js
│       ├── core/
│       │   ├── ParticleEngine.js
│       │   ├── PhysicsEngine.js
│       │   ├── MagnetEngine.js
│       │   ├── HeatmapTracker.js
│       │   ├── AudioEngine.js
│       │   ├── ThreeDepthLayer.js
│       │   └── EventBus.js
│       ├── personalization/
│       │   ├── ProfileManager.js
│       │   ├── GenerationThemes.js
│       │   └── AdaptiveAnimator.js
│       ├── state/
│       │   ├── store.js
│       │   ├── persistence.js
│       │   └── apiSync.js
│       ├── ui/
│       │   ├── components/
│       │   │   ├── NavBar.js
│       │   │   ├── SideMenu.js
│       │   │   ├── OnboardingModal.js
│       │   │   ├── SettingsPanel.js
│       │   │   ├── CursorOverlay.js
│       │   │   └── HeatmapToggle.js
│       │   ├── pages/
│       │   │   ├── Home.js
│       │   │   ├── Explore.js
│       │   │   ├── Demo.js
│       │   │   └── About.js
│       │   └── styles/
│       │       ├── tokens.css
│       │       ├── components.css
│       │       └── animations.css
│       └── utils/
│           ├── math.js
│           ├── color.js
│           └── performance.js
│
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── Dockerfile
│   └── src/
│       ├── index.js
│       ├── config/
│       │   ├── database.js
│       │   └── environment.js
│       ├── models/
│       │   ├── User.js
│       │   ├── Preferences.js
│       │   └── Analytics.js
│       ├── routes/
│       │   ├── preferences.js
│       │   ├── analytics.js
│       │   └── health.js
│       ├── controllers/
│       │   ├── preferencesController.js
│       │   └── analyticsController.js
│       ├── middleware/
│       │   ├── auth.js
│       │   ├── rateLimit.js
│       │   ├── validate.js
│       │   └── errorHandler.js
│       └── services/
│           ├── preferencesService.js
│           └── analyticsService.js
│
├── docs/
│   ├── PRD.md
│   ├── API.md
│   ├── ARCHITECTURE.md
│   └── DESIGN_SYSTEM.md
│
├── tests/
│   ├── client/
│   │   ├── ParticleEngine.test.js
│   │   ├── PhysicsEngine.test.js
│   │   └── ProfileManager.test.js
│   └── server/
│       ├── preferences.test.js
│       └── analytics.test.js
│
├── docker-compose.yml
└── README.md
```

---

## 6.3 Component Breakdown

### `ParticleEngine.js` — Core responsibilities:
- `init(canvas)`: Bind canvas, setup context, start RAF
- `spawnParticle(x, y, vx, vy, config)`: Create particle with config
- `update(deltaTime)`: Advance all particle states
- `render()`: Draw all active particles to canvas
- `burst(x, y, count, spread)`: Radial burst effect
- `setProfile(profile)`: Update particle visual config
- `destroy()`: Cleanup RAF, remove listeners

### `MagnetEngine.js` — Core responsibilities:
- `register(element, config)`: Add element to magnetic field
- `unregister(element)`: Remove element
- `computeForce(cursorX, cursorY)`: Calculate net attraction force
- `applyDisplacement(dx, dy)`: Move cursor overlay
- `tick()`: Called each RAF frame

### `AudioEngine.js` — Core responsibilities:
- `init()`: Create AudioContext on first user gesture
- `play(event, config)`: Play a sound event
- `generateTone(freq, type, envelope)`: Create oscillator sound
- `setProfile(profile)`: Update sound config from generation
- `setVolume(vol)`: Master volume
- `mute() / unmute()`: Toggle
- `destroy()`: Close AudioContext

### `HeatmapTracker.js` — Core responsibilities:
- `init(width, height, resolution)`: Create grid
- `recordPosition(x, y)`: Increment cell
- `decay()`: Apply heat decay
- `render(ctx)`: Draw to canvas
- `serialize()`: → Uint8Array
- `deserialize(buffer)`: ← Uint8Array
- `merge(remoteGrid)`: Merge server grid with local

---

# 7. PERFORMANCE STRATEGY

## 7.1 Rendering Optimizations

### Canvas Performance
```
1. OFFSCREEN CANVAS (Web Worker):
   - Move particle calculation to OffscreenCanvas in Worker
   - Main thread only composites final frame
   - Reduces main thread block by ~40%

2. OBJECT POOLING:
   - Pre-allocate 500 Particle objects on init
   - Reuse dead particles (set alive=false, reset props)
   - Eliminates GC pressure from frequent object creation/deletion

3. DIRTY RECT RENDERING:
   - Only clear canvas regions where particles existed last frame
   - Use clearRect on bounding boxes instead of full canvas clear
   - ~30% speedup for sparse particle scenes

4. TYPED ARRAYS FOR PARTICLE DATA:
   - Store all particle properties in Float32Arrays
   - x[], y[], vx[], vy[], opacity[], size[], r[], g[], b[]
   - CPU cache-friendly, enables SIMD-like batch processing

5. CANVAS COMPOSITING:
   - Use ctx.globalCompositeOperation = 'screen' for glow
   - Batch all particles of same color in single path
   - Sort particles by color to minimize ctx.fillStyle changes
```

### Three.js Optimizations
```
1. INSTANCE MESH:
   - Use InstancedMesh for 3D particles (single draw call)
   - Update instanceMatrix per frame (Float32Array)

2. FRUSTUM CULLING:
   - Enable by default, all off-screen objects skipped

3. SHARED GEOMETRY:
   - All particles share single PlaneGeometry(1,1)
   - Only transform matrix differs per instance

4. MINIMAL SCENE:
   - No lights (unlit ShaderMaterial)
   - No shadows
   - No post-processing (handled by CSS filter)
```

### CSS Optimizations
```
1. WILL-CHANGE:
   - Apply to cursor overlay: will-change: transform
   - Apply to nav items: will-change: transform, opacity
   - Promotes elements to GPU composite layers

2. TRANSFORM ONLY:
   - All animations use transform/opacity (compositor thread)
   - Never animate width, height, top, left (layout thrashing)

3. CONTAIN:
   - Add contain: layout style paint to canvas wrapper
   - Prevents repaint bubbling to parent elements

4. CSS VARIABLES UPDATE:
   - Batch theme updates via single root.style.setProperty call
   - Use CSS @property for animatable custom properties
```

## 7.2 JavaScript Optimizations

```
1. RAF MANAGEMENT:
   - Single global RAF loop (not one per component)
   - Components subscribe to RAF via EventBus
   - Cancel RAF on page hide (visibilitychange)

2. EVENT THROTTLING:
   - mousemove: process max 60 events/sec (not raw 200+/sec)
   - Use timestamp check: if (now - lastMove < 16) return
   - Heatmap update: debounce 500ms

3. WEB WORKER OFFLOADING:
   - Heatmap serialization/deserialization in worker
   - Physics calculations for >200 particles in worker
   - Three.js matrix calculations in worker

4. LAZY LOADING:
   - Three.js loaded only when page scrolls to 3D section
   - AudioContext created only on first user gesture
   - Settings panel JS loaded on first open
```

## 7.3 Network Optimizations

```
1. ANALYTICS BATCHING:
   - Never send individual interaction events
   - Batch all events in 2-minute windows
   - Compress heatmap grid (RLE encoding, ~60% smaller)

2. PREFERENCE CACHING:
   - Preferences cached in localStorage with TTL (24h)
   - Only fetch from backend if cache is stale or missing

3. OPTIMISTIC UPDATES:
   - Settings changes applied immediately to localStorage
   - Background PUT to backend
   - On backend error: show toast, revert if critical

4. REQUEST DEDUPLICATION:
   - If identical GET /preferences in flight, queue subsequent callers
   - Return same promise (no duplicate requests)
```

## 7.4 Target Performance Benchmarks

| Metric | Target | Measurement |
|--------|--------|-------------|
| Particle FPS | 60fps | Chrome DevTools RAF profiler |
| JS Bundle Size | < 120KB gzipped | Vite bundle analyzer |
| First Contentful Paint | < 1.2s | Lighthouse |
| Time to Interactive | < 2.5s | Lighthouse |
| API p50 latency | < 50ms | Server logs |
| API p95 latency | < 200ms | Server logs |
| Heatmap sync payload | < 5KB | Network tab |
| Peak memory (renderer) | < 80MB | Chrome Memory tab |

---

# 8. FUTURE ENHANCEMENTS

## 8.1 Near-Term (v1.1 – v1.3)

### Multi-User Presence
- WebSocket-based cursor sharing (like Figma)
- See other users' trails in real-time
- Color-coded per user
- Privacy mode toggle

### AI Trail Prediction
- Train a small ONNX model on heatmap + velocity data
- Predict where user will navigate next
- Gently illuminate predicted path 200ms ahead
- Run entirely in-browser via ONNX Runtime Web

### Voice Navigation
- Web Speech API integration
- Say "Go to Explore" to trigger navigation
- Sound wave visualization during speech
- Transcription confidence indicator

### Touch / Mobile Support
- Touch trail with multi-finger support (up to 5 trails simultaneously)
- Pinch-to-zoom affects particle size
- Haptic feedback (vibration API) on nav interactions
- Gesture recognition (swipe = directional trail burst)

## 8.2 Mid-Term (v2.0)

### Plugin Architecture
- Define TrailPlugin interface
- Community plugins: rain trail, constellation trail, ink trail
- Plugin marketplace (iframe sandbox for security)
- Hot-load plugins without page refresh

### Game Engine Integration
- Export LumaNav as a Unity WebGL asset
- Unreal Engine 5 web port integration
- Phaser.js plugin for HTML5 games

### LLM Personalization
- "How old are you? What games do you play?"
- LLM generates a unique theme profile from natural language
- Dynamic CSS variable generation from theme prompt
- Saves as named profile ("My Cyberpunk Look")

### AR/VR Support
- WebXR API integration
- Trail rendered in 3D space via WebXR
- Hand tracking → spatial trail
- VR controllers trigger audio events spatially

## 8.3 Long-Term (v3.0+)

### Cross-Device Sync
- Real-time heatmap sync via WebSocket
- Open session on phone → desktop continues
- Preference sync across browsers via cloud account

### Machine Learning Heatmap Analysis
- Identify "confusion zones" (high hover, low click)
- Suggest UI improvements based on aggregate heatmap
- A/B testing framework for nav layout optimization

### Marketplace / White-Label
- LumaNav as a paid embed for game studios
- Customizable under their brand
- Revenue model: per-seat or per-MAU licensing

### Biometric Adaptation
- Webcam eye-tracking (WebGazeAPI or tfjs-face-landmarks)
- Trail follows gaze, not cursor
- Stress detection from typing rhythm → reduce intensity automatically

---

*End of LumaNav Product Documentation*
*Version 1.0.0 — Production Release*

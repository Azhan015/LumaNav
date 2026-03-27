You are a senior full-stack engineer and UI/UX architect completing the LumaNav 
– Intelligent Gaming UI Navigation System. The foundation already exists across 
three files: a complete PRD/Architecture document, a frontend HTML app 
(lumanav_app.html), and a backend server (lumanav_server.js). Your task is to 
implement ALL missing features to bring the application to full production 
quality. Do not rewrite what already works — extend and complete what is missing.

═══════════════════════════════════════════════════════════════════
DESIGN RULE (MUST NOT CHANGE):
Deep navy background (#070D1A), electric blue (#3D9EFF), mint green (#4DFFD2), 
soft violet (#9B8FFF), warm white (#E8F0FF). Refined, professional, minimal. 
NOT cyberpunk, NOT heavy neon. All existing color tokens must be preserved.
═══════════════════════════════════════════════════════════════════

════════════════════════════════════════════════
TASK 1 — FIX CRITICAL BUGS IN lumanav_app.html
════════════════════════════════════════════════

1.1 Fix the broken heatmap radial gradient:
    The current code: primary.replace('#', 'rgba(') produces invalid CSS.
    Replace with a proper hex-to-rgba converter utility function:
      function hexToRgba(hex, alpha) {
        const r = parseInt(hex.slice(1,3),16);
        const g = parseInt(hex.slice(3,5),16);
        const b = parseInt(hex.slice(5,7),16);
        return `rgba(${r},${g},${b},${alpha})`;
      }
    Use this in HeatmapTracker.render() for all gradient color stops.

1.2 Fix the $inc bug inside the POST /api/preferences handler in server.js:
    Remove `clean.$inc = { version: 1 }` from inside the $set object.
    Instead pass the update as:
      Preferences.findOneAndUpdate(
        { userId: req.userId },
        { $set: clean, $inc: { version: 1 } },
        { new: true, upsert: true }
      )
    The same fix applies to the PUT route.

════════════════════════════════════════════════
TASK 2 — THREE.JS 3D DEPTH TRAIL LAYER
════════════════════════════════════════════════

Add a complete ThreeDepthLayer module to lumanav_app.html. Requirements:

2.1 Load Three.js r128 from CDN before the closing </body> tag:
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>

2.2 Add a third canvas element to the HTML, positioned between 
    heatmap-canvas and particle-canvas:
    <canvas id="depth-canvas" style="position:fixed;inset:0;
    pointer-events:none;z-index:1;mix-blend-mode:screen;opacity:0.4;"></canvas>

2.3 Implement the ThreeDepthLayer IIFE module with these components:
    - WebGLRenderer attached to #depth-canvas, alpha:true, antialias:false,
      preserveDrawingBuffer:false
    - OrthographicCamera, frustum matching window size, z from -100 to 100
    - InstancedMesh of SphereGeometry(1,4,4) with MeshBasicMaterial 
      (transparent:true, blending:THREE.AdditiveBlending)
    - MAX_DEPTH_PARTICLES = 200 instances
    - Each instance: x/y mirrors 2D particle position, z varies ±40 
      based on speed (fast cursor = z farther from 0)
    - Camera subtle tilt: camera.rotation.x = (cursorY/height - 0.5) * 0.06,
      camera.rotation.y = (cursorX/width - 0.5) * 0.06 (lerped at 0.04)
    - Depth of field simulation: opacity falls off with abs(z), 
      max opacity 0.6 at z=0, fades to 0.1 at z=±40
    - Color: use trail-primary CSS variable, parsed via getComputedStyle
    - init(canvas): setup scene, camera, renderer, start RAF integration
    - tick(particles2D): receives shallow copy of 2D particle positions 
      to mirror in 3D space
    - resize(): update camera frustum and renderer size
    - setEnabled(bool): toggle renderer visibility
    - Integrate tick() call at the END of ParticleEngine's loop() function
    - If State.prefs.motionReduced is true, skip all rendering
    - Handle WebGL context loss gracefully with canvas.addEventListener
      ('webglcontextlost', ...)

════════════════════════════════════════════════
TASK 3 — FRONTEND → BACKEND API INTEGRATION
════════════════════════════════════════════════

Add a complete ApiSync module to lumanav_app.html. Requirements:

3.1 Constants:
    const API_BASE = 'http://localhost:3001/api';
    Store token in localStorage as 'lumanav_token'.
    Store userId in localStorage as 'lumanav_uid' (already done via State.user.userId).

3.2 Implement ApiSync IIFE with:

    async function authInit():
      - POST to ${API_BASE}/auth/init with { userId, age, generation }
      - On success: save token to localStorage('lumanav_token')
      - On network error: fail silently, log to console, app works offline
      - Returns { success, token }

    async function fetchPreferences():
      - GET ${API_BASE}/preferences/${userId} with Authorization header
      - On 200: merge remote prefs into State.prefs (remote wins for non-default values)
      - On 401: call authInit() to refresh token, retry once
      - On 404 or error: return null silently

    async function savePreferences():
      - PUT ${API_BASE}/preferences/${userId} with Authorization header
      - Body: { preferences: State.prefs }
      - Debounce: only send if > 2 seconds since last call
      - On 401: refresh token and retry once
      - On error: fail silently

    async function syncHeatmap():
      - POST ${API_BASE}/analytics/session with Authorization header
      - Body: { 
          sessionId: State.session.id, 
          sessionDuration: (Date.now() - State.session.startTime) / 1000,
          heatmapDelta: { version: 2, grid: btoa(String.fromCharCode(...HeatmapTracker.serialize())) },
          interactions: State.session.interactions,
          performance: { averageFps: State.metrics.fps, droppedFrames: 0, 
                         peakParticleCount: State.metrics.peakParticles }
        }
      - Schedule: setInterval(syncHeatmap, 120_000) — every 2 minutes
      - Also call on window 'beforeunload' event (synchronous flush not needed, 
        use sendBeacon if available)
      - On error: fail silently

    init():
      - Called from main init() after State.load()
      - If token exists in localStorage: call fetchPreferences() to merge remote data
      - If no token: call authInit() then fetchPreferences()
      - Start the 2-minute sync interval

3.3 Add session tracking to State:
    State.session = {
      id: 'sess-' + Math.random().toString(36).substr(2,9) + '-' + Date.now().toString(36),
      startTime: Date.now(),
      interactions: {
        totalCursorMoves: 0,
        navHovers: 0,
        navClicks: 0,
        settingsOpened: 0,
        featuresUsed: [],
        mostVisitedSection: 'home'
      }
    }
    State.metrics.peakParticles = 0;

    Increment counters:
    - totalCursorMoves: on every mousemove event (throttled, not raw)
    - navHovers: in Router.init() on mouseenter of nav items
    - navClicks: in Router.navigate() 
    - settingsOpened: in SettingsUI.init() when panel opens
    - featuresUsed: push to array on section navigate (deduplicated)
    - mostVisitedSection: track with a frequency map, update on navigate
    - peakParticles: update in RAF loop: 
      State.metrics.peakParticles = Math.max(State.metrics.peakParticles, particles.length)

3.4 Wire ApiSync.savePreferences() into State.save():
    At the end of State.save(), call ApiSync.savePreferences() 
    (it is debounced so calling frequently is fine).

3.5 Add sendBeacon fallback for final session flush:
    window.addEventListener('beforeunload', () => {
      // Use navigator.sendBeacon if available, otherwise fire-and-forget fetch
      const payload = JSON.stringify({ ... session data ... });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(`${API_BASE}/analytics/session`, 
          new Blob([payload], { type: 'application/json' }));
      }
    });

════════════════════════════════════════════════
TASK 4 — COMPLETE THE SETTINGS PANEL
════════════════════════════════════════════════

Add the following 5 missing settings controls to the settings panel HTML 
and wire them up in SettingsUI.init():

4.1 Color Theme override — in the Visual section, add a select:
    <div class="setting-row">
      <span class="setting-label">Color Theme</span>
      <select id="select-theme" class="settings-select">
        <option value="adaptive">Adaptive</option>
        <option value="electric_blue">Electric Blue</option>
        <option value="mint">Mint</option>
        <option value="violet">Violet</option>
      </select>
    </div>
    
    CSS for .settings-select: height 28px, background var(--bg-surface-3), 
    border 1px solid var(--border-subtle), color var(--cool-gray), 
    border-radius 6px, font-size 12px, font-family var(--font-mono), 
    outline none, cursor none, padding 0 8px.
    
    Wiring: on change, if value !== 'adaptive', override CSS vars:
    - electric_blue: --trail-primary=#3D9EFF, --trail-secondary=#2A7FE8
    - mint: --trail-primary=#4DFFD2, --trail-secondary=#3DCCAA
    - violet: --trail-primary=#9B8FFF, --trail-secondary=#7B6FDF
    If 'adaptive': re-apply ProfileManager.apply(State.user.generation).
    Save to State.prefs.colorTheme and State.save().

4.2 Particle Count presets — in Motion section, add a 4-option segment:
    <div class="setting-row">
      <span class="setting-label">Particle Count</span>
      <div class="seg-ctrl" id="seg-particles">
        <button data-val="low">Lo</button>
        <button data-val="medium" class="active">Md</button>
        <button data-val="high">Hi</button>
        <button data-val="ultra">4K</button>
      </div>
    </div>
    
    Multipliers: low=0.4, medium=1.0, high=1.6, ultra=2.2
    Apply to ParticleEngine.config.baseCount.
    
    CSS for .seg-ctrl: display flex, gap 2px.
    .seg-ctrl button: height 24px, padding 0 8px, border-radius 4px, 
    border 1px solid var(--border-subtle), background transparent, 
    color var(--muted-blue), font-size 10px, font-family var(--font-mono), cursor none.
    .seg-ctrl button.active: background rgba(61,158,255,0.15), 
    border-color var(--electric-blue), color var(--electric-blue).

4.3 Sound Profile select — in Sound section, after volume:
    <div class="setting-row">
      <span class="setting-label">Sound Profile</span>
      <select id="select-sound-profile" class="settings-select">
        <option value="minimal">Minimal</option>
        <option value="moderate">Moderate</option>
        <option value="full">Full</option>
      </select>
    </div>
    
    minimal: reduce all sound gains by 60%
    moderate: default gains
    full: increase gains by 40%, add slight reverb (convolver node if available)
    Save to State.prefs.soundProfile.

4.4 Cursor Size — in Visual section:
    <div class="setting-row">
      <span class="setting-label">Cursor Size</span>
      <div class="seg-ctrl" id="seg-cursor">
        <button data-val="small">S</button>
        <button data-val="medium" class="active">M</button>
        <button data-val="large">L</button>
      </div>
    </div>
    
    small: #cursor-outer 20px, #cursor-inner 3px
    medium: 28px / 5px (default)
    large: 38px / 8px
    Apply via CSS variable: --cursor-outer-size and --cursor-inner-size.
    Update the cursor CSS to use these variables.

4.5 Keyboard Navigation mode — in Accessibility section (new section):
    <div class="settings-section">
      <div class="settings-section-title">Accessibility</div>
      <div class="setting-row">
        <span class="setting-label">Keyboard Nav Mode</span>
        <label class="toggle">
          <input type="checkbox" id="toggle-keyboard-nav">
          <span class="toggle-track"></span>
        </label>
      </div>
    </div>
    
    When enabled: show standard OS cursor (body { cursor: auto !important }),
    hide custom cursor elements, add visible focus rings to all nav items 
    (outline: 2px solid var(--electric-blue), outline-offset: 3px),
    ensure all .magnetic elements are Tab-focusable (tabindex="0" if not buttons/links).

════════════════════════════════════════════════
TASK 5 — GENERATION-BASED SPACING ADAPTATION
════════════════════════════════════════════════

In ProfileManager.apply(), after applying color vars, also set spacing:
  const spacingScale = { gen_alpha: 0.85, gen_z: 1.0, millennial: 1.1, boomer: 1.2 };
  const scale = spacingScale[generation] || 1.0;
  root.style.setProperty('--space-4', (16 * scale) + 'px');
  root.style.setProperty('--space-6', (24 * scale) + 'px');
  root.style.setProperty('--space-8', (32 * scale) + 'px');
  root.style.setProperty('--space-12', (48 * scale) + 'px');
  // Also adapt nav item font size
  root.style.setProperty('--nav-font-size', (14 * (0.9 + scale * 0.1)) + 'px');
  // And particle base size
  const sizeScale = { gen_alpha: 3.0, gen_z: 3.5, millennial: 4.0, boomer: 4.5 };
  ParticleEngine.config.particleSize = sizeScale[generation] || 3.5;

════════════════════════════════════════════════
TASK 6 — SIDE DRAWER MENU
════════════════════════════════════════════════

Add a collapsible side drawer to lumanav_app.html per the architecture spec:

6.1 HTML structure (insert inside #app, after #navbar):
    <div id="side-menu-backdrop" style="..."></div>
    <nav id="side-menu" role="navigation" aria-label="Main navigation">
      <div class="side-menu-header">
        <span class="side-menu-title">Navigation</span>
        <button id="side-menu-close" aria-label="Close menu">✕</button>
      </div>
      <ul class="side-menu-items">
        <li><a data-nav="home" class="side-menu-item magnetic">
          <span class="side-item-icon">⌂</span>
          <span class="side-item-label">Home</span>
        </a></li>
        <li><a data-nav="explore" class="side-menu-item magnetic">
          <span class="side-item-icon">✦</span>
          <span class="side-item-label">Explore</span>
        </a></li>
        <li><a data-nav="demo" class="side-menu-item magnetic">
          <span class="side-item-icon">◎</span>
          <span class="side-item-label">Demo</span>
        </a></li>
        <li><a data-nav="about" class="side-menu-item magnetic">
          <span class="side-item-icon">○</span>
          <span class="side-item-label">About</span>
        </a></li>
      </ul>
      <div class="side-menu-footer" id="side-menu-footer"></div>
    </nav>
    
    Add a hamburger button to the navbar (mobile/toggle):
    <button class="nav-icon-btn magnetic" id="side-menu-btn" aria-label="Open menu">☰</button>

6.2 CSS:
    #side-menu-backdrop: position fixed, inset 0, background rgba(7,13,26,0.6),
    backdrop-filter blur(4px), z-index 300, opacity 0, pointer-events none,
    transition opacity 300ms ease.
    
    #side-menu: position fixed, top 0, left 0, width 280px, height 100vh,
    background var(--bg-surface-1), border-right 1px solid var(--border-subtle),
    z-index 301, transform translateX(-100%), 
    transition transform 320ms cubic-bezier(0.32,0,0.17,1),
    display flex, flex-direction column, padding var(--space-6) 0.
    
    .side-menu-item: display flex, align-items center, gap var(--space-4),
    padding var(--space-3) var(--space-5), height 48px, color var(--cool-gray),
    font-size 15px, font-weight 500, text-decoration none, cursor none,
    transition all 150ms ease, border-left 3px solid transparent.
    
    .side-menu-item:hover: background rgba(255,255,255,0.03), color var(--warm-white),
    transform translateX(2px).
    
    .side-menu-item.active: border-left-color var(--electric-blue),
    background rgba(61,158,255,0.08), color var(--electric-blue).
    
    Open state: #side-menu { transform: translateX(0) }
    #side-menu-backdrop { opacity: 1, pointer-events: all }

6.3 JavaScript — SideMenu module:
    - open(): add class 'open' to side-menu and backdrop
    - close(): remove class
    - #side-menu-btn click → open()
    - #side-menu-close click → close()
    - backdrop click → close()
    - Escape key → close()
    - data-nav clicks inside side-menu → Router.navigate(), close()
    - Update .side-menu-item.active on navigation changes
    - Footer: populate with user gen badge + age
    - Call MagnetEngine.registerAll() after open()

6.4 Footer of side menu:
    <div class="side-menu-footer">
      <div style="padding: 16px 20px; border-top: 1px solid var(--border-subtle)">
        <div style="font-size:11px;font-family:var(--font-mono);color:var(--muted-blue)">
          Active Profile
        </div>
        <div id="side-footer-gen" style="font-size:14px;font-weight:600;
             color:var(--electric-blue);margin-top:4px;">Gen Z</div>
        <div id="side-footer-uid" style="font-size:10px;color:var(--muted-blue);
             font-family:var(--font-mono);margin-top:2px;"></div>
      </div>
    </div>
    Update side-footer-gen and side-footer-uid from State after onboarding.

════════════════════════════════════════════════
TASK 7 — DEMO PAGE SANDBOX
════════════════════════════════════════════════

Replace the current placeholder demo sandbox with a real isolated canvas:

7.1 Add a second particle canvas inside #demo-sandbox:
    Remove the label text. Add:
    <canvas id="demo-canvas" style="position:absolute;inset:0;
    width:100%;height:100%;border-radius:9px;"></canvas>
    <div class="demo-sandbox-label" style="pointer-events:none;z-index:2">
      Move cursor here ↑
    </div>

7.2 Create a DemoParticleEngine that is a lightweight clone of ParticleEngine 
    but scoped only to the #demo-sandbox bounding rect:
    - Listens to mousemove and calculates position RELATIVE to sandbox rect
    - Uses context 'screen' blending 
    - Spawns particles only when cursor is within the sandbox bounds
    - Has its own RAF loop independent of the main particle engine
    - Respects State.prefs (motionReduced, trailIntensity, etc.)
    - Initialized in initDemoPage() when the demo canvas is present

════════════════════════════════════════════════
TASK 8 — BACKEND FIXES (lumanav_server.js)
════════════════════════════════════════════════

8.1 Fix $inc bug (already described in Task 1.2).

8.2 Add Joi validation (install: npm install joi):
    const Joi = require('joi');
    
    const prefsSchema = Joi.object({
      colorTheme: Joi.string().valid('adaptive','electric_blue','mint','violet'),
      particleCount: Joi.string().valid('low','medium','high','ultra'),
      animationSpeed: Joi.number().min(0.5).max(2.0),
      soundEnabled: Joi.boolean(),
      soundVolume: Joi.number().min(0).max(1),
      soundProfile: Joi.string().valid('minimal','moderate','full'),
      motionReduced: Joi.boolean(),
      highContrast: Joi.boolean(),
      cursorSize: Joi.string().valid('small','medium','large'),
      magnetStrength: Joi.number().min(0).max(2),
      trailIntensity: Joi.number().min(0).max(1),
    });
    
    const analyticsSchema = Joi.object({
      sessionId: Joi.string().required().max(128),
      sessionDuration: Joi.number().min(0).max(86400),
      heatmapDelta: Joi.object({
        version: Joi.number(),
        grid: Joi.string().base64()
      }),
      interactions: Joi.object({
        totalCursorMoves: Joi.number().min(0),
        navHovers: Joi.number().min(0),
        navClicks: Joi.number().min(0),
        settingsOpened: Joi.number().min(0),
        featuresUsed: Joi.array().items(Joi.string()),
        mostVisitedSection: Joi.string()
      }),
      performance: Joi.object({
        averageFps: Joi.number().min(0).max(300),
        droppedFrames: Joi.number().min(0),
        peakParticleCount: Joi.number().min(0)
      })
    });
    
    Create a validate middleware factory:
    function validate(schema) {
      return (req, res, next) => {
        const { error } = schema.validate(req.body, { allowUnknown: true, stripUnknown: true });
        if (error) return res.status(400).json({ success: false, error: 'VALIDATION_ERROR', 
                                                  message: error.details[0].message });
        next();
      };
    }
    Apply to routes: app.post('/api/preferences', ..., validate(prefsSchema), ...)
    app.post('/api/analytics/session', ..., validate(analyticsSchema), ...)

8.3 Add Morgan logger (install: npm install morgan):
    const morgan = require('morgan');
    app.use(morgan('[:date[iso]] :method :url :status :response-time ms'));

8.4 Add cohort comparison to GET /api/analytics/summary:
    After calculating avgFps, also compute cohortAvgFps:
    // Get user's generation
    const user = await User.findOne({ userId: req.params.userId });
    const cohortSessions = await Analytics.aggregate([
      { $lookup: { from: 'users', localField: 'userId', foreignField: 'userId', as: 'user' } },
      { $match: { 'user.generation': user?.generation } },
      { $group: { _id: null, avgFps: { $avg: '$performance.averageFps' } } }
    ]);
    const cohortAvgFps = cohortSessions[0]?.avgFps || 57.0;
    Add to response: generationComparison: { userAvgFps: avgFps, cohortAvgFps: Math.round(cohortAvgFps*10)/10 }

8.5 Extract package.json, .env.example, Dockerfile, and docker-compose.yml 
    as actual separate files (not comments inside server.js).
    
    Dockerfile:
    FROM node:20-alpine
    WORKDIR /app
    COPY package*.json ./
    RUN npm ci --omit=dev
    COPY src/ ./src/
    EXPOSE 3001
    CMD ["node","src/index.js"]

════════════════════════════════════════════════
TASK 9 — nav_close SOUND EVENT
════════════════════════════════════════════════

In AudioEngine.sounds, add:
  nav_close: () => tone(
    (profiles[State.user.generation]?.nav || 440) * 0.75, 
    'sine', 0.01, 0.08, 0.02, 0.2, 0.06
  )

Emit this event when:
- The settings panel closes (closeBtn click)
- Side drawer closes

════════════════════════════════════════════════
TASK 10 — PERFORMANCE: mousemove THROTTLE
════════════════════════════════════════════════

The session.interactions.totalCursorMoves counter and any raw mousemove 
handler that does heavy work should be throttled to max 60 events/sec.
Add a shared throttle utility:

const Throttle = {
  make(fn, limitMs) {
    let last = 0;
    return function(...args) {
      const now = performance.now();
      if (now - last < limitMs) return;
      last = now;
      return fn.apply(this, args);
    };
  }
};

Replace document.addEventListener('mousemove', ...) in the interaction 
counter with:
document.addEventListener('mousemove', Throttle.make(e => {
  State.session.interactions.totalCursorMoves++;
}, 16)); // ~60fps max

═══════════════════════════════════════════════
DELIVERABLE FORMAT
═══════════════════════════════════════════════

Produce the following complete files:

FILE 1: lumanav_app.html (complete, production-ready)
  - All existing working code preserved exactly
  - All Tasks 1–7, 9, 10 applied
  - Three.js CDN script tag added before </body>
  - depth-canvas added to HTML
  - ThreeDepthLayer module complete
  - ApiSync module complete with session tracking
  - Settings panel with all 5 new controls + accessibility section
  - Side drawer menu complete
  - Demo sandbox with isolated canvas
  - Spacing adaptation in ProfileManager
  - hexToRgba utility function in Physics/utils
  - nav_close sound

FILE 2: lumanav_server.js (complete, production-ready)  
  - All existing working code preserved
  - $inc bug fixed in both POST and PUT preference routes
  - Joi validation on preferences and analytics endpoints
  - Morgan logging middleware added
  - Cohort comparison in summary endpoint

FILE 3: package.json (server)
FILE 4: .env.example  
FILE 5: Dockerfile
FILE 6: docker-compose.yml

Ensure the HTML file is fully self-contained (single file). 
All JavaScript is inside <script> tags. No module bundler required.
Do not use any external dependencies beyond Three.js (CDN) and the 
Google Fonts already linked. The file must open directly in a browser 
without a build step to work in offline/demo mode.

For API calls, wrap every fetch() in try/catch. If backend is 
unreachable, the app must degrade gracefully — all UI features 
(trail, magnetic, sound, personalization, heatmap) must work 
100% offline. API sync is purely additive/background.
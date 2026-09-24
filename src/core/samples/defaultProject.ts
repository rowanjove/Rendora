export const DEFAULT_SAMPLE_PROJECT = {
  name: 'Nova Engine - Modern Web Studio',
  homepage: 'index.html',
  files: [
    {
      path: 'index.html',
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nova Engine - Next Generation Web Toolkit</title>
  <link rel="stylesheet" href="css/style.css">
  <link rel="stylesheet" href="css/responsive.css">
</head>
<body>
  <!-- Header & Navbar -->
  <header class="header">
    <div class="container nav-wrapper">
      <div class="brand">
        <svg class="logo-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">
          <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
          <polyline points="2 17 12 22 22 17"></polyline>
          <polyline points="2 12 12 17 22 12"></polyline>
        </svg>
        <span class="brand-name">NOVA STUDIO</span>
      </div>
      <nav class="nav-links">
        <a href="index.html" class="nav-link active">Home</a>
        <a href="about.html" class="nav-link">Architecture</a>
        <a href="#features" class="nav-link">Features</a>
        <a href="#pricing" class="nav-link">Documentation</a>
      </nav>
      <div class="nav-actions">
        <button class="btn btn-secondary">Documentation</button>
        <button class="btn btn-primary">Start Building</button>
      </div>
    </div>
  </header>

  <!-- Hero Section -->
  <main>
    <section class="hero-section">
      <div class="container hero-container">
        <div class="badge">V2.4 RELEASED • ZERO-DEPENDENCY ENGINE</div>
        <h1 class="hero-title">Precision Visual Engineering for Source Code</h1>
        <p class="hero-subtitle">Bridging the tactile speed of direct manipulation with the ultimate rigor of clean, maintainable web standards.</p>
        
        <div class="hero-cta-group">
          <button class="btn btn-primary btn-large">Deploy Playground</button>
          <button class="btn btn-outline btn-large">Inspect Source</button>
        </div>

        <div class="hero-metrics">
          <div class="metric-card">
            <span class="metric-val">60 FPS</span>
            <span class="metric-label">Canvas Viewport Refresh</span>
          </div>
          <div class="metric-card">
            <span class="metric-val">&lt; 15ms</span>
            <span class="metric-label">AST Patch Latency</span>
          </div>
          <div class="metric-card">
            <span class="metric-val">100%</span>
            <span class="metric-label">Source Fidelity Guarantee</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Features Section -->
    <section id="features" class="section features-section">
      <div class="container">
        <div class="section-header">
          <span class="section-tag">CORE CAPABILITIES</span>
          <h2 class="section-title">Built for Engineers Who Value Craftsmanship</h2>
        </div>

        <div class="features-grid">
          <div class="feature-card">
            <div class="card-icon">⚡</div>
            <h3 class="card-title">Source First Architecture</h3>
            <p class="card-desc">No foreign runtime JSON models. Every visual interaction resolves into authentic HTML structure and targeted CSS stylesheet rules.</p>
          </div>
          <div class="feature-card">
            <div class="card-icon">📐</div>
            <h3 class="card-title">Flow-Aware Layout Engine</h3>
            <p class="card-desc">Moving elements intelligently respects Flexbox order and Grid lines, never polluting your stylesheets with brittle absolute coordinates.</p>
          </div>
          <div class="feature-card">
            <div class="card-icon">🔍</div>
            <h3 class="card-title">CSS Cascade Tracing</h3>
            <p class="card-desc">Inspect exact style origins across root variables, imported rules, and responsive media query overrides down to the exact line number.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Call to Action Banner -->
    <section class="cta-section">
      <div class="container cta-container">
        <h2 class="cta-title">Ready to Elevate Your Frontend Workflow?</h2>
        <p class="cta-desc">Import any existing HTML project or build components directly from scratch.</p>
        <button class="btn btn-primary btn-large">Launch Visual Studio</button>
      </div>
    </section>
  </main>

  <!-- Footer -->
  <footer class="footer">
    <div class="container footer-content">
      <span class="copyright">© 2026 Nova Visual Systems. Built with Tauri & Modern Web Standards.</span>
      <div class="footer-links">
        <a href="https://github.com" class="footer-link">GitHub</a>
        <a href="#" class="footer-link">Terms</a>
        <a href="#" class="footer-link">Privacy</a>
      </div>
    </div>
  </footer>
</body>
</html>`,
    },
    {
      path: 'about.html',
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture - Nova Studio</title>
  <link rel="stylesheet" href="css/style.css">
  <link rel="stylesheet" href="css/responsive.css">
</head>
<body>
  <header class="header">
    <div class="container nav-wrapper">
      <div class="brand">
        <span class="brand-name">NOVA STUDIO</span>
      </div>
      <nav class="nav-links">
        <a href="index.html" class="nav-link">Home</a>
        <a href="about.html" class="nav-link active">Architecture</a>
      </nav>
      <div class="nav-actions">
        <a href="index.html" class="btn btn-secondary">Back to Studio</a>
      </div>
    </div>
  </header>

  <main class="container page-content">
    <h1 class="page-title">Architecture & Principles</h1>
    <p class="lead-text">Why we reject conventional proprietary canvas formats in favor of pure web standards.</p>
    
    <div class="content-block">
      <h2>1. The Two-Way Source Invariant</h2>
      <p>Modern developers cannot afford low-code silos that lock design into opaque JSON configurations. True productivity requires direct, lossless round-trip synchronization with your disk files.</p>
      
      <h2>2. Sandboxed DOM Execution</h2>
      <p>The visual canvas runs isolated within an unprivileged sandbox iframe, preventing user stylesheets or experimental scripts from disrupting the studio host environment.</p>
    </div>
  </main>
</body>
</html>`,
    },
    {
      path: 'css/style.css',
      content: `:root {
  --bg-dark: #090a0c;
  --bg-card: #131418;
  --bg-card-hover: #1b1d22;
  --border-color: #23252d;
  --border-subtle: #191a20;
  --text-main: #f0f2f5;
  --text-muted: #8b8e99;
  --primary: #3e63dd;
  --primary-hover: #5373e7;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  background-color: var(--bg-dark);
  color: var(--text-main);
  font-family: var(--font-sans);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

.container {
  max-width: 1200px;
  margin-left: auto;
  margin-right: auto;
  padding-left: 24px;
  padding-right: 24px;
}

/* Header */
.header {
  border-bottom: 1px solid var(--border-color);
  background-color: rgba(9, 10, 12, 0.85);
  position: sticky;
  top: 0;
  z-index: 100;
  backdrop-filter: blur(12px);
}

.nav-wrapper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo-icon {
  color: var(--primary);
}

.brand-name {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.nav-links {
  display: flex;
  gap: 28px;
}

.nav-link {
  color: var(--text-muted);
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: color 0.15s ease;
}

.nav-link:hover, .nav-link.active {
  color: var(--text-main);
}

.nav-actions {
  display: flex;
  gap: 12px;
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  padding: 8px 16px;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  cursor: pointer;
  text-decoration: none;
  transition: all 0.15s ease;
}

.btn-primary {
  background-color: var(--primary);
  color: #ffffff;
}

.btn-primary:hover {
  background-color: var(--primary-hover);
}

.btn-secondary {
  background-color: transparent;
  border-color: var(--border-color);
  color: var(--text-main);
}

.btn-secondary:hover {
  background-color: var(--bg-card);
}

.btn-outline {
  border-color: var(--border-color);
  background: transparent;
  color: var(--text-main);
}

.btn-large {
  padding: 12px 24px;
  font-size: 14px;
}

/* Hero */
.hero-section {
  padding-top: 100px;
  padding-bottom: 80px;
  text-align: center;
}

.badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: var(--primary);
  background-color: rgba(62, 99, 221, 0.12);
  border: 1px solid rgba(62, 99, 221, 0.3);
  padding: 4px 12px;
  border-radius: 9999px;
  margin-bottom: 24px;
}

.hero-title {
  font-size: 56px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -1.2px;
  max-width: 860px;
  margin-left: auto;
  margin-right: auto;
  margin-bottom: 20px;
}

.hero-subtitle {
  font-size: 18px;
  color: var(--text-muted);
  max-width: 640px;
  margin-left: auto;
  margin-right: auto;
  margin-bottom: 36px;
}

.hero-cta-group {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-bottom: 60px;
}

.hero-metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  max-width: 720px;
  margin-left: auto;
  margin-right: auto;
  border: 1px solid var(--border-color);
  background-color: var(--bg-card);
  padding: 24px;
  border-radius: var(--radius-md);
}

.metric-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.metric-val {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-main);
}

.metric-label {
  font-size: 12px;
  color: var(--text-muted);
}

/* Features */
.features-section {
  padding-top: 80px;
  padding-bottom: 80px;
  border-top: 1px solid var(--border-subtle);
}

.section-header {
  text-align: center;
  margin-bottom: 48px;
}

.section-tag {
  font-size: 12px;
  font-weight: 700;
  color: var(--primary);
  letter-spacing: 1px;
}

.section-title {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.5px;
  margin-top: 8px;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}

.feature-card {
  background-color: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 32px 24px;
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.feature-card:hover {
  border-color: var(--border-color);
  background-color: var(--bg-card-hover);
}

.card-icon {
  font-size: 28px;
  margin-bottom: 16px;
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 10px;
}

.card-desc {
  font-size: 14px;
  color: var(--text-muted);
  line-height: 1.6;
}

/* CTA */
.cta-section {
  padding-top: 70px;
  padding-bottom: 70px;
  background-color: var(--bg-card);
  border-top: 1px solid var(--border-color);
  border-bottom: 1px solid var(--border-color);
}

.cta-container {
  text-align: center;
}

.cta-title {
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 12px;
}

.cta-desc {
  font-size: 16px;
  color: var(--text-muted);
  margin-bottom: 28px;
}

/* Footer */
.footer {
  padding-top: 40px;
  padding-bottom: 40px;
  background-color: var(--bg-dark);
}

.footer-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: var(--text-muted);
}

.footer-links {
  display: flex;
  gap: 20px;
}

.footer-link {
  color: var(--text-muted);
  text-decoration: none;
}

.footer-link:hover {
  color: var(--text-main);
}
`,
    },
    {
      path: 'css/responsive.css',
      content: `/* Responsive Breakpoints & Overrides */
@media (max-width: 992px) {
  .hero-title {
    font-size: 42px;
  }
  .features-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .nav-links {
    display: none;
  }
  .hero-title {
    font-size: 32px;
  }
  .hero-subtitle {
    font-size: 15px;
  }
  .hero-metrics {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .features-grid {
    grid-template-columns: 1fr;
  }
  .hero-cta-group {
    flex-direction: column;
  }
  .footer-content {
    flex-direction: column;
    gap: 16px;
  }
}
`,
    },
  ],
};

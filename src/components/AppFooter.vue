<template>
  <footer class="site-footer">
    <div class="app-shell-container footer-inner">
      <div class="footer-top">
        <div class="footer-brand">
          <div class="footer-brand-row">
            <img alt="BC Helper" class="footer-logo" src="/bclogo.svg">
            <span class="footer-brand-name">Alex & BC Helper</span>
          </div>
          <p class="footer-tagline">
            PowerShell utilities &amp; AL engineering notes for Dynamics 365 Business Central.
          </p>
        </div>

        <nav aria-label="Footer navigation" class="footer-links">
          <router-link class="footer-link" to="/">PS Scripts</router-link>
          <router-link class="footer-link" to="/blog">Blog</router-link>
          <router-link class="footer-link" to="/about">About</router-link>
          <a
            class="footer-link"
            href="https://www.linkedin.com/in/alexha77/"
            rel="noopener noreferrer"
            target="_blank"
          >
            LinkedIn
          </a>
        </nav>
      </div>

      <div class="footer-bottom">
        <span>&copy; {{ currentYear }} Alex &amp; BC Helper. Built for Business Central developers.</span>
      </div>
    </div>
  </footer>
</template>

<script setup>
  const currentYear = new Date().getFullYear()
</script>

<style scoped>
.site-footer {
  margin-top: 48px;
  border-top: 1px solid var(--border-color);
  background-color: var(--bg-secondary);
  padding: 28px 0 22px;
}

.footer-inner {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.footer-top {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
}

.footer-brand-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.footer-logo {
  width: 22px;
  height: 22px;
  object-fit: contain;
}

.footer-brand-name {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--text-primary);
}

.footer-tagline {
  margin: 0;
  font-size: 0.85rem;
  color: var(--text-muted);
  max-width: 420px;
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px;
}

.footer-link {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-secondary);
  text-decoration: none;
  transition: color 0.18s ease;
}

.footer-link:hover {
  color: var(--brand-primary);
}

.footer-bottom {
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
  font-size: 0.78rem;
  color: var(--text-muted);
}
</style>

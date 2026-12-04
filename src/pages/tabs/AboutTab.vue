<template>
  <v-card class="nav-card" flat>
    <v-card-text class="pa-5 pa-sm-7">
      <div class="about-shell">
        <!-- Profile Header Card -->
        <section class="profile-card">
          <div class="profile-top">
            <div class="avatar-ring">
              <v-avatar size="104">
                <v-img alt="Alex Ha profile photo" :src="profileImage" />
              </v-avatar>
            </div>
            <div class="profile-info">
              <h2 class="profile-name">Alex Ha</h2>
              <p class="profile-role">
                Microsoft Dynamics 365 Business Central Developer &middot; 5+ Years
              </p>
            </div>
          </div>

          <div class="profile-bio">
            <p>
              I'm a Business Central developer with 5+ years of experience. I specialize in creating
              automation tools and solutions that streamline BC operations and improve efficiency.
            </p>
            <p>
              This tool was built to help developers like me automate repetitive tasks and focus on
              what matters most — building great solutions for Business Central.
            </p>
          </div>
        </section>

        <!-- Focus Areas Grid -->
        <section class="focus-section">
          <h3 class="section-label">Core Focus Areas</h3>
          <v-row>
            <v-col
              v-for="area in focusAreas"
              :key="area.title"
              cols="12"
              sm="6"
            >
              <div class="focus-card">
                <span class="focus-icon">
                  <v-icon color="primary" size="22">{{ area.icon }}</v-icon>
                </span>
                <div>
                  <h4 class="focus-title">{{ area.title }}</h4>
                  <p class="focus-desc">{{ area.description }}</p>
                </div>
              </div>
            </v-col>
          </v-row>
        </section>

        <!-- Connect Card -->
        <section class="connect-card">
          <div>
            <h3 class="connect-title">Connect With Me</h3>
            <p class="connect-subtitle">
              Questions about Business Central, AL patterns, or PowerShell automation? Let's connect.
            </p>
          </div>
          <div class="connect-actions">
            <v-btn
              color="primary"
              :href="socialLinks.linkedin"
              prepend-icon="mdi-linkedin"
              rel="noopener noreferrer"
              target="_blank"
              variant="flat"
            >
              LinkedIn
            </v-btn>
            <v-btn
              color="primary"
              :href="socialLinks.facebook"
              prepend-icon="mdi-facebook"
              rel="noopener noreferrer"
              target="_blank"
              variant="outlined"
            >
              Facebook
            </v-btn>
          </div>
        </section>
      </div>
    </v-card-text>
  </v-card>
</template>

<script>
  export default {
    name: 'AboutTab',
    data () {
      return {
        profileImage: import.meta.env.BASE_URL + 'avatar.webp',
        socialLinks: {
          linkedin: 'https://www.linkedin.com/in/alexha77/',
          facebook: 'https://www.facebook.com/thanhhuydev',
        },
        focusAreas: [
          {
            title: 'AL & Extensions',
            icon: 'mdi-code-braces',
            description: 'Clean, maintainable AL patterns, performance tuning, and SaaS/PTE architectures.',
          },
          {
            title: 'PowerShell Automation',
            icon: 'mdi-console',
            description: 'Streamlined scripts for BC on-premise instances, licensing, auth, and user ops.',
          },
          {
            title: 'SSRS & RDLC Reporting',
            icon: 'mdi-file-document-outline',
            description: 'Complex report layouts, warehouse labels, and media streaming.',
          },
          {
            title: 'Docker & Integrations',
            icon: 'mdi-docker',
            description: 'Local BC container workflows, OData/API endpoints, and OAuth integrations.',
          },
        ],
      }
    },
  }
</script>

<style scoped>
.nav-card {
  background-color: var(--bg-secondary) !important;
  border-radius: 0 !important;
}

.about-shell {
  max-width: 860px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.profile-card {
  padding: 28px;
  border-radius: 16px;
  background-color: var(--bg-card);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.profile-top {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 20px;
}

.avatar-ring {
  padding: 4px;
  border-radius: 50%;
  border: 2px solid var(--brand-primary);
  background-color: var(--brand-soft);
  flex-shrink: 0;
}

.profile-name {
  margin: 0 0 4px;
  font-size: 1.5rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--text-primary);
}

.profile-role {
  margin: 0;
  font-size: 0.925rem;
  font-weight: 600;
  color: var(--brand-primary);
}

.profile-bio p {
  margin: 0 0 12px;
  font-size: 0.96rem;
  line-height: 1.7;
  color: var(--text-secondary);
}

.profile-bio p:last-child {
  margin-bottom: 0;
}

.focus-card {
  height: 100%;
  padding: 18px;
  border-radius: 14px;
  background-color: var(--bg-card);
  border: 1px solid var(--border-color);
  display: flex;
  align-items: flex-start;
  gap: 14px;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.focus-card:hover {
  border-color: var(--border-hover);
  box-shadow: var(--shadow-sm);
}

.focus-icon {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background-color: var(--brand-soft);
  border: 1px solid var(--border-color);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.focus-title {
  margin: 0 0 4px;
  font-size: 0.98rem;
  font-weight: 700;
  color: var(--text-primary);
}

.focus-desc {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.55;
  color: var(--text-secondary);
}

.connect-card {
  padding: 24px 28px;
  border-radius: 16px;
  background-color: var(--bg-card);
  border: 1px solid var(--border-color);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.connect-title {
  margin: 0 0 4px;
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text-primary);
}

.connect-subtitle {
  margin: 0;
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.connect-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

@media (max-width: 600px) {
  .profile-card,
  .connect-card {
    padding: 20px;
  }

  .profile-top {
    flex-direction: column;
    text-align: center;
  }
}
</style>

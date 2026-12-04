<template>
  <v-container class="generator-page">
    <div class="generator-header">
      <v-btn
        class="mb-3 px-1"
        color="primary"
        prepend-icon="mdi-arrow-left"
        size="small"
        to="/"
        variant="text"
      >
        All Script Generators
      </v-btn>
      <div class="generator-title-row">
        <span class="generator-icon-badge">
          <v-icon size="24">mdi-package-variant</v-icon>
        </span>
        <div>
          <h1>Manage App (Publish / Install)</h1>
          <p class="generator-subtitle">Publish, install, uninstall, or unpublish AL extensions in sequence.</p>
        </div>
      </div>
    </div>

    <v-card class="generator-card">
      <v-card-text class="pa-5 pa-sm-7">
            <v-form>
              <!-- Basic Configuration -->
              <v-row>
                <v-col cols="12" sm="6">
                  <v-select
                    v-model="version"
                    dense
                    :items="versionOptions"
                    label="Platform Version"
                    outlined
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="instanceName"
                    dense
                    label="Instance Name"
                    outlined
                    placeholder="BC260"
                  />
                </v-col>
              </v-row>

              <v-row>
                <v-col cols="12">
                  <v-select
                    v-model="selectedActions"
                    chips
                    closable-chips
                    dense
                    :items="actionOptions"
                    label="Actions"
                    multiple
                    outlined
                  />
                </v-col>
              </v-row>

              <!-- App Configuration -->
              <v-divider class="my-4" />

              <h3>App Configuration</h3>
              <v-row>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="appPath"
                    dense
                    :disabled="!requiresAppPath"
                    label="App File Path (for Publish)"
                    outlined
                    placeholder="C:\\Apps\\YourApp.app"
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="appName"
                    dense
                    :disabled="!requiresAppName"
                    label="App Name (for Install/Uninstall/Unpublish)"
                    outlined
                    placeholder="YourAppName"
                  />
                </v-col>
              </v-row>

              <!-- Generate Script -->
              <v-row class="mt-4">
                <v-col class="d-flex flex-wrap ga-3" cols="12">
                  <v-btn
                    color="primary"
                    prepend-icon="mdi-play-circle-outline"
                    @click="toggleGenerateScript"
                  >
                    Generate Script
                  </v-btn>
                  <v-btn
                    color="secondary"
                    :disabled="!generatedScript"
                    prepend-icon="mdi-content-copy"
                    variant="tonal"
                    @click="copyScript"
                  >
                    Copy Script
                  </v-btn>
                </v-col>
              </v-row>
            </v-form>

            <v-divider v-if="generatedScript && showScript" class="my-4" />

            <div v-if="generatedScript && showScript">
              <h3 class="section-label">Generated PowerShell Script</h3>
              <div class="script-output-card">
                <div class="script-output-header">
                  <span aria-hidden="true" class="script-output-dots"><i /><i /><i /></span>
                  <span class="script-output-lang">PowerShell</span>
                  <v-btn
                    class="ml-auto"
                    color="primary"
                    prepend-icon="mdi-content-copy"
                    size="x-small"
                    variant="tonal"
                    @click="copyScript"
                  >
                    Copy
                  </v-btn>
                </div>
                <pre><code>{{ generatedScript }}</code></pre>
              </div>
              <v-alert class="mt-4" type="warning">
                <strong>Important:</strong>
                <ul class="mt-2 pl-4">
                  <li>This script must be run with Admin privileges</li>
                  <li>It will execute all selected actions in order</li>
                  <li>Ensure the app file or app name is specified correctly</li>
                </ul>
              </v-alert>
            </div>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script>
  export default {
    name: 'BCManageApp',
    data () {
      return {
        version: '260',
        instanceName: 'BC260',
        selectedActions: ['Publish', 'Install'],
        appPath: String.raw`C:\Apps\YourApp.app`,
        appName: 'YourAppName',
        showScript: false,
        generatedScript: '',
        versionOptions: [
          { title: '190', value: '190' },
          { title: '200', value: '200' },
          { title: '210', value: '210' },
          { title: '220', value: '220' },
          { title: '230', value: '230' },
          { title: '240', value: '240' },
          { title: '250', value: '250' },
          { title: '260', value: '260' },
          { title: '270', value: '270' },
          { title: '280', value: '280' },
        ],
        actionOptions: [
          { title: 'Publish', value: 'Publish' },
          { title: 'Unpublish', value: 'Unpublish' },
          { title: 'Install', value: 'Install' },
          { title: 'Uninstall', value: 'Uninstall' },
        ],
      }
    },
    computed: {
      requiresAppPath () {
        return this.selectedActions.includes('Publish')
      },
      requiresAppName () {
        return this.selectedActions.some(a => a === 'Unpublish' || a === 'Install' || a === 'Uninstall')
      },
    },
    watch: {
      selectedActions: {
        handler () {
          this.generateScript()
        },
        deep: true,
      },
      appPath () {
        this.generateScript()
      },
      appName () {
        this.generateScript()
      },
      instanceName () {
        this.generateScript()
      },
      version () {
        this.instanceName = 'BC' + this.version
        this.generateScript()
      },
    },
    mounted () {
      this.generateScript()
    },
    methods: {
      toggleGenerateScript () {
        if (!this.generatedScript) {
          this.generateScript()
        }
        this.showScript = !this.showScript
      },
      generateScript () {
        const versionPath = this.version
        let script = `Import-Module 'C:\\Program Files\\Microsoft Dynamics 365 Business Central\\${versionPath}\\Service\\NavAdminTool.ps1'|Out-Null;\n`

        for (let i = 0; i < this.selectedActions.length; i++) {
          const action = this.selectedActions[i]
          if (action === 'Publish') {
            const sanitizedPath = (this.appPath || '').replaceAll('"', '')
            script += `Publish-NAVApp -ServerInstance '${this.instanceName}' -Path '${sanitizedPath}' -SkipVerification;\n`
          }
          if (action === 'Unpublish') {
            script += `Unpublish-NAVApp -ServerInstance '${this.instanceName}' -Name '${this.appName || ''}';\n`
          }
          if (action === 'Install') {
            // Add Sync-NAVApp before Install if Publish is also selected
            if (this.selectedActions.includes('Publish')) {
              script += `Sync-NAVApp -ServerInstance '${this.instanceName}' -Name '${this.appName || ''}' -Mode ForceSync;\n`
            }
            script += `Install-NAVApp -ServerInstance '${this.instanceName}' -Name '${this.appName || ''}';\n`
          }
          if (action === 'Uninstall') {
            script += `Uninstall-NAVApp -ServerInstance '${this.instanceName}' -Name '${this.appName || ''}';\n`
          }
        }

        this.generatedScript = script
      },
      copyScript () {
        if (this.generatedScript) {
          navigator.clipboard.writeText(this.generatedScript).then(() => {
            this.$notify({
              group: 'foo',
              title: 'Success',
              text: 'Script copied to clipboard!',
              type: 'success',
            })
          }).catch(() => {
            this.$notify({
              group: 'foo',
              title: 'Error',
              text: 'Failed to copy script',
              type: 'error',
            })
          })
        }
      },
    },
  }
</script>

<style scoped>
code {
  word-break: break-all;
  white-space: pre-wrap;
}
</style>

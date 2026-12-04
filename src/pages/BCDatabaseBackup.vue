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
          <v-icon size="24">mdi-database</v-icon>
        </span>
        <div>
          <h1>Database Backup &amp; Restore</h1>
          <p class="generator-subtitle">Generate SQL Server PowerShell commands to back up or restore BC databases.</p>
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
                    v-model="operationType"
                    dense
                    :items="operationTypeOptions"
                    label="Operation Type"
                    outlined
                  />
                </v-col>
              </v-row>

              <v-row>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="serverInstance"
                    dense
                    label="Server Instance"
                    outlined
                    placeholder="DESKTOP-7HV1K81\BCDEMO"
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="databaseName"
                    dense
                    label="Database Name"
                    outlined
                    placeholder="BC230"
                  />
                </v-col>
              </v-row>

              <!-- Backup/Restore Configuration -->
              <v-divider class="my-4" />

              <h3>{{ operationType }} Configuration</h3>
              <v-row>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="backupFilePath"
                    dense
                    label="Backup File Path"
                    outlined
                    :placeholder="operationType === 'Backup' ? 'E:\\backup.bak' : 'E:\\restore.bak'"
                  />
                </v-col>
                <v-col v-if="operationType === 'Backup'" cols="12" sm="6">
                  <v-switch
                    v-model="includeCompression"
                    color="primary"
                    label="Include Compression"
                  />
                </v-col>
              </v-row>

              <!-- Additional Options -->
              <v-divider class="my-4" />

              <h3>Additional Options</h3>
              <v-row>
                <v-col cols="12" sm="6">
                  <v-switch
                    v-model="installSqlServerModule"
                    color="primary"
                    label="Install SqlServer Module"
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
                  <li>{{ operationType === 'Backup' ? 'Backup will create a file at the specified path' : 'Restore will overwrite the database' }}</li>
                  <li>Ensure sufficient disk space is available</li>
                </ul>
              </v-alert>
            </div>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script>
  export default {
    name: 'BCDatabaseBackup',
    data () {
      return {
        operationType: 'Backup',
        serverInstance: String.raw`DESKTOP-7HV1K81\BCDEMO`,
        databaseName: 'BC230',
        backupFilePath: String.raw`E:\backup.bak`,
        installSqlServerModule: true,
        includeCompression: true,
        showScript: false,
        generatedScript: '',
        operationTypeOptions: [
          { title: 'Backup', value: 'Backup' },
          { title: 'Restore', value: 'Restore' },
        ],
      }
    },
    watch: {
      operationType () {
        this.generateScript()
      },
      serverInstance () {
        this.generateScript()
      },
      databaseName () {
        this.generateScript()
      },
      backupFilePath () {
        this.generateScript()
      },
      installSqlServerModule () {
        this.generateScript()
      },
      includeCompression () {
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
        let script = ''

        // Install SqlServer module if selected
        if (this.installSqlServerModule) {
          script += `Install-Module -Name SqlServer -Force -AllowClobber;\n`
        }

        // Generate backup or restore command
        if (this.operationType === 'Backup') {
          script += `Backup-SqlDatabase -ServerInstance '${this.serverInstance}' -Database '${this.databaseName}' -BackupFile '${this.backupFilePath}'`
          if (this.includeCompression) {
            script += ' -CompressionOption On'
          }
          script += ';\n'
        } else {
          script += `Restore-SqlDatabase -ServerInstance '${this.serverInstance}' -Database '${this.databaseName}' -BackupFile '${this.backupFilePath}';\n`
        }

        script += `Write-Host 'Operation completed successfully.';\n`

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

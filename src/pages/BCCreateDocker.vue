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
          <v-icon size="24">mdi-docker</v-icon>
        </span>
        <div>
          <h1>Create Docker BC</h1>
          <p class="generator-subtitle">Generate BCContainerHelper commands to spin up local Business Central containers.</p>
        </div>
      </div>
    </div>

    <v-card class="generator-card">
      <v-card-text class="pa-5 pa-sm-7">
            <v-form>
              <v-row>
                <v-col cols="12" sm="6">
                  <v-select
                    v-model="containerType"
                    dense
                    :items="typeOptions"
                    label="Type"
                    outlined
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-select
                    v-model="containerVersion"
                    dense
                    :items="versionOptions"
                    label="Version"
                    outlined
                  />
                </v-col>
              </v-row>

              <v-row>
                <v-col cols="12">
                  <v-text-field
                    v-model="containerName"
                    dense
                    hint="If not specified, a default name will be used"
                    label="Container Name (optional)"
                    outlined
                    placeholder="e.g., mybc"
                  />
                </v-col>
              </v-row>

              <v-row>
                <v-col class="d-flex flex-wrap ga-3" cols="12">
                  <v-btn
                    color="primary"
                    prepend-icon="mdi-play-circle-outline"
                    @click="toggleGenerateCommand"
                  >
                    Generate Command
                  </v-btn>
                  <v-btn
                    color="secondary"
                    :disabled="!generatedCommand"
                    prepend-icon="mdi-content-copy"
                    variant="tonal"
                    @click="copyCommand"
                  >
                    Copy Command
                  </v-btn>
                </v-col>
              </v-row>
            </v-form>

            <v-divider v-if="generatedCommand && showCommand" class="my-4" />

            <div v-if="generatedCommand && showCommand">
              <h3 class="section-label">Generated PowerShell Command</h3>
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
                    @click="copyCommand"
                  >
                    Copy
                  </v-btn>
                </div>
                <pre><code>{{ generatedCommand }}</code></pre>
              </div>
              <v-alert class="mt-4" type="info">
                <strong>Instructions:</strong>
                <ol class="mt-2 pl-4">
                  <li>Open PowerShell as Administrator</li>
                  <li>First, install BCContainerHelper: <code>install-module BCContainerHelper -force</code></li>
                  <li>Copy and paste the generated command above</li>
                  <li>Wait for the container to be created and initialized</li>
                </ol>
              </v-alert>
            </div>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script>
  export default {
    name: 'BCCreateDocker',
    data () {
      return {
        containerType: 'Sandbox',
        containerVersion: 'latest',
        containerName: '',
        showCommand: false,
        typeOptions: [
          { title: 'Sandbox', value: 'Sandbox' },
          { title: 'OnPrem', value: 'OnPrem' },
        ],
        versionOptions: [
          { title: 'Latest', value: 'Latest' },
          { title: '27.0', value: '270' },
          { title: '26.0', value: '260' },
          { title: '25.0', value: '250' },
          { title: '24.0', value: '240' },
        ],
        generatedCommand: '',
      }
    },
    watch: {
      containerType () {
        this.generateCommand()
      },
      containerVersion () {
        this.generateCommand()
      },
      containerName () {
        this.generateCommand()
      },
    },
    mounted () {
      this.generateCommand()
    },
    methods: {
      toggleGenerateCommand () {
        if (!this.generatedCommand) {
          this.generateCommand()
        }
        this.showCommand = !this.showCommand
      },
      generateCommand () {
        const containerType = this.containerType.toLowerCase()
        const country = 'us' // Default country
        const version = this.containerVersion === 'latest' ? 'Latest' : this.containerVersion

        const name = this.containerName || `mybc${this.containerType.toLowerCase()}`

        let command = ''

        if (this.containerVersion === 'latest') {
          command = `$artifactUrl = Get-BcArtifactUrl -type ${containerType} -country ${country} -select Latest\nNew-BCContainer -accept_eula -containerName ${name} -artifactUrl $artifactUrl`
        } else {
          // For specific versions
          command = `$artifactUrl = Get-BcArtifactUrl -type ${containerType} -country ${country} -select ${version}\nNew-BCContainer -accept_eula -containerName ${name} -artifactUrl $artifactUrl`
        }

        this.generatedCommand = command
      },
      copyCommand () {
        if (this.generatedCommand) {
          navigator.clipboard.writeText(this.generatedCommand).then(() => {
            this.$notify({
              group: 'foo',
              title: 'Success',
              text: 'Command copied to clipboard!',
              type: 'success',
            })
          }).catch(() => {
            this.$notify({
              group: 'foo',
              title: 'Error',
              text: 'Failed to copy command',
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

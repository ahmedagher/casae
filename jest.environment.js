const NodeEnvironment = require('jest-environment-node').default

// Custom environment that uses jsdom for component tests
class CustomTestEnvironment extends NodeEnvironment {
  constructor(config, context) {
    super(config, context)
    // Check if this is a component test
    if (context.testPath.includes('components')) {
      // Dynamically require jsdom
      const JSDOMEnvironment = require('jest-environment-jsdom').default
      this.jsdomEnv = new JSDOMEnvironment(config, context)
    }
  }

  async setup() {
    await super.setup()
    if (this.jsdomEnv) {
      await this.jsdomEnv.setup()
      // Copy jsdom globals to this environment
      this.global = this.jsdomEnv.global
      this.dom = this.jsdomEnv.dom
    }
  }

  async teardown() {
    if (this.jsdomEnv) {
      await this.jsdomEnv.teardown()
    }
    await super.teardown()
  }

  getVmContext() {
    if (this.jsdomEnv) {
      return this.jsdomEnv.getVmContext()
    }
    return super.getVmContext()
  }
}

module.exports = CustomTestEnvironment


import type { NextronConfig } from 'nextron'

const config: NextronConfig = {
  webpack: config => {
    config.optimization = {
      ...config.optimization,
      concatenateModules: false
    }

    return config
  }
}

export default config

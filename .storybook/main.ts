import type { StorybookConfig } from '@storybook/angular';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.ts'],
  // Controls, actions and viewport are built into Storybook 10's core, so no addons are needed.
  addons: [],
  framework: {
    name: '@storybook/angular',
    options: {},
  },
  // Serve src/assets at /assets like the app does (pyre.gif, etc.)
  staticDirs: [{ from: '../src/assets', to: '/assets' }],
};

export default config;

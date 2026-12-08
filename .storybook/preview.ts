import { provideAnimations } from '@angular/platform-browser/animations';
import { applicationConfig, Preview } from '@storybook/angular';
import { provideMockHttpClient } from '../src/stories/mocks';

const preview: Preview = {
  // Every story gets animations and a logging HttpClient stub, so nothing in the
  // component tree (finale, adventure, write-prompt) can reach the real backend.
  decorators: [applicationConfig({ providers: [provideAnimations(), provideMockHttpClient()] })],
  parameters: {
    // The game client runs on a shared TV/monitor, so offer landscape screen sizes.
    viewport: {
      options: {
        tv1080: { name: 'TV 1080p', styles: { width: '1920px', height: '1080px' }, type: 'desktop' },
        laptop: { name: 'Laptop 1440x900', styles: { width: '1440px', height: '900px' }, type: 'desktop' },
        smallLaptop: { name: 'Laptop 1280x720', styles: { width: '1280px', height: '720px' }, type: 'desktop' },
      },
    },
    layout: 'fullscreen',
    controls: { expanded: true },
  },
};

export default preview;
